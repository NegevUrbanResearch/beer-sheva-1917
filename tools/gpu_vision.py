"""Compare local CUDA model predictions with a calibrated Beer Sheva camera.

python tools/gpu_vision.py --check
python tools/gpu_vision.py geocalib --camera main-street
python tools/gpu_vision.py depth --camera main-street --depth output/main-street/depth.png
python tools/gpu_vision.py sam2 --camera main-street --semantic output/main-street/semantic.png
"""

import argparse
import json
import math
import platform
import shutil
import subprocess
import sys
from importlib import metadata, util
from pathlib import Path

if __name__ != '__main__' or '--check' not in sys.argv:
    try:
        import numpy as np
    except ImportError:
        if __name__ != '__main__':
            raise
        sys.exit('Install NumPy in .venv-cv or run --check to inspect the environment.')

if __name__ == '__main__':
    try:
        import torch
    except (ImportError, OSError, RuntimeError) as exc:
        torch = None
        torch_error = str(exc)

    if (torch is not None and len(sys.argv) > 1 and sys.argv[1] in ('geocalib', 'depth', 'sam2')
            and not {'-h', '--help'}.intersection(sys.argv)):
        try:
            from PIL import Image
            if sys.argv[1] == 'geocalib':
                from geocalib import GeoCalib
            else:
                import transformers
                import photo_diff
        except (ImportError, OSError, RuntimeError) as exc:
            sys.exit(f'{exc}. See python tools/gpu_vision.py --help for setup.')

SETUP = """Activate .venv-cv with the project's image libraries and CUDA PyTorch first.
Use transformers==4.57.3 for Depth Anything V2, Grounding DINO and SAM 2.
Install GeoCalib with pip install git+https://github.com/cvg/GeoCalib.git
The first inference downloads weights into the user's model caches."""
ROOT = Path(__file__).resolve().parents[1]
DEPTH_MODEL = 'depth-anything/Depth-Anything-V2-Small-hf'
DETECTOR = 'IDEA-Research/grounding-dino-tiny'
SEGMENTER = 'facebook/sam2.1-hiera-small'
PROMPTS = {
    'sky': 'sky', 'ground': 'terrain', 'road': 'road', 'building': 'building_wall',
    'roof': 'roof', 'tree': 'vegetation', 'bush': 'vegetation', 'bridge': 'railway_bridge',
    'fence': 'fence_wall', 'person': 'activity_prop', 'car': 'activity_prop',
    'water': 'water', 'monument': 'monument',
}


def compute_class_iou(predicted, reference, classes):
    """Score 2D IDs or RGB masks against a name-to-value legend. Empty union yields None."""
    predicted, reference = np.asarray(predicted), np.asarray(reference)
    if predicted.shape != reference.shape or predicted.ndim not in (2, 3):
        raise ValueError('expected two label maps or RGB images of equal size')
    scores = {}
    for name, value in classes.items():
        a, b = predicted == value, reference == value
        if predicted.ndim == 3:
            a, b = a.all(axis=-1), b.all(axis=-1)
        union = np.count_nonzero(a | b)
        scores[name] = np.count_nonzero(a & b) / union if union else None
    return scores


def align_depth_scale_shift(predicted, reference):
    """Fit a*x+b to positive reference pixels. Return aligned values, a, b.

    Fit in the domain supplied by the caller. Reject outliers using median
    absolute deviation, but retain those pixels in the returned map for scoring.
    """
    predicted, reference = np.asarray(predicted, float), np.asarray(reference, float)
    if predicted.shape != reference.shape:
        raise ValueError('depth maps must have the same shape')
    valid = np.isfinite(predicted) & np.isfinite(reference) & (reference > 0)
    x, y = predicted[valid], reference[valid]
    if x.size < 2 or np.ptp(x) == 0:
        raise ValueError('need at least two distinct predictions over valid depth')
    # A bad prediction has high leverage in a least-squares fit. Start with quartiles.
    spread = np.ptp(np.percentile(x, [25, 75]))
    scale = np.ptp(np.percentile(y, [25, 75])) / spread if spread else 0
    shift = np.median(y - scale * x)
    for _ in range(3):
        residual = scale * x + shift - y
        deviation = np.abs(residual - np.median(residual))
        cutoff = max(1e-12, 3 * 1.4826 * np.median(deviation))
        keep = deviation <= cutoff if scale else np.ones(x.shape, bool)
        if keep.sum() < 2 or np.ptp(x[keep]) == 0:
            raise ValueError('insufficient depth variation among inliers')
        design = np.column_stack((x[keep], np.ones(keep.sum())))
        scale, shift = np.linalg.lstsq(design, y[keep], rcond=None)[0]
        if keep.all():
            break
    return scale * predicted + shift, float(scale), float(shift)


def check():
    packages = {}
    for name in ('torch', 'torchvision', 'geocalib', 'transformers', 'depth_anything_v2',
                 'groundingdino', 'sam2', 'numpy', 'Pillow', 'opencv-python', 'scikit-image'):
        try:
            packages[name] = metadata.version(name)
        except metadata.PackageNotFoundError:
            packages[name] = 'source checkout' if util.find_spec(name) else None
    report = dict(python=platform.python_version(), executable=sys.executable, packages=packages,
                  cuda_available=False, device=None)
    if smi := shutil.which('nvidia-smi'):
        try:
            output = subprocess.check_output(
                [smi, '--query-gpu=name,driver_version', '--format=csv,noheader'],
                stderr=subprocess.STDOUT, text=True, timeout=5)
            report['nvidia_gpu_and_driver'] = output.splitlines()
        except (OSError, subprocess.SubprocessError) as exc:
            report['nvidia_smi_error'] = str(exc)
    if torch is None:
        report['torch_error'] = torch_error
    else:
        try:
            report['cuda_build'] = torch.version.cuda
            if torch.cuda.is_available():
                report.update(device=torch.cuda.get_device_name(), cuda_available=True,
                              capability=torch.cuda.get_device_capability())
        except (RuntimeError, OSError) as exc:
            report['cuda_error'] = str(exc)
    report['setup'] = SETUP
    print(json.dumps(report, indent=2))


def geocalib(photo, camera):
    image = torch.tensor(np.array(photo), device='cuda', dtype=torch.float32).permute(2, 0, 1) / 255
    result = GeoCalib().to('cuda').calibrate(image)
    gravity = result['gravity']
    # GeoCalib's up vector uses -sin(roll)*cos(pitch) for image x. Three uses the opposite sign.
    estimate = dict(fov=math.degrees(result['camera'].vfov.item()),
                    pitch=math.degrees(gravity.pitch.item()), roll=-math.degrees(gravity.roll.item()))
    expected = dict(fov=camera['fov'], pitch=math.degrees(camera['pitch']), roll=math.degrees(camera['roll']))
    return dict(up_camera_xyz=gravity.vec3d.flatten().tolist(), estimate_deg=estimate, camera_deg=expected,
                delta_deg={key: value - expected[key] for key, value in estimate.items()})


def depth(photo, reference, out):
    processor = transformers.AutoImageProcessor.from_pretrained(DEPTH_MODEL)
    model = transformers.AutoModelForDepthEstimation.from_pretrained(DEPTH_MODEL).to('cuda')
    inputs = processor(images=photo, return_tensors='pt').to('cuda')
    output = model(**inputs).predicted_depth
    predicted = torch.nn.functional.interpolate(output[:, None], size=photo.size[::-1],
                                                 mode='bicubic', align_corners=False)[0, 0].cpu().numpy()
    meters = photo_diff.decode_depth(reference)
    inverse = np.divide(1., meters, out=np.zeros_like(meters, dtype=float), where=meters > 0)
    fitted, scale, shift = align_depth_scale_shift(predicted, inverse)
    valid = (meters > 0) & (fitted > 0) & np.isfinite(fitted)
    if scale <= 0 or not valid.any():
        raise ValueError('no positive inverse-depth fit, check the camera and capture')
    aligned = np.divide(1., fitted, out=np.zeros_like(fitted), where=valid)
    error = aligned[valid] - meters[valid]
    limit = np.percentile(meters[valid], 98)
    panel = np.hstack([meters, aligned])
    Image.fromarray(np.clip(panel * 255 / limit, 0, 255).astype('uint8')).save(out / 'comparison.png')
    return dict(model=DEPTH_MODEL, inverse_scale=scale, inverse_shift=shift,
                rmse_m=float(np.sqrt(np.mean(error ** 2))), mae_m=float(np.abs(error).mean()),
                scored_pixels=int(valid.sum()), reference_pixels=int((meters > 0).sum()),
                comparison=['render', 'aligned estimate'], white_m=float(limit))


def sam2(photo, reference, out, threshold):
    processor = transformers.AutoProcessor.from_pretrained(DETECTOR)
    detector = transformers.AutoModelForZeroShotObjectDetection.from_pretrained(DETECTOR).to('cuda')
    inputs = processor(images=photo, text=[list(PROMPTS)], return_tensors='pt').to('cuda')
    detections = processor.post_process_grounded_object_detection(
        detector(**inputs), inputs.input_ids, threshold=threshold,
        text_threshold=threshold, target_sizes=[photo.size[::-1]])[0]
    boxes = sorted((score, label, box) for score, label, box in zip(
        detections['scores'].tolist(), detections['text_labels'], detections['boxes'].tolist()
    ) if label in PROMPTS)
    predicted = np.zeros_like(reference)
    if boxes:
        sampler = transformers.Sam2Processor.from_pretrained(SEGMENTER)
        segmenter = transformers.Sam2Model.from_pretrained(SEGMENTER).to('cuda')
        inputs = sampler(images=photo, input_boxes=[[box for _, _, box in boxes]],
                         return_tensors='pt').to('cuda')
        masks = segmenter(**inputs, multimask_output=False).pred_masks.cpu()
        # Resize only one mask at once. Higher-confidence detections win overlaps.
        for mask, (_, label, _) in zip(masks[0], boxes):
            full = sampler.post_process_masks(mask[None, None], inputs['original_sizes'])[0]
            predicted[full[0, 0].numpy()] = photo_diff.PALETTE[PROMPTS[label]]
    Image.fromarray(predicted).save(out / 'segmentation.png')
    Image.fromarray(np.hstack([reference, predicted])).save(out / 'comparison.png')
    return dict(detector=DETECTOR, segmenter=SEGMENTER, threshold=threshold, prompts=PROMPTS,
                detections=len(boxes), comparison=['render', 'segmentation (black = unlabeled)'],
                iou=compute_class_iou(predicted, reference, photo_diff.PALETTE))


def main():
    parser = argparse.ArgumentParser(description=__doc__, epilog=SETUP,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='inspect packages and CUDA without loading weights')
    commands = parser.add_subparsers(dest='command')
    for name in ('geocalib', 'depth', 'sam2'):
        sub = commands.add_parser(name)
        sub.add_argument('--camera', required=True)
        sub.add_argument('--photo', type=Path, help='override the registered scan at its native dimensions')
        sub.add_argument('--out', type=Path, help='defaults to output/gpu/<camera>/<command>')
        if name == 'depth':
            sub.add_argument('--depth', type=Path, required=True)
        if name == 'sam2':
            sub.add_argument('--semantic', type=Path, required=True)
            sub.add_argument('--threshold', type=float, default=0.25)
    args = parser.parse_args()
    if args.check:
        return check()
    if not args.command:
        parser.error('choose --check, geocalib, depth or sam2')
    if torch is None or not torch.cuda.is_available():
        parser.error('CUDA unavailable. Activate .venv-cv with CUDA PyTorch and run --check.')
    cameras = json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf8'))
    camera = next((c for c in cameras if c['id'] == args.camera), None)
    if not camera:
        parser.error(f'unknown camera {args.camera}')
    out = args.out or ROOT / 'output/gpu' / args.camera / args.command
    out.mkdir(parents=True, exist_ok=True)
    width, height = camera['width'], camera['height']
    size = width, height + camera['caption']
    frame = (0, 0, width, height)
    with Image.open(args.photo or ROOT / 'public/photographs' / camera['image']) as scan:
        if scan.size not in (size, (width, height)):
            parser.error(f'expected native scan size {size} including caption')
        photo = scan.convert('RGB').crop(frame)

    if args.command == 'geocalib':
        report = geocalib(photo, camera)
    else:
        with Image.open(args.depth if args.command == 'depth' else args.semantic) as capture:
            if abs(capture.height - capture.width * size[1] / width) > 1:
                parser.error('expected a full capture for this camera, including the caption area')
            reference = np.asarray(capture.convert('RGB').resize(size, Image.Resampling.NEAREST).crop(frame))
        with torch.inference_mode():
            if args.command == 'depth':
                report = depth(photo, reference, out)
            else:
                report = sam2(photo, reference, out, args.threshold)
    result = json.dumps(dict(camera=args.camera, **report), indent=2, allow_nan=False)
    (out / 'metrics.json').write_text(result + '\n', encoding='utf8')
    print(result)


if __name__ == '__main__':
    try:
        main()
    except (OSError, RuntimeError, ValueError, ImportError) as exc:
        sys.exit(f'{exc}. Run python tools/gpu_vision.py --check to inspect the environment.')
