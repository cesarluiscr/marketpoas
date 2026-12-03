#!/usr/bin/env python3
"""Genera capturas de pantalla para Google Play Store (1080x1920)."""
import os
from playwright.sync_api import sync_playwright

OUT_DIR = '/home/z/my-project/download/playstore-screenshots'
os.makedirs(OUT_DIR, exist_ok=True)

URL = 'http://localhost:3000/'
W, H = 390, 844  # tamano movil (la nav inferior solo aparece en pantallas pequenas)

with sync_playwright() as p:
    browser = p.chromium.launch()

    # PRIMERO: capturar onboarding (sin localStorage)
    ctx1 = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
    page1 = ctx1.new_page()
    page1.goto(URL, wait_until='networkidle', timeout=30000)
    page1.wait_for_timeout(3500)
    page1.screenshot(path=os.path.join(OUT_DIR, '02-onboarding.png'), full_page=False)
    print('02-onboarding.png')
    ctx1.close()

    # DESPUES: capturar el resto con onboarding ya completado
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
    # Pre-cargar localStorage antes de navegar
    ctx.add_init_script('localStorage.setItem("marketpoas-onboarding-completed", "1")')
    page = ctx.new_page()
    page.goto(URL, wait_until='domcontentloaded', timeout=30000)
    page.wait_for_timeout(3000)

    # 1. Home
    page.screenshot(path=os.path.join(OUT_DIR, '01-home.png'), full_page=False)
    print('01-home.png')

    # 3. Mapa con clustering
    try:
        page.locator('nav button:has-text("Mapa")').first.click(timeout=5000)
        page.wait_for_timeout(5000)
        page.screenshot(path=os.path.join(OUT_DIR, '03-mapa.png'), full_page=False)
        print('03-mapa.png')
    except Exception as e:
        print(f'  Mapa: {str(e)[:60]}')

    # 4. Comunidad
    try:
        page.locator('nav button:has-text("Comunidad")').first.click(timeout=5000)
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(OUT_DIR, '04-comunidad.png'), full_page=False)
        print('04-comunidad.png')
    except Exception as e:
        print(f'  Comunidad: {str(e)[:60]}')

    # 5. Chat (sin sesion)
    try:
        page.locator('nav button:has-text("Chat")').first.click(timeout=5000)
        page.wait_for_timeout(2000)
        page.screenshot(path=os.path.join(OUT_DIR, '05-chat.png'), full_page=False)
        print('05-chat.png')
    except Exception as e:
        print(f'  Chat: {str(e)[:60]}')

    # 6. Login modal
    try:
        page.locator('header button').nth(1).click(timeout=5000)
        page.wait_for_timeout(1000)
        page.screenshot(path=os.path.join(OUT_DIR, '06-login.png'), full_page=False)
        print('06-login.png')
    except Exception as e:
        print(f'  Login: {str(e)[:60]}')

    browser.close()

print('Capturas listas en', OUT_DIR)
