"""Test the campaign map, saves, and progression against npm run rooms."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
    page.set_default_timeout(4000)
    page.on('pageerror',lambda e: print('Error',e))
    page.add_init_script("""const timer=window.setInterval;window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    def tap(*ids):
        for target in ids: page.tap(target)
    tap('#campaign','#chapter-cutscene [data-skip]')
    if os.getenv('CAPTURE'):
        page.screenshot(path='../campaign.png')
    tap('.atlas button:last-child')
    expect(page.locator('#depart')).to_be_disabled()
    tap('.atlas button:first-of-type','#depart','#lesson button','#can-control','#drain-target')
    page.reload()
    expect(page.locator('#sink-clock')).to_have_text('3s')
    page.evaluate('for(let i=0;i<3;i++)window.advance()')
    tap('#metal-target','[data-pick="1"]','#can-control','#drain-target')
    page.evaluate('for(let i=0;i<3;i++)window.advance()')
    tap('#metal-target')
    expect(page.locator('#stars')).to_have_text('★★★')
    expect(page.locator('#report .robot')).to_be_visible()
    tap('#share')
    expect(page.locator('#share-caption')).to_contain_text('3/3 stars')
    expect(page.locator('#share-preview')).to_be_visible()
    if os.getenv('CAPTURE'):
        with page.expect_download() as download:
            tap('#share-save')
        download.value.save_as('../result-card.png')
    tap('#share-close','#fresh')
    expect(page.locator('.mission')).to_have_text('Morning paper')
    if os.getenv('CAPTURE'):
        page.set_viewport_size(dict(width=1366,height=768))
        page.screenshot(path='../journey.png')
    tap('#depart','#lesson button','#news-control','#papers-target')
    expect(page.locator('#shift-progress')).to_have_text('1/4 sorted')
    tap('#mode','#practice-modes summary','#lab')
    expect(page.locator('#shift-progress')).to_have_text('0/18 sorted')
    tap('#lesson button','#mode','#campaign','#depart')
    expect(page.locator('#shift-progress')).to_have_text('1/4 sorted')
    # Preview late chapters using an isolated test save.
    page.evaluate("""() => {
      for(let i=0;i<35;i++)localStorage.setItem('gomi.journey.v1.stars'+i,JSON.stringify({stars:1,time:70,score:200}))
    }""")
    page.set_viewport_size(dict(width=390,height=844))
    page.reload()
    for chapter,part in [(6,'spoon'),(7,'battery'),(8,'can')]:
        tap('#mode','#campaign')
        if page.locator('#chapter-cutscene').is_visible():
            tap('#chapter-cutscene [data-skip]')
        tap(f'.atlas button:nth-of-type({chapter})')
        if page.locator('#chapter-cutscene').is_visible():
            tap('#chapter-cutscene [data-skip]')
        tap('.stops button:first-child','#depart')
        if page.locator('#lesson').is_visible():
            tap('#lesson button')
        if os.getenv('CAPTURE'): page.screenshot(path=f'../chapter-{chapter}.png')
        if chapter==6:
            tap('#spoon-control','#burnable-target','#ice-control','#drain-target')
            page.evaluate('for(let i=0;i<3;i++)window.advance()')
            tap('#plastic-target')
        elif chapter==7:
            tap('#battery-control','#cells-target','#device-control','#electronics-target')
        else:
            expect(page.locator('#metal-target')).to_contain_text('RADIOACTIVE')
            break
        expect(page.locator('#shift-progress')).to_contain_text('1/')
    browser.close()
