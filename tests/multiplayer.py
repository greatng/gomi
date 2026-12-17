"""With npm run rooms running, test two separate browser sessions."""
from playwright.sync_api import sync_playwright, expect
from shutil import which
from os import environ

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    a,b = [browser.new_page(viewport={'width':360,'height':800},has_touch=True,is_mobile=True,reduced_motion='reduce') for _ in range(2)]
    errors=[]
    for i,page in enumerate([a,b]):
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(5000)
        page.goto(environ.get('ROOM_URL','http://127.0.0.1:4173/'))
        page.tap('#mode')
        page.tap('#friends')
        page.fill('#worker',['Mika','Ren'][i])
    a.select_option('#kind','coop')
    a.tap('#host')
    expect(a.locator('#ready')).to_be_visible()
    b.fill('#code',a.inner_text('#room-title').split()[-1])
    b.tap('#join')
    a.tap('#ready')
    b.tap('#ready')
    for page in [a,b]:
        expect(page.locator('#lobby')).to_be_hidden()
    b.tap('[data-pick="1"]')
    b.tap('#cap-control')
    b.tap('#plastic-target')
    expect(a.locator('#score')).to_have_text('100')
    a.tap('#can-control')
    a.tap('#drain-target')
    expect(b.locator('#score')).to_have_text('150',timeout=7000)
    a.tap('#metal-target')
    expect(b.locator('#shift-progress')).to_have_text('1/18 sorted')
    b.reload()
    expect(b.locator('#level')).to_have_text('Bench B')
    expect(b.locator('#cap-control')).to_be_hidden()
    assert not errors,errors
    browser.close()
