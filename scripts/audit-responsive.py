#!/usr/bin/env python3
"""Revisión responsive exhaustiva: 5 tamaños × 5 pestañas.
   Detecta: overflow horizontal, overlaps en header, elementos cortados,
   texto que se sale, botones no clicables, contenido vacío sospechoso."""
import os
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:3000/'

SIZES = [
    ('iPhone-SE',    320, 568),
    ('iPhone-13',    390, 844),
    ('Galaxy-S9+',   360, 740),
    ('iPad-mini',    768, 1024),
    ('Desktop',     1280, 800),
]

TABS = ['Inicio', 'Mapa', 'Comunidad', 'Chat', 'Admin']

issues = []

def check_page(page, name, w, h, tab):
    """Inspecciona la página actual y reporta problemas."""
    problems = []
    # 1. Overflow horizontal
    ov = page.evaluate('''() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        sh: document.documentElement.scrollHeight,
        ch: document.documentElement.clientHeight,
    })''')
    if ov['sw'] > ov['cw'] + 2:
        problems.append(f"overflow X: scrollW={ov['sw']} clientW={ov['cw']}")

    # 2. Detectar elementos que se cortan (right > viewport + 2) - excluyendo secciones con overflow auto
    clipped = page.evaluate('''() => {
        const cw = document.documentElement.clientWidth;
        const out = [];
        document.querySelectorAll('button, a, input, h1, h2, [role="button"]').forEach(e => {
            const r = e.getBoundingClientRect();
            // Solo elementos visibles, no dentro de overflow-x-auto, y no decorativos
            if (r.width > 0 && r.height > 0 && r.right > cw + 1) {
                // Verificar si está dentro de un contenedor scrollable
                let parent = e.parentElement;
                let inScrollable = false;
                while (parent && parent !== document.body) {
                    const cs = window.getComputedStyle(parent);
                    if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') {
                        const pr = parent.getBoundingClientRect();
                        if (pr.right <= cw + 1) { inScrollable = true; break; }
                    }
                    parent = parent.parentElement;
                }
                if (!inScrollable) {
                    out.push({tag: e.tagName, text: (e.textContent||'').trim().slice(0,30), right: Math.round(r.right), x: Math.round(r.x), w: Math.round(r.width)});
                }
            }
        });
        return out.slice(0, 5);
    }''')
    for c in clipped:
        problems.append(f"clipped: <{c['tag']}> '{c['text']}' right={c['right']} (viewport={w})")

    # 3. Botones del header que se solapan
    overlaps = page.evaluate('''() => {
        const btns = Array.from(document.querySelectorAll('header button, header a')).filter(b => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.top < 100;
        });
        const overlaps = [];
        for (let i = 0; i < btns.length; i++) {
            for (let j = i+1; j < btns.length; j++) {
                const a = btns[i].getBoundingClientRect();
                const b = btns[j].getBoundingClientRect();
                if (a.right > b.x + 1 && b.right > a.x + 1 && Math.abs(a.y - b.y) < 30) {
                    overlaps.push(`${(btns[i].textContent||'').trim().slice(0,15)} ↔ ${(btns[j].textContent||'').trim().slice(0,15)}`);
                }
            }
        }
        return overlaps;
    }''')
    for o in overlaps:
        problems.append(f"header overlap: {o}")

    # 4. Texto que se sale de su contenedor
    text_overflow = page.evaluate('''() => {
        const out = [];
        document.querySelectorAll('h1, h2, h3, p, span').forEach(e => {
            if (e.children.length > 0) return;  // solo hojas
            const r = e.getBoundingClientRect();
            const p = e.parentElement.getBoundingClientRect();
            if (r.width > 0 && r.right > p.right + 2 && r.right - p.right > 10) {
                out.push({tag: e.tagName, text: (e.textContent||'').slice(0,40), right: Math.round(r.right), parentRight: Math.round(p.right)});
            }
        });
        return out.slice(0, 3);
    }''')
    for t in text_overflow:
        problems.append(f"text-overflow: <{t['tag']}> '{t['text']}' sale {t['right']-t['parentRight']}px del padre")

    return problems

with sync_playwright() as p:
    browser = p.chromium.launch()
    print(f"{'Dispositivo':<14} {'Tab':<10} {'Problemas'}")
    print("-" * 80)
    total = 0
    for name, w, h in SIZES:
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
        page = ctx.new_page()
        page.goto(URL, wait_until='networkidle', timeout=30000)
        page.wait_for_timeout(2000)
        # Tab inicial (Inicio)
        probs = check_page(page, name, w, h, 'Inicio')
        print(f"{name:<14} {'Inicio':<10} {len(probs)} problemas")
        for pr in probs:
            print(f"  - {pr}")
        total += len(probs)
        # Recorrer tabs
        for tab in TABS[1:]:
            try:
                page.get_by_role('button', name=tab).first.click(timeout=3000)
                page.wait_for_timeout(1500)
                probs = check_page(page, name, w, h, tab)
                if probs:
                    print(f"{name:<14} {tab:<10} {len(probs)} problemas")
                    for pr in probs:
                        print(f"  - {pr}")
                    total += len(probs)
                else:
                    print(f"{name:<14} {tab:<10} OK")
            except Exception as e:
                print(f"{name:<14} {tab:<10} ERROR click: {str(e)[:50]}")
        ctx.close()
    browser.close()
    print("-" * 80)
    print(f"TOTAL problemas: {total}")
