"""Run after npm run standalone with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright


def run(page):
    def tap(*controls):
        for key in controls:
            page.locator('#' + key).tap()

    page.locator('[data-bench="1"]').tap()
    expect(page.locator('#can-control')).to_be_hidden()
    page.locator('[data-pick="1"]').tap()
    tap('cap-control', 'plastic-target', 'bottle-control', 'drain-target')
    page.locator('[data-bench="0"]').tap()
    tap('can-control', 'drain-target')
    page.reload()
    expect(page.locator('#score')).to_have_text('200')
    tap('metal-target')
    page.locator('[data-bench="1"]').tap()
    expect(page.locator('#cap-control')).to_be_hidden()
    tap('drain-target', 'label-control', 'plastic-target', 'bottle-control', 'pet-target')
    expect(page.locator('#shift-progress')).to_have_text('2/9 sorted')

    for count in range(3, 10):
        page.locator('[data-pick]').first.tap()
        if page.locator('#can-control').is_visible():
            tap('can-control', 'drain-target', 'metal-target')
        elif page.locator('#lid-control').is_visible():
            tap('lid-control', 'plastic-target', 'rice-control', 'burnable-target',
                'tray-control', 'drain-target', 'plastic-target')
        else:
            tap('cap-control', 'plastic-target', 'label-control', 'plastic-target',
                'bottle-control', 'drain-target', 'drain-target', 'pet-target')
        expect(page.locator('#shift-progress')).to_have_text(f'{count}/9 sorted')
    best = page.locator('#score').inner_text()
    page.reload()
    tap('replay')
    expect(page.locator('#best')).to_have_text(best)
    expect(page.locator('#score')).to_have_text('0')
    expect(page.locator('#shift-progress')).to_have_text('0/9 sorted')


if __name__ == '__main__':
    files = partial(SimpleHTTPRequestHandler, directory='dist')
    with ThreadingHTTPServer(('127.0.0.1', 0), files) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(reduced_motion='reduce', has_touch=True, is_mobile=True, viewport={'width':360,'height':800})
        page.set_default_timeout(3500)
        page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
        run(page)
        browser.close()
        server.shutdown()
