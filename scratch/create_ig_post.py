import os
from PIL import Image, ImageDraw, ImageFont

def create_ig_post():
    base_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\ig_post_base_1795575327600.jpg"
    logo_path = "public/logo.png"
    out_path = r"C:\Users\HP\.gemini\antigravity\brain\c6d727f8-5689-4512-99b6-9df1fa4c7d3d\vybz_instagram_post.jpg"

    img = Image.open(base_path).convert("RGBA")
    
    # Resize and center-crop to exact Instagram 4:5 (1080x1350)
    target_w, target_h = 1080, 1350
    src_w, src_h = img.size
    scale = max(target_w / src_w, target_h / src_h)
    new_w = int(src_w * scale)
    new_h = int(src_h * scale)
    img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = (new_w - target_w) // 2
    top = (new_h - target_h) // 2
    img = img.crop((left, top, left + target_w, top + target_h))

    # Add subtle top and bottom dark vignette gradients for crisp text contrast
    overlay = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    for y in range(420):
        alpha = int(175 * (1 - y / 420) ** 1.4)
        odraw.line([(0, y), (target_w, y)], fill=(7, 10, 16, alpha))
    for y in range(target_h - 220, target_h):
        alpha = int(200 * ((y - (target_h - 220)) / 220) ** 1.2)
        odraw.line([(0, y), (target_w, y)], fill=(7, 10, 16, alpha))
    img = Image.alpha_composite(img, overlay)

    draw = ImageDraw.Draw(img)

    # Fonts
    font_bold_path = "C:/Windows/Fonts/segoeuib.ttf"
    font_reg_path = "C:/Windows/Fonts/segoeui.ttf"
    if not os.path.exists(font_bold_path):
        font_bold_path = "C:/Windows/Fonts/arialbd.ttf"
        font_reg_path = "C:/Windows/Fonts/arial.ttf"

    font_pill = ImageFont.truetype(font_bold_path, 22)
    font_hook = ImageFont.truetype(font_bold_path, 42)
    font_hook_gold = ImageFont.truetype(font_bold_path, 44)
    font_cta_title = ImageFont.truetype(font_bold_path, 34)
    font_cta_sub = ImageFont.truetype(font_reg_path, 24)

    # 1. Top Pill Badge
    pill_text = "100% AD-FREE  •  SCREEN LOCK PLAY  •  FREE"
    pbox = draw.textbbox((0, 0), pill_text, font=font_pill)
    pw = pbox[2] - pbox[0] + 44
    ph = 44
    px = (target_w - pw) // 2
    py = 56
    draw.rounded_rectangle([px, py, px + pw, py + ph], radius=22, fill=(18, 22, 32, 230), outline=(245, 158, 11, 200), width=2)
    tx = px + (pw - (pbox[2] - pbox[0])) // 2
    ty = py + (ph - (pbox[3] - pbox[1])) // 2 - 2
    draw.text((tx, ty), pill_text, font=font_pill, fill=(253, 224, 71))

    # 2. Main POV Hook Text (Upper Negative Space)
    lines = [
        ("POV: Spotify wanted ₹119/month just so I", (255, 255, 255), font_hook),
        ("wouldn't hear dental insurance ads between", (255, 255, 255), font_hook),
        ("Arijit Singh songs...", (255, 255, 255), font_hook),
        ("so I switched to this hidden gem.", (251, 191, 36), font_hook_gold),
    ]

    curr_y = 132
    for text, color, fnt in lines:
        bbox = draw.textbbox((0, 0), text, font=fnt)
        tw = bbox[2] - bbox[0]
        x = (target_w - tw) // 2
        # Soft drop shadow
        draw.text((x + 2, curr_y + 2), text, font=fnt, fill=(0, 0, 0, 180))
        draw.text((x, curr_y), text, font=fnt, fill=color)
        curr_y += 58

    # 3. Bottom Glassmorphic CTA Pill (on the dark wooden table edge)
    bar_w, bar_h = 880, 108
    bar_x = (target_w - bar_w) // 2
    bar_y = target_h - 150
    draw.rounded_rectangle(
        [bar_x, bar_y, bar_x + bar_w, bar_y + bar_h],
        radius=28,
        fill=(14, 18, 28, 235),
        outline=(245, 158, 11, 160),
        width=2
    )

    # Paste VybZ Logo inside bottom bar
    if os.path.exists(logo_path):
        logo = Image.open(logo_path).convert("RGBA").resize((72, 72), Image.Resampling.LANCZOS)
        img.paste(logo, (bar_x + 24, bar_y + (bar_h - 72) // 2), logo)

    # CTA Text inside bottom bar
    text_x = bar_x + 114
    draw.text((text_x, bar_y + 18), "vybzmusic.online", font=font_cta_title, fill=(253, 224, 71))
    draw.text((text_x, bar_y + 62), "No Login  •  2000s & Lo-Fi  •  Android APK Available", font=font_cta_sub, fill=(210, 220, 235))

    img.convert("RGB").save(out_path, quality=94, optimize=True)
    print("Saved Instagram Post to", out_path)

if __name__ == "__main__":
    create_ig_post()
