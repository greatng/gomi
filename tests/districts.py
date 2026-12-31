"""Run against npm run rooms with the built game."""
from playwright.sync_api import sync_playwright,expect
from shutil import which
from os import environ

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':360,'height':800},has_touch=True,is_mobile=True,reduced_motion='reduce')
    page.set_default_timeout(4500)
    page.add_init_script("""const timer=window.setInterval;
    window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
    page.goto(environ.get('ROOM_URL','http://127.0.0.1:4173/'))
    errors=[]
    page.on('pageerror', lambda e:errors.append(str(e)))
    def taps(*selectors):
        for selector in selectors:
            page.tap('#' + selector)
    def rinse():
        page.evaluate('for(let i=0;i<5;i++)window.advance()')
    taps('practice-modes summary','lab','can-control','drain-target')
    rinse()
    taps('metal-target')
    page.tap('[data-pick="1"]')
    taps('cap-control','label-control','bottle-control','drain-target','drain-target')
    rinse()
    taps('pet-target','cap-control','plastic-target','label-control','plastic-target')
    page.tap('[data-pick="2"]')
    taps('lid-control','plastic-target','rice-control','burnable-target','tray-control','drain-target')
    rinse()
    taps('plastic-target')
    expect(page.locator('#shift-progress')).to_have_text('3/18 sorted')
    taps('mode','practice-modes summary')
    expect(page.get_by_role('button', name='Midori Park')).to_have_count(0)
    expect(page.get_by_role('button', name='Lunch rush')).to_have_count(0)
    page.evaluate("localStorage.setItem('gomi.mode', 'arcade'); localStorage.setItem('gomi.stars.arcade', '3')")
    page.reload()
    expect(page.locator('#menu')).to_be_visible()
    expect(page.locator('#resume')).to_be_hidden()
    taps('menu-options summary')
    expect(page.locator('#theme')).to_be_enabled()
    taps('practice-modes summary','lab')
    expect(page.locator('#shift-progress')).to_have_text('3/18 sorted')
    assert not errors,errors
    browser.close()
