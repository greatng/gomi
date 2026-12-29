import os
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
    page.add_init_script("""const RealDate = Date;
    window.dailyNow = '2026-09-14T23:59:59Z';
    window.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [window.dailyNow])); }
        static now() { return new RealDate(window.dailyNow).getTime(); }
    };
    for (const tier of ['Normal','Rare','Legendary','Epic'])
      localStorage.setItem('gomi.collection.v1.can'+tier, 'n:'+tier.length);
    const timer = window.setInterval;
    window.setInterval = (fn,ms) => ms === 1000 ? (window.advance=fn, -1) : timer(fn,ms)""")
    page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
    page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
    expect(page.locator('#campaign')).to_be_visible()
    expect(page.locator('#infinite')).to_be_visible()
    expect(page.locator('#daily')).to_be_visible()
    expect(page.locator('#arcade')).to_be_hidden()
    page.click('#practice-modes summary')
    page.click('#arcade')
    for id in ['mode','daily','can-control','drain-target']:
        page.click('#'+id)
    page.evaluate('for(let i=0;i<80;i++) window.advance()')
    expect(page.locator('#summary')).to_contain_text('First score 50')
    posted = []
    def board(route):
        if route.request.method == 'POST':
            payload = route.request.post_data_json
            assert payload['name'] == 'Trash Panda'
            assert payload['date'] == '2026-09-14'
            assert payload['commands']
            posted.append({'display_name': payload['name'], 'score': 50, 'sorted': 0})
            route.fulfill(json={'alreadyPosted': False})
        else:
            route.fulfill(json={'date': '2026-09-14', 'entries': posted})
    page.route('**/api/leaderboard/daily', board)
    page.click('#report-menu')
    page.click('#menu [data-leaderboard]')
    expect(page.locator('#leaderboard [role="status"]')).to_have_text('No scores yet today.')
    page.fill('#post-score input', 'Trash Panda')
    page.click('#post-score button')
    expect(page.locator('#leaderboard li')).to_contain_text('Trash Panda')
    expect(page.locator('#leaderboard li')).to_contain_text('50 pts')
    page.get_by_role('button', name='Close leaderboard').click()
    page.click('#resume')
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
    page.evaluate("window.dailyNow='2026-09-15T00:00:00Z'; window.advance()")
    expect(page.locator('#report')).to_be_hidden()
    expect(page.locator('#scene')).to_have_attribute('data-rarity','Rare')
    assert page.locator('#scene').evaluate('canvas => getComputedStyle(canvas).filter') != 'none'
    expect(page.locator('#time')).to_have_text('3:00')
    expect(page.locator('#score')).to_have_text('0')
    page.click('#mode')
    expect(page.locator('#day')).to_contain_text('2026-09-15')
    page.click('#daily')
    page.click('#can-control')
    page.evaluate('for(let i=0;i<80;i++) window.advance()')
    expect(page.locator('#summary')).to_contain_text('2026-09-15')
    expect(page.locator('#summary')).to_contain_text('First score 0')
    assert page.evaluate("JSON.parse(localStorage.getItem('gomi.daily.2026-09-14')).first") == 50
    assert page.evaluate("JSON.parse(localStorage.getItem('gomi.daily.2026-09-15')).state.seed") == 20260915
    page.click('#report-menu')
    page.click('#practice-modes summary')
    page.click('#arcade')
    expect(page.locator('#time')).to_have_text('3:00')
    page.click('#mode')
    page.evaluate("window.dailyNow='2026-09-16T00:00:00Z'; document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.locator('#day')).to_contain_text('2026-09-16')
    page.click('#guide')
    expect(page.locator('#entries .edition-art[data-rarity="Epic"]')).to_be_visible()
    for tier in ['Rare','Legendary','Epic']:
        assert page.locator(f'#entries .edition-art[data-rarity="{tier}"] svg').evaluate(
            'icon => getComputedStyle(icon).filter'
        ) != 'none'
    if os.getenv('CAPTURE'):
        page.screenshot(path='../gomi-rarity.png')
    browser.close()
    server.shutdown()
