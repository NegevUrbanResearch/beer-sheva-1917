"""Export full-size archive scans in browser formats and verify the decoded pixels."""

from PIL import Image

from aerial import ROOT, photograph


def export(scan, filename):
    path = ROOT / 'public' / 'photographs' / filename
    scan.save(path, lossless=True, method=4)
    with Image.open(path) as result:
        if scan.size != result.size or scan.tobytes() != result.tobytes():
            raise ValueError(f'Pixel mismatch in {filename}')


def main():
    for number in (132, 135, 136, 137, 138):
        name = f'LOC-13709-{number:05}u'
        with Image.open(ROOT / 'archives' / f'{name}.tif') as scan:
            export(scan, f'{name}.webp')
    export(photograph(ROOT / 'archives' / '19566.pdf'), 'march.png')


if __name__ == '__main__':
    main()
