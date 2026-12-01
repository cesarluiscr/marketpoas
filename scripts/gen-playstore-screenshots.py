#!/usr/bin/env python3
"""Genera capturas de pantalla para Google Play Store (1080x1920 teléfono).
   Toma el home, el mapa y un detalle de anuncio."""
from playwright.sync_api import sync_playwright
import os

OUT_DIR = '/home/z/my-project/download/playstore-screenshots'
os.makedirs(OUT_DIR, exist_ok=True)

URL = 'http://localhost:3000/'

# Tamaño 1080x1920 (móvil, recomendado por Play Store)
W, H = 1080, 1920

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto(URL, wait_until='networkidle', timeout=30000)
    page.wait_for_timeout(2000)

    # Captura 1: home
    page.screenshot(path=os.path.join(OUT_DIR, '01-home.png'), full_page=False)
    print('01-home.png')

    # Captura 2: mapa
    try:
        page.get_by_role('button', name='Mapa').click(timeout=3000)
        page.wait_for_timeout(2500)
        page.screenshot(path=os.path.join(OUT_DIR, '02-mapa.png'), full_page=False)
        print('02-mapa.png')
    except Exception as e:
        print('  Mapa:', str(e)[:80])

    # Captura 3: comunidad
    try:
        page.get_by_role('button', name='Comunidad').click(timeout=3000)
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(OUT_DIR, '03-comunidad.png'), full_page=False)
        print('03-comunidad.png')
    except Exception as e:
        print('  Comunidad:', str(e)[:80])

    # Captura 4: chat (vacío o con mensajes)
    try:
        page.get_by_role('button', name='Chat').click(timeout=3000)
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(OUT_DIR, '04-chat.png'), full_page=False)
        print('04-chat.png')
    except Exception as e:
        print('  Chat:', str(e)[:80])

    # Captura 5: modo oscuro en home
    try:
        page.get_by_role('button', name='Mapa').click(timeout=3000)  # vuelvo a home por botón superior
        page.wait_for_timeout(500)
    except:
        pass
    page.screenshot(path=os.path.join(OUT_DIR, '05-final.png'), full_page=False)
    print('05-final.png')

    browser.close()

print('Capturas listas en', OUT_DIR)
