"""Run after npm run standalone with Python Playwright and Chromium installed."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright


def run(page):
    def tap(*controls):
        for key in controls:
            page.locator('#' + key).tap()

    def seconds(count):
        page.evaluate('(n) => {while(n--) window.advance()}', count)

    tap('can-control')
    clock = page.locator('#sink-clock')
    expect(clock).to_be_hidden()
    page.tap('.station .drain')
    expect(clock).to_be_visible()
    expect(clock).to_have_text('3s')
    expect(page.locator('.tap-water')).to_be_visible()
    page.locator('[data-pick="1"]').tap()
    parts = page.locator('[data-bench="1"] .parts-left')
    expect(parts).to_have_text('3')
    tap('cap-control', 'plastic-target')
    expect(parts).to_have_text('2')
    expect(page.locator('.tap-water')).to_be_visible()
    seconds(1)
    expect(clock).to_be_visible()
    expect(clock).to_have_text('2s')
    if os.getenv('CAPTURE'):
        page.screenshot(path='../sink-clock.png')
    seconds(2)
    expect(clock).to_be_hidden()
    expect(page.locator('.tap-water')).to_be_hidden()
    page.reload()
    expect(page.locator('#score')).to_have_text('150')
    page.locator('[data-bench="0"]').tap()
    tap('metal-target')
    expect(page.locator('[data-bench="0"] .bench-item')).to_have_count(0)
    expect(parts).to_have_text('2')
    page.locator('[data-bench="1"]').tap()
    expect(page.locator('#cap-control')).to_be_hidden()
    tap('bottle-control', 'drain-target', 'drain-target')
    seconds(5)
    tap('label-control', 'plastic-target', 'bottle-control', 'pet-target')
    expect(page.locator('#shift-progress')).to_have_text('2/18 sorted')
    expect(page.locator('#phase')).to_contain_text('FEVER')
    for count in range(3, 19):
        for _ in range(20):
            if page.locator('[data-pick]').count():
                break
            seconds(1)
        page.locator('[data-pick]').first.tap()
        if page.locator('#can-control').is_visible():
            tap('can-control', 'drain-target')
            dest = 'metal-target'
        elif page.locator('#lid-control').is_visible():
            tap('lid-control', 'plastic-target', 'rice-control', 'burnable-target',
                'tray-control', 'drain-target')
            dest = 'plastic-target'
        elif page.locator('#carton-control').is_visible():
            tap('carton-control','drain-target')
            dest='cartons-target'
        elif page.locator('#news-control').is_visible():
            tap('news-control')
            dest='papers-target'
        elif page.locator('#box-control').is_visible():
            tap('box-control')
            dest='cardboard-target'
        elif page.locator('#cup-control').is_visible():
            tap('foil-control','burnable-target','cup-control','drain-target')
            dest='plastic-target'
        elif page.locator('#wrapper-control').is_visible():
            tap('wrapper-control','plastic-target','crumbs-control')
            dest='burnable-target'
        elif page.locator('#pot-control').is_visible():
            tap('seal-control','plastic-target','pot-control','drain-target')
            dest='plastic-target'
        elif page.locator('#jar-control').is_visible():
            tap('jarLid-control','lids-target','jar-control','drain-target')
            dest='glass-target'
        elif page.locator('#issho-control').is_visible():
            tap('stopper-control','lids-target','issho-control','drain-target')
            dest='returnable-target'
        else:
            tap('cap-control', 'plastic-target', 'label-control', 'plastic-target',
                'bottle-control', 'drain-target', 'drain-target')
            dest = 'pet-target'
        seconds(5)
        if dest=='cartons-target':
            page.tap('[data-tool="scissors"]')
            tap('carton-control')
        if dest in ['cartons-target','cardboard-target']:
            page.tap('[data-tool="press"]')
            tap('carton-control' if dest=='cartons-target' else 'box-control')
        tap(dest)
        expect(page.locator('#shift-progress')).to_have_text(f'{count}/18 sorted')
    best = page.locator('#score').inner_text()
    page.reload()
    expect(page.locator('#stars')).to_have_text('★★★')
    tap('retry')
    expect(page.locator('#best')).to_have_text(best)
    expect(page.locator('#score')).to_have_text('0')
    tap('can-control')
    seconds(80)
    expect(page.locator('#report')).to_be_visible()
    tap('fresh')
    expect(page.locator('#shift-progress')).to_have_text('0/18 sorted')


if __name__ == '__main__':
    files = partial(SimpleHTTPRequestHandler, directory='dist')
    with ThreadingHTTPServer(('127.0.0.1', 0), files) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(reduced_motion='reduce', has_touch=True, is_mobile=True, viewport={'width':360,'height':800})
        page.set_default_timeout(3500)
        page.add_init_script("""const timer = window.setInterval;
        window.setInterval = (fn,ms) => ms === 1000 ? (window.advance=fn, -1) : timer(fn,ms)""")
        page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
        page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
        page.click('#practice-modes summary')
        page.click('#arcade')
        run(page)
        browser.close()
        server.shutdown()
