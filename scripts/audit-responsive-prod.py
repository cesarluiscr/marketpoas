#!/usr/bin/env python3
"""Revisión responsive CON SESIÓN admin en PRODUCCIÓN."""
from playwright.sync_api import sync_playwright

URL = 'https://marketpoas.vercel.app/'

SIZES = [
    ('iPhone-SE',    320, 568),
    ('iPhone-13',    390, 844),
    ('iPad-mini',    768, 1024),
]

def check_page(page, w, label):
    problems = []
    ov = page.evaluate('''() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
    })''')
    if ov['sw'] > ov['cw'] + 2:
        problems.append(f"overflow X: {ov['sw']} > {ov['cw']}")
    clipped = page.evaluate('''() => {
        const cw = document.documentElement.clientWidth;
        const out = [];
        document.querySelectorAll('button, a, h1, h2, [role="button"], input, select').forEach(e => {
            const r = e.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && r.right > cw + 1) {
                let parent = e.parentElement, inScroll = false;
                while (parent && parent !== document.body) {
                    const cs = window.getComputedStyle(parent);
                    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll')) {
                        const pr = parent.getBoundingClientRect();
                        if (pr.right <= cw + 1) { inScroll = true; break; }
                    }
                    parent = parent.parentElement;
                }
                if (!inScroll) out.push({tag: e.tagName, text: (e.textContent||'').trim().slice(0,25), right: Math.round(r.right)});
            }
        });
        return out.slice(0, 5);
    }''')
    for c in clipped:
        problems.append(f"clipped: <{c['tag']}> '{c['text']}' right={c['right']} (vp={w})")
    overlaps = page.evaluate('''() => {
        const btns = Array.from(document.querySelectorAll('header button')).filter(b => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.top < 100;
        });
        const out = [];
        for (let i = 0; i < btns.length; i++)
            for (let j = i+1; j < btns.length; j++) {
                const a = btns[i].getBoundingClientRect(), b = btns[j].getBoundingClientRect();
                if (a.right > b.x + 1 && b.right > a.x + 1 && Math.abs(a.y - b.y) < 30) {
                    out.push(`overlap ${(btns[i].textContent||'').trim().slice(0,12)} ↔ ${(btns[j].textContent||'').trim().slice(0,12)}`);
                }
            }
        return out;
    }''')
    for o in overlaps:
        problems.append(f"header {o}")
    return problems

with sync_playwright() as p:
    browser = p.chromium.launch()
    total = 0
    for name, w, h in SIZES:
        ctx = browser.new_context(viewport={'width': w, 'height': h})
        page = ctx.new_page()
        page.goto(URL, wait_until='networkidle', timeout=30000)
        page.wait_for_timeout(2500)
        # Login admin
        page.locator('header button').nth(1).click(timeout=3000)
        page.wait_for_timeout(800)
        page.locator('button:has-text("Admin")').first.click(timeout=3000)
        page.wait_for_timeout(500)
        page.fill('input#adminEmail', 'admin@marketpoas.cr')
        page.fill('input#adminPassword', 'MARKETPOAS2026')
        page.locator('button:has-text("Entrar como admin")').click(timeout=3000)
        page.wait_for_timeout(4000)
        print(f"=== {name} (admin logueado) ===")
        # Tabs principales
        for tab in ['Inicio', 'Mapa', 'Comunidad', 'Chat', 'Míos', 'Admin']:
            try:
                page.locator(f'nav button:has-text("{tab}")').first.click(timeout=3000)
                page.wait_for_timeout(1500)
                probs = check_page(page, w, tab)
                if probs:
                    print(f"  {tab}: {probs}")
                    total += len(probs)
                else:
                    print(f"  {tab}: OK")
                # Sub-tabs Míos
                if tab == 'Míos':
                    # Dialog "Cambiar contraseña"
                    try:
                        page.locator('button:has-text("Cambiar contraseña")').first.click(timeout=2000)
                        page.wait_for_timeout(800)
                        probs = check_page(page, w, 'Cambiar pass dialog')
                        if probs:
                            print(f"    dialog Cambiar pass: {probs}")
                            total += len(probs)
                        else:
                            print(f"    dialog Cambiar pass: OK")
                        page.keyboard.press('Escape')
                        page.wait_for_timeout(500)
                    except Exception as e:
                        print(f"    dialog Cambiar pass: {str(e)[:50]}")
                    for sub in ['Favoritos', 'Ofertas', 'Búsquedas']:
                        try:
                            page.locator(f'button:has-text("{sub}")').first.click(timeout=2000)
                            page.wait_for_timeout(800)
                            probs = check_page(page, w, f'Míos-{sub}')
                            if probs:
                                print(f"    sub {sub}: {probs}")
                                total += len(probs)
                            else:
                                print(f"    sub {sub}: OK")
                        except Exception as e:
                            print(f"    sub {sub}: click falló - {str(e)[:40]}")
                # Sub-secciones Admin
                if tab == 'Admin':
                    for sub in ['Resumen', 'KYC', 'Denuncias', 'Tablón', 'Eventos', 'Comercios', 'Usuarios']:
                        try:
                            page.locator(f'button:has-text("{sub}")').first.click(timeout=2000)
                            page.wait_for_timeout(800)
                            probs = check_page(page, w, f'Admin-{sub}')
                            if probs:
                                print(f"    sub {sub}: {probs}")
                                total += len(probs)
                            else:
                                print(f"    sub {sub}: OK")
                        except Exception as e:
                            print(f"    sub {sub}: click falló - {str(e)[:40]}")
            except Exception as e:
                print(f"  {tab}: nav click falló - {str(e)[:60]}")
        ctx.close()
    print(f"\nTOTAL problemas con admin en producción: {total}")
    browser.close()
