"""Edit the licensed recordings into mono loops and riding effects. Requires FFmpeg and NumPy.

Save the Freesound HQ MP3s in archives/sounds/<id>.mp3 using the URLs in
public/THIRD_PARTY.txt. Run python tools/recordings.py from the repository root.
"""
import hashlib
import subprocess
from pathlib import Path

import numpy as np

RATE = 24000
DEST = Path("public/sounds")
HASHES = {
    404663: "5eeb3ee9d4414e330008214358a7699bce880b43e0b78f3b1c407cbb3583d187",
    406313: "fa2a0b34aa3985a9a14b16f7a723430445049d1d542d3241a05e5310defa464b",
    505272: "60ea3d5b9ab222c321623f3e43cf1d931c4c572c92dd4ebcb10c64bcaa050820",
    336701: "58b7dd053731a2efaa8fa122f23aab79e8f6d375128f67cf662cc678d7f25d66",
    531429: "f84cb21270e1b6f154057d6d4064d380cd62dd6dc13587970027be9c857b4934",
    634123: "626515afe33e2bbe9e3cde450bb25ca30ab2189b302e5ac90cc9f6ca4d0465d8",
    655521: "37001de706d3777fb59d640ec48d12e2cc6be9838a84abdc6f4bff899edd0fdc",
    248098: "0372c7b76cbedfeb809284b8605509c8e2437e78f3ae5958446114d9cbba63ba",
    170464: "9dfd5933dbe3985886e77a789b1a97a4d54f077633d84f8e6988a89164a5929e",
}


def recording(identifier, low=None, high=None):
    path = Path(f"archives/sounds/{identifier}.mp3")
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[identifier]:
        raise ValueError(f"Unexpected recording {path}. Check public/THIRD_PARTY.txt")
    filters = ["-af", f"highpass=f={low},lowpass=f={high}"] if low else []
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), *filters,
        "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-",
    ])
    return np.frombuffer(raw, dtype="<f4")


def excerpt(audio, start, end, db, fade):
    samples = audio[round(start * RATE):round(end * RATE)].copy()
    samples *= 10 ** (db / 20) / np.sqrt(np.mean(samples ** 2))
    ramp = np.sqrt(np.linspace(0, 1, round(fade * RATE)))
    samples[:len(ramp)] *= ramp
    samples[-len(ramp):] *= ramp[::-1]
    return samples


def save(name, samples):
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) > 0.85:
        raise ValueError(f"Check levels for {name}")
    path = DEST / f"{name}.mp3"
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-i", "-",
        "-codec:a", "libmp3lame", "-q:a", "3", str(path),
    ], input=samples.astype("<f4").tobytes(), check=True)
    print(path, len(samples) / RATE, "s", path.stat().st_size, "bytes")


def garden():
    birds = recording(404663, 1500, 8200)
    bed = np.zeros(44 * RATE)
    for at, start, end, db in [(1, 1.05, 6.25, -42), (11, 18, 22.9, -45),
                               (23, 27.4, 34, -43), (36, 37, 42.7, -45)]:
        call = excerpt(birds, start, end, db, 0.32)
        bed[at * RATE:at * RATE + len(call)] += call
    save("garden", bed)


def market():
    alley = recording(406313, 170, 3350)
    fade = 0.6
    overlap = round(fade * RATE)
    clips = [excerpt(alley, start, end, db, fade) for start, end, db in [
        (63.3, 78.1, -35), (79.25, 88, -37), (90.55, 98.5, -35), (49.85, 56.5, -36),
    ]]
    for i, clip in enumerate(clips):
        clip[:overlap] += clips[i - 1][-overlap:]
    save("market", np.concatenate([clip[:-overlap] for clip in clips]))


def gait(source, start, end, db):
    samples = source[round(start * RATE):round(end * RATE)].copy()
    # Level the passing horse over half-second windows without flattening individual strikes.
    section = np.arange(0, len(samples), RATE // 2)
    energy = np.add.reduceat(samples ** 2, section) / np.diff(np.r_[section, len(samples)])
    rms = np.interp(np.arange(len(samples)), section + RATE / 4, np.sqrt(energy))
    samples *= 10 ** (db / 20) / np.maximum(rms, np.median(rms) * 0.4)
    fade = np.linspace(0, 1, round(0.015 * RATE))
    samples[:len(fade)] *= fade
    samples[-len(fade):] *= fade[::-1]
    return 0.52 * np.tanh(samples / 0.52)


def reaction(identifier, name, clips, filters, db, ceiling):
    source = recording(identifier)
    parts = []
    for start, end, attack, release, gap, gain in clips:
        part = source[round(start * RATE):round(end * RATE)].copy()
        a, b = round(attack * RATE), round(release * RATE)
        part[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
        part[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
        parts.extend([part * 10 ** (gain / 20), np.zeros(round(gap * RATE))])
    ffmpeg = ["ffmpeg", "-v", "error", "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-i", "-", "-af"]
    raw = subprocess.check_output(ffmpeg + [filters, "-f", "f32le", "-"],
                                  input=np.concatenate(parts).astype("<f4").tobytes())
    samples = np.frombuffer(raw, dtype="<f4")
    rms = np.sqrt(np.mean(samples ** 2))
    peak = np.max(np.abs(samples))
    level = min(ceiling - round(20 * np.log10(peak + 1e-8), 2), db - round(20 * np.log10(rms + 1e-8), 2))
    subprocess.run(ffmpeg + [f"volume={level}dB", "-c:a", "libmp3lame", "-b:a", "96k", "-write_xing", "1",
                             "-map_metadata", "-1", "-y", str(DEST / f"{name}.mp3")], input=raw, check=True)


def strides(source, starts, duration, db):
    # Trim the gap between strides without changing the pitch of each hoof strike.
    release = np.linspace(1, 0, round(0.075 * RATE))
    parts = []
    for start in starts:
        part = gait(source, start, start + duration, db)
        part[-len(release):] *= release
        parts.append(part)
    return np.concatenate(parts)


def ride():
    horse = recording(505272, 110, 5100)
    save("hooves", gait(horse, 46.52, 51.50, -30))
    save("trot", gait(horse, 59.74, 65.21, -29))
    save("canter", strides(horse, [86.745, 87.255, 87.74, 88.285, 88.84, 89.36], 0.545, -27))
    save("gallop", strides(horse, [
        100.275, 100.80, 101.33, 99.73, 100.80, 100.275, 101.33, 100.80,
    ], 0.469, -26))
    rush = strides(recording(336701, 75, 970), [
        1.63, 2.17, 2.705, 3.225, 2.17, 2.705, 1.63, 3.225, 2.17, 3.225,
    ], 0.394, -27)
    impacts = strides(horse, [
        69.97, 70.52, 71.055, 100.275, 100.80, 70.52, 101.33, 69.97, 71.055, 100.275,
    ], 0.394, -27)
    save("turbo", impacts + rush)
    reaction(531429, "snort", [(0.17, 0.953, 0.015, 0.17, 0, 0)],
             "highpass=f=90,alimiter=limit=0.57:attack=4:release=40:latency=1", -22, -6)
    reaction(634123, "crunch", [(12.035, 12.55, 0.003, 0.025, 0, 0), (12.56, 13.57, 0.035, 0.145, 0, 1.5)],
             "highpass=f=90,volume=10dB,alimiter=limit=0.55:attack=4:release=65:latency=1", -25, -4)
    reaction(655521, "breath", [
        (45.13, 45.62, 0.10, 0.10, 0.07, 0), (15.42, 15.93, 0.13, 0.13, 0.06, 4),
        (16.29, 16.87, 0.12, 0.125, 0.09, 1.5), (19.23, 19.79, 0.13, 0.135, 0.02, 2),
        (46.10, 46.59, 0.10, 0.125, 0.06, 2), (0.59, 1.105, 0.11, 0.12, 0.06, -1),
        (20.717, 21.28, 0.135, 0.125, 0.075, 1.8), (8.78, 9.30, 0.12, 0.14, 0.075, 3),
        (49.99, 50.52, 0.12, 0.16, 0.06, 0),
    ], "highpass=f=195,lowpass=f=2800,lowpass=f=2800", -28, -8)


def railway():
    engine = recording(248098, 56, 5500)
    exhaust = excerpt(engine, 18.35, 23.53, -27, 0.035)
    wheels = excerpt(engine, 27.21, 32.39, -34, 0.04)
    save("steam", exhaust + wheels)
    whistle = np.zeros(55 * RATE)
    whistle[2 * RATE:6 * RATE] = excerpt(recording(170464, 290, 5500), 1, 5, -31, 0.25)
    save("whistle", whistle)


if __name__ == "__main__":
    DEST.mkdir(exist_ok=True)
    garden()
    market()
    ride()
    railway()
