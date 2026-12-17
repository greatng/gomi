"""Run with the built game served by npm run rooms."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, is_mobile=True, reduced_motion='reduce', viewport={'width':412,'height':915})
    page.set_default_timeout(3500)
    page.add_init_script("""const timer=window.setInterval;
    window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    page.tap('#lesson button')
    page.tap('[data-pick="3"]')
    expect(page.locator('#lesson-title')).to_have_text('Milk carton')
    page.evaluate('window.advance()')
    expect(page.locator('#time')).to_have_text('3:00')
    if os.getenv('CAPTURE'):
        page.screenshot(path='../guide.png')
    page.tap('#lesson button')
    page.tap('#carton-control')
    page.tap('#drain-target')
    page.evaluate('for(let i=0;i<5;i++)window.advance()')
    expect(page.locator('#toolbox')).to_be_visible()
    for width,height in [(915,412),(320,568),(768,1024),(1366,768),(412,915)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(200)
        if os.getenv('CAPTURE'):
            page.screenshot(path=f'../tools-{width}.png')
        assert not page.evaluate("""() => {const t=document.querySelector("#toolbox").getBoundingClientRect(), b=document.querySelector(".arcade-panel").getBoundingClientRect();return t.top<b.bottom && t.bottom>b.top && t.left<b.right && t.right>b.left}""")
        for target in ['#carton-control','[data-tool="press"]','[data-tool="scissors"]']:
            page.locator(target).tap(trial=True)
    page.tap('[data-tool="press"]')
    page.tap('#carton-control')
    page.tap('#cartons-target')
    expect(page.locator('#feedback')).to_contain_text('Scissors')
    page.keyboard.press('1')
    page.tap('#carton-control')
    page.reload()
    expect(page.locator('#lesson')).to_be_hidden()
    expect(page.locator('#feedback')).to_contain_text('Press')
    page.tap('#mode')
    page.tap('#guide')
    expect(page.locator("#count")).to_have_text("2 / 36 discovered")
    expect(page.locator("#entries details[open]")).to_contain_text("Scissors")
    expect(page.locator("#entries section")).to_have_count(12)
    before=page.locator("#time").inner_text()
    page.evaluate("window.advance()")
    expect(page.locator("#time")).to_have_text(before)
    if os.getenv("CAPTURE"): page.screenshot(path="../manual.png")
    page.tap("#close-book")
    page.keyboard.press('2')
    page.tap('#carton-control')
    page.tap('#cartons-target')
    expect(page.locator('#shift-progress')).to_have_text('1/18 sorted')
    browser.close()
