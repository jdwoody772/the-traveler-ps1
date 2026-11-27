"""Render The Traveler's original stereo PS1-style music cues with NumPy and FFmpeg."""
import argparse
import subprocess
import wave
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

RATE = 24000
ROOT = Path(__file__).resolve().parents[1] / "dist" / "audio"
PROGRESSION = [
    (38, 50, 53, 57), (39, 51, 55, 58), (34, 50, 53, 58), (33, 49, 52, 55),
    (38, 50, 53, 57), (43, 50, 55, 58), (39, 51, 55, 58), (33, 49, 52, 57),
]
# The four-note motif is D–F–E-flat–A. The A major turnaround pulls back toward D.
PHRASE = [
    (0.50, 62, .63), (1.38, 65, .50), (2.22, 63, .54), (3.10, 57, .84),
    (5.10, 58, .60), (6.35, 63, .93), (7.40, 62, .55),
    (8.65, 58, .65), (9.62, 62, .61), (10.54, 65, .92), (12.90, 64, .66),
    (14.38, 61, .89), (16.34, 62, .51), (17.16, 65, .51), (18.12, 63, .50),
    (19.21, 69, .84), (21.25, 67, .65), (22.34, 65, .93),
    (24.42, 63, .70), (25.38, 67, .56), (26.76, 65, .86), (28.78, 64, .52),
    (29.66, 61, .74), (30.53, 57, .72),
]
TEMPOS = {"inn": 72, "woods": 79, "mill": 96, "shop": 86, "werewolf": 119}


def voice(kind, note, length, rng):
    t = np.arange(max(1, round(RATE * length))) / RATE
    hz = 440 * 2 ** ((note - 69) / 12)
    phase = 2 * np.pi * hz * t
    decay = lambda speed: np.exp(-t * speed)

    if kind in ("strings", "choir", "bass"):
        vibrato = .043 * np.sin(2 * np.pi * (4.4 + (note % 6) * .21) * t)
        if kind == "strings":
            sample = sum(np.sin(phase * (harmonic + detune) + vibrato * harmonic) * weight
                         for harmonic, weight in [(1, .85), (2, .30), (3, .18), (4, .09), (5, .06)]
                         for detune in (-.0021, .0018)) * .49
            attack, release = .22, .39
        elif kind == "choir":
            sample = (.71 * np.sin(phase + vibrato) + .30 * np.sin(2 * phase + vibrato)
                      + .19 * np.sin(3 * phase + vibrato) + .16 * np.sin(5 * phase))
            attack, release = .27, .35
        else:
            sample = .79 * np.sin(phase + vibrato) + .13 * np.sin(2 * phase) + .09 * np.sin(3 * phase)
            attack, release = .083, .24
        envelope = np.minimum(1, t / attack) * np.minimum(1, (length - t) / release)
    elif kind in ("bell", "lute", "reed", "metal"):
        if kind == "bell":
            sample = sum(np.sin(phase * ratio) * amount * decay(damping)
                         for ratio, amount, damping in [(1, .83, 1.8), (2.01, .32, 4), (2.74, .17, 5), (4.09, .10, 7)])
        elif kind == "lute":
            sample = sum(np.sin(phase * harmonic) * weight * decay(2 + harmonic * 1.5)
                         for harmonic, weight in [(1, .83), (2, .25), (3, .14), (4, .10), (7, .065)])
        elif kind == "reed":
            sample = (.66 * np.sin(phase + .055 * np.sin(29*t)) + .24 * np.sin(2*phase)
                      + .13 * np.sin(3*phase) + .07 * np.sin(5*phase))
            sample *= decay(.38)
        else:
            sample = sum(np.sin(phase * ratio) * weight * decay(6 + i * 2)
                         for i, (ratio, weight) in enumerate([(1, .59), (1.49, .31), (2.75, .26), (4.2, .15)]))
        envelope = np.minimum(1, t / (.044 if kind == "reed" else .008)) * np.minimum(1, (length - t) / .10)
    else:
        noise = rng.uniform(-1, 1, t.size)
        if kind == "drum":
            sample = (.9 * np.sin(2*np.pi * (48*t + .62*(1-np.exp(-34*t)))) * decay(9)
                      + .16 * noise * decay(23))
        else:
            sample = (noise - .65 * np.roll(noise, 1)) * decay(29) * .52
        envelope = np.minimum(1, t / .006) * np.minimum(1, (length - t) / .075)
    return sample * envelope


def render(cue, name):
    beat = 60 / TEMPOS[cue]
    frames = round(32 * beat * RATE)
    music = np.zeros((frames, 2), dtype=np.float64)
    rng = np.random.default_rng(43 + list(TEMPOS).index(cue))

    def add(kind, time, note, length, gain, pan=0):
        samples = voice(kind, note, length * beat, rng)
        start = round(time * beat * RATE) % frames
        left, right = np.sqrt((1-pan)/2), np.sqrt((1+pan)/2)
        stereo = samples[:, None] * [gain*left, gain*right]
        count = min(len(samples), frames-start)
        music[start:start+count] += stereo[:count]
        if count < len(samples):
            music[:len(samples)-count] += stereo[count:]

    for bar, (root, *chord) in enumerate(PROGRESSION):
        start = 4 * bar
        if cue == "shop":
            for j, note in enumerate([root+12, chord[1], chord[2], chord[0], root+12, chord[1], chord[2], chord[0]]):
                add("lute", start + j*.5, note, .74, .092 if j%2==0 else .059, -.27)
            add("bass", start+.05, root, 3.67, .10)
        else:
            for j, note in enumerate(chord):
                add("strings", start-.10+j*.09, note if j < 2 else note+12, 4.24, .074 if cue=="inn" else .082, (j-1)*.54)
            add("bass", start-.04, root, 3.95, .115 if cue in ("inn","woods") else .15, -.06)
        if cue == "woods":
            add("choir", start+.46, chord[0]-12, 2.91, .066, .22)
            if bar%2==1:
                add("metal", start+2.80, root+31, .65, .082, .45)
        if cue == "mill":
            for j, offset in enumerate([0, .77, 1.5, 2.49, 3.26]):
                add("metal", start+offset, root+12+(12 if j%2 else 0), .73, .082 if j in (0,3) else .061, (-1)**j*.37)
            add("drum", start+.03, 36, .60, .14)
            add("drum", start+2.02, 36, .55, .11)
        if cue == "werewolf":
            for j, offset in enumerate([0, .75, 1.5, 2, 2.75, 3.5]):
                add("drum", start+offset, 36, .65, .25 if j in (0,3) else .17, -.08)
            for offset in [1.01, 1.77, 3.02, 3.79]:
                add("rattle", start+offset, 48, .39, .12, .38)
            for j, note in enumerate(chord):
                add("choir", start+.04+j*.11, note+12, 3.81, .100, (j-1)*.49)
            for j in range(8):
                add("lute", start+j*.5, root+12+(7 if j%4==3 else 0), .65, .11, -.36)

    for i, (time, note, length) in enumerate(PHRASE):
        if cue == "woods" and i%3==2:
            continue
        instrument = {"inn":"bell", "woods":"bell", "mill":"reed", "shop":"lute", "werewolf":"reed"}[cue]
        add(instrument, time, note+(12 if cue in ("inn","shop") else 0), length*1.66,
            {"inn":.155, "woods":.112, "mill":.124, "shop":.17, "werewolf":.156}[cue], .18)
        if cue == "werewolf" and i%2==0:
            add("bell", time+.012, note+12, length*1.35, .085, -.24)
        if cue in ("inn", "shop") and i in (3, 6, 9, 14, 17, 21):
            add("lute", time+.24, note+7, .82, .074, -.37)

    dry = music.copy()
    # Fold the echo tail across the loop boundary for a seamless reverb bed.
    for j, (delay, gain) in enumerate([(.064,.15),(.106,.11),(.168,.079),(.228,.054),(.354,.034),(.481,.023)]):
        echo = np.roll(dry[:, ::-1] if j%2==0 else dry, round(delay*RATE), axis=0)
        music += echo * gain * (.66 if cue == "shop" else 1)
    music = np.tanh(music * 1.15)
    music *= .77 / max(.77, np.max(np.abs(music)))
    with wave.open(str(name), "wb") as wav:
        wav.setnchannels(2)
        wav.setframerate(RATE)
        wav.setsampwidth(2)
        wav.writeframes((music * 32767).astype("<i2").tobytes())
    return frames / RATE


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=ROOT)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temp:
        wav = Path(temp) / "score.wav"
        for cue in TEMPOS:
            duration = render(cue, wav)
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav),
                            "-c:a", "aac", "-b:a", "72k", "-movflags", "+faststart",
                            str(args.output / f"{cue}.m4a")], check=True)
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav),
                            "-af", "volume=0.0625", "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le",
                            str(args.output / f"{cue}.wav")], check=True)
            print(f"{cue}: {duration:.3f}s")


if __name__ == "__main__":
    main()
