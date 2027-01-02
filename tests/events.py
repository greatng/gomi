"""Touch checks for all six campaign events with isolated saved progress."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':384,'height':824},is_mobile=True,has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(5000)
    page.add_init_script("""const timer=window.setInterval;
      window.setInterval=(fn,ms)=>ms===1000?(window.advance=fn,-1):timer(fn,ms)
      for(let i=0;i<35;i++)localStorage.setItem('gomi.journey.v1.stars'+i,JSON.stringify({stars:1,time:70,score:100}))""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    panel = page.locator('#event-panel')
    def tap(*ids):
        for selector in ids: page.tap(selector)
    def ticks(n):
        page.evaluate('n=>{for(let i=0;i<n;i++)window.advance()}',n)
    def capture(name):
        if os.getenv('CAPTURE'): page.screenshot(path='../event-'+name+'.png')
    def dismiss():
        for i in range(2):
            page.wait_for_timeout(120)
            if page.is_visible('#lesson'): tap('#lesson button')
    def stage(i):
        if not page.is_visible('#campaign'): tap('#mode')
        tap('#campaign')
        if page.locator('#chapter-cutscene').is_visible(): tap('#chapter-cutscene [data-skip]')
        tap(f'.atlas button:nth-of-type({1+i//5})')
        if page.locator('#chapter-cutscene').is_visible(): tap('#chapter-cutscene [data-skip]')
        tap(f'.stops button:nth-child({1+i%5})','#depart')
        dismiss()
    stage(10)
    expect(panel).to_contain_text('Rain')
    capture('rain')
    tap('#event-panel button')
    expect(panel).to_contain_text('covered')
    page.reload()
    expect(panel).to_contain_text('covered')
    stage(11)
    expect(panel).to_contain_text('truck')
    tap('#carton-control','#drain-target')
    ticks(3)
    tap('[data-tool="scissors"]','#carton-control','[data-tool="press"]','#carton-control','#cartons-target')
    expect(panel).to_contain_text('collected')
    capture('truck')
    stage(12)
    tap('#carton-control','#drain-target')
    ticks(4)
    expect(panel).to_contain_text('outage')
    expect(page.locator('[data-tool="press"]')).to_be_disabled()
    capture('outage')
    for width,height in [(320,568),(384,824),(915,412),(768,1024),(1366,768)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(150)
        capture('outage-'+str(width))
        assert page.evaluate('''() => {
          const tools=document.querySelector('#toolbox').getBoundingClientRect()
          const belt=document.querySelector('#conveyor').getBoundingClientRect()
          return tools.top>=belt.bottom || tools.left>=belt.right
        }'''),width
    page.set_viewport_size(dict(width=384,height=824))
    ticks(6)
    expect(page.locator('[data-tool="press"]')).to_be_enabled()
    stage(16)
    expect(panel).to_contain_text('Water')
    capture('water')
    stage(19)
    expect(panel).to_contain_text('Crow')
    capture('crow')
    tap('.visitor.crow')
    expect(panel).to_be_hidden()
    stage(26)
    expect(panel).to_contain_text('Festival')
    capture('festival')
    browser.close()
