# -*- coding: utf-8 -*-
"""
從《50+ 居家徒手肌力訓練手冊》PDF 擷取基礎版與進階版共 20 張高清動作插圖（WebP），
並同時產生符合 50+ 溫潤品牌風格的 PWA 應用程式圖示。
"""

import io
from pathlib import Path
import pymupdf
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
PDF_PATH = ROOT_DIR / "50+ 居家徒手肌力訓練手冊（基礎版與進階加強版）.pdf"
EXERCISES_OUT = ROOT_DIR / "public" / "assets" / "exercises"
ICONS_OUT = ROOT_DIR / "public" / "icons"


def extract_exercises() -> None:
    EXERCISES_OUT.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(PDF_PATH)

    # 基礎版圖一位於 Page 2（索引 1）
    basic_page = doc[1]
    basic_imgs = basic_page.get_images(full=True)
    if not basic_imgs:
        raise RuntimeError("Page 2 找不到基礎版動作圖解")
    basic_data = doc.extract_image(basic_imgs[0][0])["image"]
    basic_im = Image.open(io.BytesIO(basic_data)).convert("RGB")

    basic_cols = [(80, 850), (900, 1672)]
    basic_rows = [
        (298, 661),
        (703, 1066),
        (1108, 1471),
        (1513, 1876),
        (1918, 2281),
    ]

    idx = 1
    for top, bottom in basic_rows:
        for left, right in basic_cols:
            crop = basic_im.crop((left, top, right, bottom))
            out_path = EXERCISES_OUT / f"basic_{idx:02d}.webp"
            crop.save(out_path, format="WEBP", quality=90, method=6)
            print(f"Saved {out_path.name} ({crop.size[0]}x{crop.size[1]})")
            idx += 1

    # 進階版圖三位於 Page 6（索引 5）
    adv_page = doc[5]
    adv_imgs = adv_page.get_images(full=True)
    if not adv_imgs:
        raise RuntimeError("Page 6 找不到進階版動作圖解")
    adv_data = doc.extract_image(adv_imgs[0][0])["image"]
    adv_im = Image.open(io.BytesIO(adv_data)).convert("RGB")

    adv_cols = [(79, 852), (899, 1671)]
    adv_rows = [
        (391, 769),
        (811, 1146),
        (1188, 1524),
        (1566, 1902),
        (1944, 2279),
    ]

    idx = 1
    for top, bottom in adv_rows:
        for left, right in adv_cols:
            crop = adv_im.crop((left, top, right, bottom))
            out_path = EXERCISES_OUT / f"adv_{idx:02d}.webp"
            crop.save(out_path, format="WEBP", quality=90, method=6)
            print(f"Saved {out_path.name} ({crop.size[0]}x{crop.size[1]})")
            idx += 1


def _load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/msjhbd.ttc",
        "C:/Windows/Fonts/msjh.ttc",
        "C:/Windows/Fonts/kaiu.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def generate_pwa_icons() -> None:
    ICONS_OUT.mkdir(parents=True, exist_ok=True)
    targets = [
        ("icon-512.png", 512),
        ("icon-192.png", 192),
        ("apple-touch-icon.png", 180),
    ]
    for filename, size in targets:
        # 使用 4 倍超採樣繪製以確保邊緣銳利
        scale = 4
        s = size * scale
        img = Image.new("RGBA", (s, s), (250, 247, 240, 255))
        draw = ImageDraw.Draw(img)

        # 外層暖米白底與鼠尾草綠圓角徽章
        pad = int(s * 0.08)
        radius = int(s * 0.22)
        draw.rounded_rectangle(
            [pad, pad, s - pad, s - pad],
            radius=radius,
            fill=(61, 107, 89, 255),
        )

        # 內圈暖金邊框裝飾
        inner_pad = int(s * 0.13)
        draw.rounded_rectangle(
            [inner_pad, inner_pad, s - inner_pad, s - inner_pad],
            radius=int(s * 0.17),
            outline=(232, 221, 200, 180),
            width=max(2, int(s * 0.014)),
        )

        # 中央「50+」主標字與「居家肌力」副標字
        font_main = _load_font(int(s * 0.33))
        font_sub = _load_font(int(s * 0.12))

        main_text = "50+"
        mb = draw.textbbox((0, 0), main_text, font=font_main)
        mw, mh = mb[2] - mb[0], mb[3] - mb[1]
        draw.text(
            ((s - mw) / 2 - mb[0], s * 0.26 - mb[1]),
            main_text,
            font=font_main,
            fill=(250, 247, 240, 255),
        )

        # 赤陶橘小膠囊「居家肌力」
        pill_w = int(s * 0.64)
        pill_h = int(s * 0.19)
        pill_x = (s - pill_w) // 2
        pill_y = int(s * 0.62)
        draw.rounded_rectangle(
            [pill_x, pill_y, pill_x + pill_w, pill_y + pill_h],
            radius=pill_h // 2,
            fill=(184, 90, 58, 255),
        )

        sub_text = "居家肌力"
        sb = draw.textbbox((0, 0), sub_text, font=font_sub)
        sw, sh = sb[2] - sb[0], sb[3] - sb[1]
        draw.text(
            ((s - sw) / 2 - sb[0], pill_y + (pill_h - sh) / 2 - sb[1]),
            sub_text,
            font=font_sub,
            fill=(255, 252, 247, 255),
        )

        final_img = img.resize((size, size), Image.Resampling.LANCZOS).convert("RGB")
        out_path = ICONS_OUT / filename
        final_img.save(out_path, format="PNG", optimize=True)
        print(f"Saved icon {out_path.name} ({size}x{size})")


if __name__ == "__main__":
    extract_exercises()
    generate_pwa_icons()
