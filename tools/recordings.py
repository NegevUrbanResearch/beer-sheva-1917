"""Edit the licensed field recordings into mono positional loops. Requires FFmpeg and NumPy.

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
    182504: "1954351fbb9e9faaffc95c42df7ed476a2af5117a952125235ffe63beeebd5c0",
    248098: "0372c7b76cbedfeb809284b8605509c8e2437e78f3ae5958446114d9cbba63ba",
    170464: "9dfd5933dbe3985886e77a789b1a97a4d54f077633d84f8e6988a89164a5929e",
}


def recording(identifier, low, high):
    path = Path(f"archives/sounds/{identifier}.mp3")
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[identifier]:
        raise ValueError(f"Unexpected recording {path}. Check public/THIRD_PARTY.txt")
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-af", f"highpass=f={low},lowpass=f={high}",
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


def ride():
    steps = excerpt(recording(182504, 70, 4900), 9.21, 14.58, -29, 0.025)
    # The closest hoof strike is over 30 dB above the pass-by average.
    save("hooves", 0.52 * np.tanh(steps / 0.52))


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
