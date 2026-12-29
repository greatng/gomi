"""Check tap access and card clearance at representative phone viewport sizes."""
from playwright.sync_api import sync_playwright
from shutil import which
import os

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=2)
    page.set_default_timeout(4000)
    page.add_locator_handler(page.locator('#lesson[open]'), lambda: page.click('#lesson button'))
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    page.click('#practice-modes summary')
    page.click('#arcade')
    def check_clearance():
        if page.locator('#lesson').is_visible(): page.tap('#lesson button')
        for w,h in [(915,412),(320,568),(384,824),(412,915)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(200)
            issues=page.evaluate("""() => {
              const visible=s=>Array.from(document.querySelectorAll(s)).filter(x=>x.offsetWidth)
              const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
              const header=visible('.calendar,.brand,.switches').map(b=>b.getBoundingClientRect())
              return visible('.piece,.bin').filter(b=>{
                const r=b.getBoundingClientRect()
                return header.some(a=>overlaps(a,r))||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
              }).map(b=>b.id)
            }""")
            if issues: print(w,h,issues,flush=True)
            assert not issues

    page.tap('#can-control')
    page.tap('#drain-target')
    page.tap('[data-pick="1"]')
    page.locator('#cap-control').wait_for()
    check_clearance()
    if os.getenv('CAPTURE'):
        page.screenshot(path='../recycling/arcade.png')
    page.tap('#cap-control')
    page.tap('#mode')
    page.click('#practice-modes summary')
    page.tap('#classic')
    for i,part in enumerate(['can','cap','lid','carton','news','box','jarLid','stopper','foil','wrapper','seal']):
        page.evaluate("""level=>localStorage.setItem('gomi.shift.v1',JSON.stringify({
          level,score:0,combo:0,best:0,startScore:0,startCombo:0,selected:null,
          loose:[],sorted:[],washed:0,complete:false
        }))""",i)
        page.reload()
        button=page.locator('#'+part+'-control')
        button.wait_for()
        check_clearance()
        if os.getenv('CAPTURE'):
            page.screenshot(path='../recycling/'+part+'.png')
        button.tap()
    browser.close()
