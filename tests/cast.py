"""Touch test for the campaign visitors. Run against npm run rooms."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True, is_mobile=True, reduced_motion='reduce')
    page.set_default_timeout(4000)
    page.add_init_script("""const timer=window.setInterval;
        window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    def capture(name):
        if os.getenv('CAPTURE'):
            page.screenshot(path='../'+name+'.png')
    def tap(*selectors):
        for selector in selectors:
            page.tap(selector)
    tap('#menu-options summary','#meet')
    expect(page.locator('.roster svg')).to_have_count(6)
    expect(page.locator('.roster .hana')).to_contain_text('Hana')
    capture('neighbors')
    tap('#neighbors button')
    page.evaluate("""() => {
        for (let i=0;i<7;i++) localStorage.setItem('gomi.journey.v1.stars'+i,JSON.stringify({stars:1,time:50,score:100}))
    }""")
    page.reload()
    tap('#campaign','.atlas button:first-of-type','.stops button:nth-child(4)')
    expect(page.locator('.speech .crow')).to_be_visible()
    tap('#depart')
    expect(page.locator('#lesson .cat')).to_be_visible()
    tap('#lesson button')
    expect(page.locator('#lesson .crow')).to_be_visible()
    capture('crow-lesson')
    tap('#lesson button','#wrapper-control')
    page.evaluate('window.advance()')
    capture('karasu')
    page.reload()
    expect(page.locator('.visitor')).to_have_text('Shoo 5')
    tap('#mode','#menu-options summary','#meet')
    page.evaluate('for(let i=0;i<10;i++)window.advance()')
    tap('#neighbors button','#resume')
    expect(page.locator('.visitor')).to_have_text('Shoo 5')
    tap('.visitor')
    expect(page.locator('[data-pick="1"]')).to_be_visible()
    tap('#mode','#campaign','.atlas button:nth-of-type(2)','.stops button:nth-child(2)','#depart','#lesson button')
    expect(page.locator('.visitor.tanuki')).to_be_visible()
    capture('tanuki')
    tap('.visitor')
    expect(page.locator('[data-pick="1"]')).to_be_visible()
    page.reload()
    expect(page.locator('[data-pick="1"]')).to_be_visible()
    browser.close()
