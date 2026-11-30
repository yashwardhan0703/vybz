import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def create_premium_mix():
    bg_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\vybz_premium_mix_bg_1795592136394.jpg"
    logo_path = "public/logo.png"
    out_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\vybz_premium_instagram_final.jpg"

    W, H = 1080, 1080
    img = Image.open(bg_path).convert("RGBA").resize((W, H), Image.Resampling.LANCZOS)

    # 1. Subtle gradient scrims (top-left & bottom-center) for 100% crisp contrast
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(scrim)
    # Bottom vignette over wooden desk foreground
    for y in range(H - 280, H):
        alpha = int(205 * ((y - (H - 280)) / 280) ** 1.35)
        sdraw.line([(0, y), (W, y)], fill=(6, 8, 13, alpha))
    # Top-left soft darken
    for y in range(380):
        alpha = int(75 * (1 - y / 380) ** 1.5)
        sdraw.line([(0, y), (620, y)], fill=(6, 8, 13, alpha))
    img = Image.alpha_composite(img, scrim)

    # Fonts
    font_bold = "C:/Windows/Fonts/segoeuib.ttf"
    font_reg = "C:/Windows/Fonts/segoeui.ttf"
    if not os.path.exists(font_bold):
        font_bold = "C:/Windows/Fonts/arialbd.ttf"
        font_reg = "C:/Windows/Fonts/arial.ttf"

    f_brand = ImageFont.truetype(font_bold, 42)
    f_subbrand = ImageFont.truetype(font_bold, 13)
    f_hero = ImageFont.truetype(font_bold, 54)
    f_body = ImageFont.truetype(font_reg, 23)
    f_body_bold = ImageFont.truetype(font_bold, 23)
    f_feat = ImageFont.truetype(font_bold, 18)
    f_btn = ImageFont.truetype(font_bold, 28)
    f_url = ImageFont.truetype(font_bold, 23)
    f_tag = ImageFont.truetype(font_reg, 20)
    f_icon_sm = ImageFont.truetype(font_bold, 13)

    # 2. Top-Left Official VybZ Logo + Brand Name
    lx, ly = 64, 54
    if os.path.exists(logo_path):
        lglow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        lg_draw = ImageDraw.Draw(lglow)
        lg_draw.ellipse([lx - 12, ly - 12, lx + 96, ly + 96], fill=(245, 158, 11, 80))
        lglow = lglow.filter(ImageFilter.GaussianBlur(24))
        img = Image.alpha_composite(img, lglow)

        logo = Image.open(logo_path).convert("RGBA").resize((84, 84), Image.Resampling.LANCZOS)
        img.paste(logo, (lx, ly), logo)

    draw = ImageDraw.Draw(img)
    # Subtle divider line
    draw.line([lx + 100, ly + 12, lx + 100, ly + 72], fill=(255, 255, 255, 70), width=2)

    bx = lx + 118
    draw.text((bx, ly + 4), "vybz", font=f_brand, fill=(255, 255, 255))
    vybz_w = draw.textbbox((0, 0), "vybz ", font=f_brand)[2]
    draw.text((bx + vybz_w, ly + 4), "music", font=f_brand, fill=(245, 158, 11))
    draw.text((bx + 2, ly + 56), "I N D I A N   A U D I O   H U B", font=f_subbrand, fill=(160, 175, 195))

    # 3. Hero Headline
    hx, hy = 64, 168
    draw.text((hx + 2, hy + 2), "Music without ads?", font=f_hero, fill=(0, 0, 0, 180))
    draw.text((hx, hy), "Music without ads?", font=f_hero, fill=(255, 255, 255))

    hy2 = hy + 66
    # Sleek golden highlight pill behind "Yes, it's possible!"
    hl_text = "Yes, it's possible!"
    hbox = draw.textbbox((0, 0), hl_text, font=f_hero)
    hw = hbox[2] - hbox[0] + 34
    hh = 64
    draw.rounded_rectangle([hx - 4, hy2 + 4, hx + hw, hy2 + hh + 4], radius=14, fill=(245, 158, 11, 245))
    draw.text((hx + 14, hy2), hl_text, font=f_hero, fill=(10, 14, 22))

    # 4. Editorial Intro Copy with Vertical Gold Accent Bar
    cy = 326
    draw.rounded_rectangle([hx, cy + 4, hx + 5, cy + 88], radius=2, fill=(245, 158, 11, 235))
    draw.text((hx + 20, cy), "Built VybZ Music — a 100% free,", font=f_body, fill=(226, 232, 240))
    draw.text((hx + 20, cy + 31), "ad-free Indian music platform.", font=f_body_bold, fill=(253, 224, 71))
    draw.text((hx + 20, cy + 62), "No interruptions, just pure vibes.", font=f_body, fill=(203, 213, 225))

    # 5. 3 Compact Dark-Glass Feature Pills in a Horizontal Row
    row_y = 446
    card_w = 138
    card_h = 104
    gap = 16

    items = [
        ("ads", "Completely", "Ad-Free"),
        ("note", "100% Free", "to Use"),
        ("inf", "Just Music", "& Good Vibes"),
    ]

    for idx, (itype, line1, line2) in enumerate(items):
        cx = hx + idx * (card_w + gap)
        draw.rounded_rectangle(
            [cx, row_y, cx + card_w, row_y + card_h],
            radius=18,
            fill=(14, 18, 28, 225),
            outline=(245, 158, 11, 95),
            width=1,
        )
        # Icon circle at top center of card
        icx = cx + card_w // 2
        icy = row_y + 28
        if itype == "ads":
            draw.ellipse([icx - 18, icy - 18, icx + 18, icy + 18], fill=(40, 16, 22, 255), outline=(239, 68, 68, 235), width=2)
            draw.text((icx - 13, icy - 8), "ADS", font=f_icon_sm, fill=(255, 255, 255))
            draw.line([icx - 12, icy + 12, icx + 12, icy - 12], fill=(239, 68, 68, 255), width=2)
        elif itype == "note":
            draw.ellipse([icx - 18, icy - 18, icx + 18, icy + 18], fill=(24, 30, 44, 255), outline=(245, 158, 11, 220), width=2)
            draw.ellipse([icx - 9, icy + 3, icx - 2, icy + 9], fill=(253, 224, 71))
            draw.ellipse([icx + 2, icy + 1, icx + 9, icy + 7], fill=(253, 224, 71))
            draw.line([icx - 3, icy + 6, icx - 3, icy - 8], fill=(253, 224, 71), width=2)
            draw.line([icx + 8, icy + 4, icx + 8, icy - 10], fill=(253, 224, 71), width=2)
            draw.line([icx - 3, icy - 8, icx + 9, icy - 10], fill=(253, 224, 71), width=3)
        else:
            draw.ellipse([icx - 18, icy - 18, icx + 18, icy + 18], fill=(24, 30, 44, 255), outline=(245, 158, 11, 220), width=2)
            draw.ellipse([icx - 11, icy - 5, icx, icy + 6], outline=(253, 224, 71), width=2)
            draw.ellipse([icx, icy - 5, icx + 11, icy + 6], outline=(253, 224, 71), width=2)

        # Centered 2-line label
        b1 = draw.textbbox((0, 0), line1, font=f_feat)
        b2 = draw.textbbox((0, 0), line2, font=f_feat)
        draw.text((cx + (card_w - (b1[2] - b1[0])) // 2, row_y + 52), line1, font=f_feat, fill=(241, 245, 249))
        draw.text((cx + (card_w - (b2[2] - b2[0])) // 2, row_y + 73), line2, font=f_feat, fill=(253, 224, 71))

    # 6. Bottom-Center Glowing CTA Button
    btn_w, btn_h = 410, 66
    btn_x = (W - btn_w) // 2
    btn_y = 846

    bglow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bg_draw = ImageDraw.Draw(bglow)
    bg_draw.rounded_rectangle([btn_x - 8, btn_y - 8, btn_x + btn_w + 8, btn_y + btn_h + 8], radius=40, fill=(245, 158, 11, 100))
    bglow = bglow.filter(ImageFilter.GaussianBlur(22))
    img = Image.alpha_composite(img, bglow)
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle([btn_x, btn_y, btn_x + btn_w, btn_y + btn_h], radius=33, fill=(245, 158, 11, 255), outline=(253, 224, 71, 255), width=2)

    # Play triangle + text centered inside button
    btn_txt = "Try VybZ Music Now!"
    btbox = draw.textbbox((0, 0), btn_txt, font=f_btn)
    total_cw = 28 + (btbox[2] - btbox[0])
    start_cx = btn_x + (btn_w - total_cw) // 2
    # Play icon
    py_mid = btn_y + btn_h // 2
    draw.polygon([(start_cx, py_mid - 10), (start_cx, py_mid + 10), (start_cx + 18, py_mid)], fill=(10, 14, 22))
    draw.text((start_cx + 28, py_mid - (btbox[3] - btbox[1]) // 2 - 4), btn_txt, font=f_btn, fill=(10, 14, 22))

    # 7. Exact URL Pill Below CTA
    url_txt = "https://www.vybzmusic.online/"
    ubox = draw.textbbox((0, 0), url_txt, font=f_url)
    uw = (ubox[2] - ubox[0]) + 54
    uh = 46
    ux = (W - uw) // 2
    uy = 928
    draw.rounded_rectangle([ux, uy, ux + uw, uy + uh], radius=23, fill=(12, 16, 26, 235), outline=(245, 158, 11, 130), width=1)
    draw.text((ux + 27, uy + (uh - (ubox[3] - ubox[1])) // 2 - 3), url_txt, font=f_url, fill=(253, 224, 71))

    # 8. Bottom Sign-off Tagline
    tag_txt = "Play. Feel. Repeat.  •  Support this indie music project"
    tbox = draw.textbbox((0, 0), tag_txt, font=f_tag)
    draw.text(((W - (tbox[2] - tbox[0])) // 2, 992), tag_txt, font=f_tag, fill=(203, 213, 225))

    # Subtle outer gold frame
    draw.rounded_rectangle([14, 14, W - 14, H - 14], radius=24, outline=(245, 158, 11, 55), width=1)

    img.convert("RGB").save(out_path, quality=95, optimize=True)
    print("Saved premium mix poster to", out_path)

if __name__ == "__main__":
    create_premium_mix()
