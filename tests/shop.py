"""Touch purchase and separation of campaign and Arcade equipment."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':384,'height':824},is_mobile=True,has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(5000)
    page.add_init_script("""const key='gomi.journey.v1.economy'
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({coins:225,owned:[]}))
      const timer=window.setInterval
      window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    def tap(*ids):
        for selector in ids: page.tap(selector)
    def capture(name):
        if os.getenv('CAPTURE'): page.screenshot(path='../'+name+'.png')
    tap('#campaign','#open-shop')
    capture('upgrade-shop')
    for item in ['bench','belt','faucet','decor','press','scissors']:
        tap('[data-upgrade="'+item+'"]')
    expect(page.locator('#shop-coins')).to_have_text('0 coins')
    tap('#shop header button','#depart','#chapter-cutscene [data-skip]','#lesson button')
    expect(page.locator('.belt-pocket')).to_have_count(8)
    expect(page.locator('.bench-button')).to_have_count(3)
    expect(page.locator('.lanterns')).to_be_visible()
    tap('#can-control','#drain-target')
    page.reload()
    expect(page.locator('#sink-clock')).to_have_text('2s')
    capture('upgraded')
    for i in range(2):
        if i: tap('[data-pick="1"]','#can-control','#drain-target')
        page.evaluate('window.advance();window.advance()')
        tap('#metal-target')
    expect(page.locator('#coin-reward')).to_have_text('+5 coins earned')
    tap('#report-menu','#practice-modes summary','#lab')
    expect(page.locator('.belt-pocket')).to_have_count(6)
    expect(page.locator('.bench-button')).to_have_count(2)
    expect(page.locator('.lanterns')).to_be_hidden()
    browser.close()
