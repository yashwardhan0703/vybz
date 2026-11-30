import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def create_vybz_poster():
    bg_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\vybz_poster_bg_1795591683121.jpg"
    logo_path = "public/logo.png"
    out_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\vybz_insta_poster_final.jpg"

    W, H = 1080, 1080
    img = Image.open(bg_path).convert("RGBA").resize((W, H), Image.Resampling.LANCZOS)

    # Subtle left-side dark scrim for ultra-crisp text legibility
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(scrim)
    for x in range(620):
        alpha = int(115 * (1 - x / 620) ** 1.3)
        sdraw.line([(x, 0), (x, H)], fill=(5, 8, 14, alpha))
    img = Image.alpha_composite(img, scrim)

    # Fonts
    font_bold = "C:/Windows/Fonts/segoeuib.ttf"
    font_reg = "C:/Windows/Fonts/segoeui.ttf"
    if not os.path.exists(font_bold):
        font_bold = "C:/Windows/Fonts/arialbd.ttf"
        font_reg = "C:/Windows/Fonts/arial.ttf"

    f_brand = ImageFont.truetype(font_bold, 52)
    f_subbrand = ImageFont.truetype(font_bold, 16)
    f_hero = ImageFont.truetype(font_bold, 64)
    f_feat = ImageFont.truetype(font_bold, 29)
    f_btn = ImageFont.truetype(font_bold, 30)
    f_url = ImageFont.truetype(font_bold, 25)
    f_indie = ImageFont.truetype(font_reg, 25)
    f_sign = ImageFont.truetype(font_bold, 34)
    f_tagline = ImageFont.truetype(font_reg, 21)
    f_icon_sm = ImageFont.truetype(font_bold, 14)

    # 1. Top-Left VybZ Logo + Brand Name
    lx, ly = 72, 68
    if os.path.exists(logo_path):
        # Soft amber glow behind logo
        lglow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        lg_draw = ImageDraw.Draw(lglow)
        lg_draw.ellipse([lx - 15, ly - 15, lx + 115, ly + 115], fill=(245, 158, 11, 75))
        lglow = lglow.filter(ImageFilter.GaussianBlur(28))
        img = Image.alpha_composite(img, lglow)

        logo = Image.open(logo_path).convert("RGBA").resize((104, 104), Image.Resampling.LANCZOS)
        img.paste(logo, (lx, ly), logo)

    draw = ImageDraw.Draw(img)
    bx = lx + 122
    draw.text((bx, ly + 8), "vybz", font=f_brand, fill=(255, 255, 255))
    vybz_w = draw.textbbox((0, 0), "vybz ", font=f_brand)[2]
    draw.text((bx + vybz_w, ly + 8), "music", font=f_brand, fill=(245, 158, 11))
    draw.text((bx + 2, ly + 72), "I N D I A N   A U D I O   H U B", font=f_subbrand, fill=(148, 163, 184))

    # 2. Hero Headline
    hx, hy = 72, 224
    draw.text((hx + 2, hy + 2), "Music without ads?", font=f_hero, fill=(0, 0, 0, 180))
    draw.text((hx, hy), "Music without ads?", font=f_hero, fill=(255, 255, 255))

    hy2 = hy + 78
    draw.text((hx + 2, hy2 + 2), "Yes, it's possible!", font=f_hero, fill=(0, 0, 0, 180))
    draw.text((hx, hy2), "Yes, it's possible!", font=f_hero, fill=(251, 191, 36))

    # Stylish golden underline bar under headline
    draw.rounded_rectangle([hx, hy2 + 84, hx + 320, hy2 + 90], radius=3, fill=(245, 158, 11, 230))

    # 3. 3 Clean Feature Rows with Vector-drawn Icons
    fx = 76
    fy_start = 432
    row_gap = 78

    # Row 1: ADS crossed out (Dark glass circle + sharp red border)
    y1 = fy_start
    draw.ellipse([fx, y1, fx + 52, y1 + 52], fill=(38, 16, 22, 255), outline=(239, 68, 68, 240), width=3)
    draw.text((fx + 12, y1 + 17), "ADS", font=f_icon_sm, fill=(255, 255, 255))
    draw.line([fx + 9, y1 + 42, fx + 43, y1 + 10], fill=(239, 68, 68, 255), width=3)
    draw.text((fx + 72, y1 + 6), "Completely Ad-Free", font=f_feat, fill=(245, 247, 250))

    # Row 2: Free to Use (Dark glass circle + glowing gold note)
    y2 = fy_start + row_gap
    draw.ellipse([fx, y2, fx + 52, y2 + 52], fill=(22, 28, 42, 255), outline=(245, 158, 11, 220), width=2)
    # Draw double eighth note
    draw.ellipse([fx + 14, y2 + 30, fx + 23, y2 + 38], fill=(253, 224, 71))
    draw.ellipse([fx + 29, y2 + 27, fx + 38, y2 + 35], fill=(253, 224, 71))
    draw.line([fx + 22, y2 + 34, fx + 22, y2 + 15], fill=(253, 224, 71), width=3)
    draw.line([fx + 37, y2 + 31, fx + 37, y2 + 12], fill=(253, 224, 71), width=3)
    draw.line([fx + 21, y2 + 15, fx + 38, y2 + 12], fill=(253, 224, 71), width=4)
    draw.text((fx + 72, y2 + 6), "100% Free to Use", font=f_feat, fill=(245, 247, 250))

    # Row 3: Just Music & Good Vibes (Dark glass circle + glowing gold infinity)
    y3 = fy_start + row_gap * 2
    draw.ellipse([fx, y3, fx + 52, y3 + 52], fill=(22, 28, 42, 255), outline=(245, 158, 11, 220), width=2)
    draw.ellipse([fx + 12, y3 + 19, fx + 26, y3 + 33], outline=(253, 224, 71), width=3)
    draw.ellipse([fx + 26, y3 + 19, fx + 40, y3 + 33], outline=(253, 224, 71), width=3)
    draw.text((fx + 72, y3 + 6), "Just Music & Good Vibes", font=f_feat, fill=(245, 247, 250))

    # 4. Glowing Golden CTA Button
    btn_x, btn_y = 72, 690
    btn_w, btn_h = 370, 72
    # Button glow
    bglow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bg_draw = ImageDraw.Draw(bglow)
    bg_draw.rounded_rectangle([btn_x - 6, btn_y - 6, btn_x + btn_w + 6, btn_y + btn_h + 6], radius=40, fill=(245, 158, 11, 90))
    bglow = bglow.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img, bglow)
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle([btn_x, btn_y, btn_x + btn_w, btn_y + btn_h], radius=36, fill=(245, 158, 11, 255), outline=(253, 224, 71, 255), width=2)
    btn_text = "Check it out now!"
    btbox = draw.textbbox((0, 0), btn_text, font=f_btn)
    btx = btn_x + (btn_w - (btbox[2] - btbox[0]) - 36) // 2
    bty = btn_y + (btn_h - (btbox[3] - btbox[1])) // 2 - 4
    draw.text((btx, bty), btn_text, font=f_btn, fill=(10, 14, 22))
    # Draw crisp vector arrow inside button
    ax = btx + (btbox[2] - btbox[0]) + 16
    ay = btn_y + btn_h // 2
    draw.line([ax, ay, ax + 22, ay], fill=(10, 14, 22), width=4)
    draw.line([ax + 13, ay - 9, ax + 23, ay], fill=(10, 14, 22), width=4)
    draw.line([ax + 13, ay + 9, ax + 23, ay], fill=(10, 14, 22), width=4)

    # 5. Exact Link Below Button
    ux, uy = 76, 790
    # Draw clean link pill container
    draw.rounded_rectangle([ux - 4, uy - 4, ux + 420, uy + 48], radius=14, fill=(18, 24, 38, 200), outline=(245, 158, 11, 100), width=1)
    draw.text((ux + 16, uy + 6), "https://www.vybzmusic.online/", font=f_url, fill=(253, 224, 71))

    # 6. Bottom-Left Indie Support Line
    draw.text((74, 962), "Support this awesome indie project!", font=f_indie, fill=(220, 228, 240))
    draw.rounded_rectangle([74, 1002, 340, 1006], radius=2, fill=(245, 158, 11, 180))

    # 7. Bottom-Right Brand Sign-Off
    sx, sy = 760, 932
    draw.text((sx, sy), "VybZ Music", font=f_sign, fill=(255, 255, 255))
    draw.rounded_rectangle([sx, sy + 46, sx + 195, sy + 50], radius=2, fill=(245, 158, 11, 220))
    draw.text((sx + 6, sy + 58), "Play. Feel. Repeat.", font=f_tagline, fill=(252, 211, 77))

    # Subtle outer gold frame
    draw.rounded_rectangle([14, 14, W - 14, H - 14], radius=24, outline=(245, 158, 11, 45), width=1)

    img.convert("RGB").save(out_path, quality=95, optimize=True)
    print("Saved poster to", out_path)

if __name__ == "__main__":
    create_vybz_poster()
