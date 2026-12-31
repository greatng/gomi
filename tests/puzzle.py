"""Run after npm run standalone with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


def play(page):
    def press(*ids):
        for key in ids:
            page.locator('#' + key).press('Enter')

    stamp = page.locator('#completion-stamp')
    press('can-control', 'metal-target')
    expect(page.locator('#feedback')).to_contain_text('Rinse')
    press('drain-target', 'metal-target')
    expect(stamp).to_be_visible()
    press('next')
    press('bottle-control', 'drain-target')
    expect(page.locator('#feedback')).to_contain_text('cap')
    press('cap-control', 'pet-target')
    expect(page.locator('#feedback')).to_contain_text('Plastic')
    press('label-control', 'bottle-control', 'drain-target', 'pet-target')
    expect(page.locator('#feedback')).to_contain_text('Rinse')
    press('drain-target', 'pet-target')
    expect(stamp).to_be_hidden()
    expect(page.locator('#bottle-control')).to_be_hidden()
    press('cap-control', 'plastic-target', 'label-control', 'plastic-target')
    expect(stamp).to_be_visible()
    press('replay')
    expect(stamp).to_be_hidden()
    for part in ['cap', 'label', 'bottle']:
        expect(page.locator('#' + part + '-control')).to_be_visible()


    press('cap-control', 'plastic-target', 'label-control', 'plastic-target')
    page.reload()
    expect(page.locator('#cap-control')).to_be_hidden()
    press('bottle-control', 'drain-target', 'drain-target', 'pet-target', 'next')
    press('lid-control', 'plastic-target', 'rice-control', 'burnable-target')
    press('tray-control', 'drain-target', 'plastic-target')
    expect(stamp).to_be_visible()
    page.reload()
    expect(stamp).to_be_visible()
    press('next','carton-control','drain-target','cartons-target')
    press('next','news-control','papers-target')
    press('next','box-control','cardboard-target')
    press('next','jarLid-control','lids-target','jar-control','drain-target','glass-target')
    press('next','stopper-control','lids-target','issho-control','drain-target','returnable-target')
    press('next','foil-control','burnable-target','cup-control','drain-target','plastic-target')
    press('next','wrapper-control','plastic-target','crumbs-control','burnable-target')
    press('next','seal-control','plastic-target','pot-control','drain-target','plastic-target')
    press('replay')
    expect(page.locator('#can-control')).to_be_visible()


if __name__ == '__main__':
    files = partial(SimpleHTTPRequestHandler, directory='dist')
    with ThreadingHTTPServer(('127.0.0.1', 0), files) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(reduced_motion='reduce', viewport={'width': 360, 'height': 800})
        page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
        page.set_default_timeout(4500)
        page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
        page.click('#practice-modes summary')
        page.locator('#classic').press('Enter')
        play(page)
        browser.close()
        server.shutdown()
