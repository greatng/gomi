from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='dist')) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':360,'height':800},reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
    page.set_default_timeout(4000)
    page.add_init_script("""const timer = window.setInterval;
    window.setInterval = (fn,ms) => ms === 1000 ? (window.advance=fn, -1) : timer(fn,ms)""")
    page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
    page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
    page.click('#arcade')
    for id in ['mode','daily','can-control','drain-target']:
        page.click('#'+id)
    page.evaluate('for(let i=0;i<80;i++) window.advance()')
    expect(page.locator('#summary')).to_contain_text('First score 50')
    page.click('#share')
    expect(page.locator('#share-preview')).to_be_visible()
    page.click('#share-copy')
    expect(page.locator('#share-status')).to_contain_text('Copied!')
    assert '50 points' in page.evaluate('navigator.clipboard.readText()')
    page.click('#share-close')
    page.click('#retry')
    page.click('#can-control')
    page.evaluate('for(let i=0;i<80;i++) window.advance()')
    page.reload()
    expect(page.locator('#summary')).to_contain_text('First score 50')
    page.click('#fresh')
    expect(page.locator('#time')).to_have_text('3:00')
    browser.close()
    server.shutdown()
