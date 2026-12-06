#!/usr/bin/env python3
"""SplitCraft 45s studio demo video — builds 16:9 + 1:1 + 9:16 cuts.
Text overlays only, zero AI voiceover. Source frames are real QA screenshots
(tests/shots/). Layout: screenshot in the upper area, title + subtitle in a
solid bottom band (always legible, no text cropped by aspect re-framing).
Each scene = 7.5 s, subtle 1.00 -> 1.04 zoom, 0.4 s fade in/out.
"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SHOTS = "/home/hatch/workspace/framer-studio/tests/shots"
OUT = "/home/hatch/workspace/framer-studio/assets"
WORK = "/tmp/sc-video"
os.makedirs(WORK, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BG = (11, 13, 18)          # site dark bg
BAND = (11, 13, 18)
ACCENT = (16, 185, 129)    # SplitCraft emerald
WHITE = (242, 244, 248)
MUTED = (168, 175, 190)

SCENES = [
    ("site-landing-1440.png", "Stop paying $80/mo.",
     "Framer Pro + Convert, every month, forever."),
    ("video-calc.png", "$49 once.",
     "Unlimited tests. No subscription. No cookies."),
    ("plugin-tests-light.png", "Drop it on Framer Basic.",
     "One click installs the SplitCraft component."),
    ("plugin-results-dark.png", "Watch Bayesian results live.",
     "Win probability, lift and trends — inside your editor."),
    ("site-report-live.png", "Send clients white-label proof.",
     "Agency reports with zero SplitCraft branding."),
    ("video-pricing.png", "SplitCraft by OmniLertLab",
     "Free to start  ·  Site $49 once  ·  Agency $149 once"),
]

ASPECTS = {
    "16x9": (1920, 1080),
    "1x1": (1080, 1080),
    "9x16": (1080, 1920),
}
SCENE_SECS = 7.5
FPS = 30


def fit_cover(img, w, h):
    """Cover-fit img into w x h (crop overflow)."""
    iw, ih = img.size
    s = max(w / iw, h / ih)
    img = img.resize((round(iw * s), round(ih * s)), Image.LANCZOS)
    x = (img.width - w) // 2
    y = (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def fit_contain(img, w, h, bg):
    """Contain-fit img into w x h on a solid bg."""
    iw, ih = img.size
    s = min(w / iw, h / ih)
    img = img.resize((round(iw * s), round(ih * s)), Image.LANCZOS)
    canvas = Image.new("RGB", (w, h), bg)
    canvas.paste(img, ((w - img.width) // 2, (h - img.height) // 2))
    return canvas


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for word in words:
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=font) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def compose(scene_img, title, sub, W, H):
    band_h = int(H * 0.24)
    img_h = H - band_h
    img = Image.open(os.path.join(SHOTS, scene_img)).convert("RGB")
    # Portrait sources in a wide area: contain (no crop); otherwise cover.
    if img.width / img.height < (W / img_h) * 0.75:
        area = fit_contain(img, W, img_h, BG)
    else:
        area = fit_cover(img, W, img_h)
    frame = Image.new("RGB", (W, H), BG)
    frame.paste(area, (0, 0))
    # soft divider + bottom band
    frame.paste(Image.new("RGB", (W, 4), ACCENT), (0, img_h))
    frame.paste(Image.new("RGB", (W, band_h - 4), BAND), (0, img_h + 4))
    d = ImageDraw.Draw(frame)
    pad = int(W * 0.06)
    title_px = max(28, int(W * 0.042))
    sub_px = max(20, int(W * 0.022))
    title_f = ImageFont.truetype(BOLD, title_px)
    sub_f = ImageFont.truetype(REG, sub_px)
    y = img_h + int(band_h * 0.16)
    for line in wrap(d, title, title_f, W - 2 * pad):
        d.text((pad, y), line, font=title_f, fill=WHITE)
        y += int(title_px * 1.25)
    y += int(sub_px * 0.25)
    for line in wrap(d, sub, sub_f, W - 2 * pad):
        d.text((pad, y), line, font=sub_f, fill=MUTED)
        y += int(sub_px * 1.35)
    # top-left wordmark
    mark_f = ImageFont.truetype(BOLD, max(20, int(W * 0.02)))
    d.text((pad, int(H * 0.02)), "SplitCraft", font=mark_f, fill=WHITE)
    return frame


def build(aspect):
    W, H = ASPECTS[aspect]
    segs = []
    for i, (img, title, sub) in enumerate(SCENES):
        still = os.path.join(WORK, f"{aspect}-scene{i}.png")
        compose(img, title, sub, W, H).save(still)
        seg = os.path.join(WORK, f"{aspect}-seg{i}.mp4")
        nframes = int(SCENE_SECS * FPS)
        # subtle zoom 1.00 -> 1.04, fade in/out 0.4s
        vf = (
            f"zoompan=z='1+0.04*on/{nframes}':d={nframes}:s={W}x{H}:fps={FPS},"
            f"fade=t=in:st=0:d=0.4,fade=t=out:st={SCENE_SECS - 0.4}:d=0.4,"
            f"format=yuv420p"
        )
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", still,
            "-vf", vf, "-t", str(SCENE_SECS), "-c:v", "libx264",
            "-pix_fmt", "yuv420p", "-r", str(FPS), seg,
        ], check=True)
        segs.append(seg)
    lst = os.path.join(WORK, f"{aspect}-list.txt")
    with open(lst, "w") as f:
        for s in segs:
            f.write(f"file '{s}'\n")
    out = os.path.join(OUT, f"splitcraft-demo-45s-{aspect}.mp4")
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
        "-i", lst, "-c", "copy", out,
    ], check=True)
    dur = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", out], capture_output=True, text=True, check=True
    ).stdout.strip()
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=width,height", "-of", "csv=p=0", out],
        capture_output=True, text=True, check=True
    ).stdout.strip()
    size = os.path.getsize(out)
    print(f"{aspect}: {out}  {res}  duration={dur}s  {size} bytes")


if __name__ == "__main__":
    for aspect in ["16x9", "1x1", "9x16"]:
        build(aspect)
    # Canonical name for the 16:9 master.
    os.replace(os.path.join(OUT, "splitcraft-demo-45s-16x9.mp4"),
               os.path.join(OUT, "splitcraft-demo-45s.mp4"))
    print("DONE")
