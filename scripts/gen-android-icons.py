#!/usr/bin/env python3
"""Genera todos los iconos de la app Android MarketPoás en sus densidades:
   - mipmap-mdpi 48x48, hdpi 72, xhdpi 96, xxhdpi 144, xxxhdpi 192
   - Round icon (mismo juego)
   - Foreground adaptativo 108dp (con safe zone 72dp)
   - Background adaptativo (color sólido)
   - Play Store icon 512x512
"""
import os
import shutil
from PIL import Image, ImageDraw, ImageFilter

SRC = '/home/z/my-project/public/icon-512.png'
SRC_MASK = '/home/z/my-project/public/icon-maskable-512.png'
RES_DIR = '/home/z/my-project/android-app/app/src/main/res'
PLAY_ICON = '/home/z/my-project/android-app/app/src/main/playstore-icon.png'

# Densidades mipmap estándar ( launcher icon )
DENSITIES = {
    'mipmap-mdpi':    48,
    'mipmap-hdpi':    72,
    'mipmap-xhdpi':   96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
}

# 1) Iconos launcher clasicos (rectangulares con esquinas redondeadas)
src = Image.open(SRC).convert('RGBA')
src_mask = Image.open(SRC_MASK).convert('RGBA')

for folder, size in DENSITIES.items():
    out_dir = os.path.join(RES_DIR, folder)
    os.makedirs(out_dir, exist_ok=True)
    # Rectangular (con esquinas redondeadas)
    icon = src.resize((size, size), Image.LANCZOS)
    # Aplicar esquinas redondeadas (10% del tamano)
    radius = size // 10
    mask = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, size-1, size-1], radius=radius, fill=255)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.paste(icon, (0, 0), mask)
    out.save(os.path.join(out_dir, 'ic_launcher.png'))
    # Round icon (mascara circular)
    icon_round = src_mask.resize((size, size), Image.LANCZOS)
    mask_r = Image.new('L', (size, size), 0)
    d_r = ImageDraw.Draw(mask_r)
    d_r.ellipse([0, 0, size-1, size-1], fill=255)
    out_r = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out_r.paste(icon_round, (0, 0), mask_r)
    out_r.save(os.path.join(out_dir, 'ic_launcher_round.png'))
    print(f'  {folder}: {size}x{size} OK')

# 2) Icono adaptativo (Android 8+): mipmap-anydpi-v26 con foreground + background
# Foreground: 108dp x densidad (con safe zone central de 72dp)
ADAPTIVE_SIZES = {
    'mipmap-mdpi':    108,
    'mipmap-hdpi':    162,
    'mipmap-xhdpi':   216,
    'mipmap-xxhdpi':  324,
    'mipmap-xxxhdpi': 432,
}

for folder, size in ADAPTIVE_SIZES.items():
    out_dir = os.path.join(RES_DIR, folder)
    os.makedirs(out_dir, exist_ok=True)
    # Foreground: logo centrado en safe zone (72/108 = 66.6% del tamano)
    fg = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    safe = int(size * 0.6667)
    logo = src.resize((safe, safe), Image.LANCZOS)
    offset = (size - safe) // 2
    fg.paste(logo, (offset, offset), logo)
    fg.save(os.path.join(out_dir, 'ic_launcher_foreground.png'))
    # Background: color sólido de la marca (#0a3d2e)
    bg = Image.new('RGBA', (size, size), (10, 61, 46, 255))
    bg.save(os.path.join(out_dir, 'ic_launcher_background.png'))
    print(f'  adaptive {folder}: {size}x{size} OK')

# 3) Icono adaptativo XML (mipmap-anydpi-v26)
xml_dir = os.path.join(RES_DIR, 'mipmap-anydpi-v26')
os.makedirs(xml_dir, exist_ok=True)
with open(os.path.join(xml_dir, 'ic_launcher.xml'), 'w') as f:
    f.write('''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
''')
with open(os.path.join(xml_dir, 'ic_launcher_round.xml'), 'w') as f:
    f.write('''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
''')
print('  mipmap-anydpi-v26 XML OK')

# 4) Icono 512x512 para Play Store (en /app/src/main/playstore-icon.png)
play = src.resize((512, 512), Image.LANCZOS)
play.save(PLAY_ICON)
print(f'  playstore-icon.png: 512x512 OK')

print('\nTodos los iconos generados.')
