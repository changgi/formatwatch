#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Formatwatch 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 240, 228)
CARD = (255, 252, 244)
INK = (28, 36, 31)
MUT = (77, 86, 76)
FAINT = (95, 90, 73)
RULE = (216, 208, 188)
GREEN = (47, 74, 60)
SIGNAL = (138, 59, 46)
AMBER = (138, 106, 31)
OK = (47, 107, 87)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


sans = lambda s: _font(FONT_SANS, s)
sans_b = lambda s: _font(FONT_SANS_B, s)
serif_b = lambda s: _font(FONT_SERIF_B, s)
mono = lambda s: _font(FONT_MONO, s)


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def icon(size, path):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded(d, (0, 0, size - 1, size - 1), max(6, size // 7), GREEN)
    pad = size * 0.22
    w = size * 0.56
    h = size * 0.10
    for i, col in enumerate([(232, 240, 233), (232, 240, 233), (216, 160, 122)]):
        y = pad + i * h * 1.9
        rounded(d, (pad, y, pad + w, y + h), h / 2, col)
    d.line((pad, pad + h * 6.0, pad + w * 0.62, pad + h * 6.0), fill=(232, 240, 233), width=max(2, size // 26))
    img.save(path)
    return img


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Formatwatch">
  <rect width="64" height="64" rx="13" fill="#2f4a3c"/>
  <rect x="16" y="16" width="32" height="6" rx="3" fill="#e8f0e9"/>
  <rect x="16" y="26" width="26" height="6" rx="3" fill="#e8f0e9"/>
  <rect x="16" y="36" width="18" height="6" rx="3" fill="#d8a07a"/>
  <path d="M16 50h30" stroke="#e8f0e9" stroke-width="3" stroke-linecap="round"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(H):
        if y % 4 == 0:
            d.line((0, y, W, y), fill=(241, 236, 225), width=1)
    d.rectangle((0, 0, W, 78), fill=(250, 247, 238))
    d.line((0, 78, W, 78), fill=RULE, width=2)
    d.text((64, 26), "Formatwatch", font=serif_b(30), fill=INK)
    d.text((238, 34), "형식 수명·이관 판정", font=sans(17), fill=FAINT)
    d.text((W - 64, 38), "changgi.github.io/formatwatch", font=mono(15), fill=FAINT, anchor="ra")

    d.text((64, 140), "파일은 남아도,", font=serif_b(58), fill=INK)
    d.text((64, 210), "형식은 늙는다", font=serif_b(58), fill=GREEN)
    d.text((66, 300), "HWP 바이너리·DOC·AVI·PSD. 형식마다 남은 수명과 의존성을 견주어", font=sans(22), fill=MUT)
    d.text((66, 336), "위험 등급과 이관 순서를 대장에서 가려냅니다. 대장은 브라우저를 떠나지 않습니다.", font=sans(22), fill=MUT)

    x0, y0, x1, y1 = 700, 130, 1136, 512
    rounded(d, (x0, y0, x1, y1), 18, CARD, RULE, 2)
    d.rectangle((x0, y0, x1, y0 + 46), fill=(240, 234, 221))
    d.text((x0 + 20, y0 + 15), "표본 · 한빛기록원 2026", font=sans_b(15), fill=INK)
    d.text((x0 + 20, y0 + 74), "C", font=serif_b(56), fill=GREEN)
    d.text((x0 + 74, y0 + 88), "73.4", font=serif_b(44), fill=GREEN)
    d.text((x0 + 178, y0 + 96), "/ 100", font=mono(18), fill=FAINT)
    rows = [("매우 위험", "14건", SIGNAL), ("위험", "7건", SIGNAL), ("암호", "2건", AMBER), ("체크섬 없음", "16건", AMBER)]
    for i, (k, v, col) in enumerate(rows):
        ry = y0 + 186 + i * 58
        d.text((x0 + 24, ry), k, font=sans(18), fill=MUT)
        d.text((x1 - 24, ry - 3), v, font=sans_b(21), fill=col, anchor="ra")
        d.line((x0 + 24, ry + 38, x1 - 24, ry + 38), fill=(231, 224, 206), width=1)

    d.text((64, 470), "40", font=serif_b(40), fill=GREEN)
    d.text((64, 520), "형식 안전성", font=sans(16), fill=MUT)
    d.text((196, 470), "20", font=serif_b(40), fill=GREEN)
    d.text((196, 520), "의존성 관리", font=sans(16), fill=MUT)
    d.text((328, 470), "20", font=serif_b(40), fill=GREEN)
    d.text((328, 520), "노후 대응", font=sans(16), fill=MUT)

    d.line((64, 580, W - 64, 580), fill=RULE, width=2)
    d.text((64, 594), "PDF/A ISO 19005 · OOXML ISO/IEC 29500 · TIFF 6.0 — 등급은 이 도구의 실무 기준", font=mono(14), fill=FAINT)
    img.save(ROOT / "og.png")
    print("icons + og.png")


if __name__ == "__main__":
    main()
