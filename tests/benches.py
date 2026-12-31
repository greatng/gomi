"""Check bench status, wash state, and restarting a campaign in touch Chromium."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':412,'height':915},has_touch=True,is_mobile=True,reduced_motion='reduce')
    page.set_default_timeout(4500)
    page.add_init_script("""const timer=window.setInterval;
        window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    def tap(*selectors):
        for selector in selectors: page.tap(selector)
    def capture(name):
        if os.getenv('CAPTURE'): page.screenshot(path='../bench-'+name+'.png')
    def tick(n): page.evaluate('(n)=>{while(n--)window.advance()}',n)
    wash=page.locator('#wash-status')
    restart=page.locator('#restart-run')
    tap('#campaign','#depart','#chapter-cutscene [data-skip]','#lesson button')
    expect(wash).to_contain_text('Dirty')
    expect(restart).to_be_disabled()
    tap('#can-control','#metal-target')
    expect(page.locator('#possible-stars')).to_contain_text('2 max')
    capture('dirty')
    tap('#drain-target')
    expect(wash).to_contain_text('Rinsing')
    capture('washing')
    tap('[data-pick="1"]')
    tick(3)
    expect(page.locator('[data-bench="0"]')).to_contain_text('Clean')
    expect(wash).to_contain_text('Dirty')
    tap('[data-bench="0"]')
    expect(wash).to_contain_text('Clean')
    capture('clean')
    for width,height in [(320,568),(384,824),(915,412),(768,1024),(1366,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(200)
        capture(str(width))
        restart.tap(trial=True)
    tap('#restart-run')
    expect(page.locator('#possible-stars')).to_contain_text('3 max')
    expect(page.locator('#score')).to_have_text('0')
    expect(page.locator('#time')).to_have_text('0:26')
    expect(page.locator('[data-bench="1"]')).to_contain_text('Empty')
    expect(wash).to_contain_text('Dirty')
    tap('#can-control')
    tick(12)
    expect(page.locator('#possible-stars')).to_contain_text('2 max')
    tap('#restart-run')
    page.reload()
    expect(page.locator('#possible-stars')).to_contain_text('3 max')
    browser.close()
