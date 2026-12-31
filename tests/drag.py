"""Exercise real touch drags against npm run rooms."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, is_mobile=True, reduced_motion='reduce', viewport={'width':412,'height':915})
    page.set_default_timeout(3500)
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/'))
    page.click('#practice-modes summary')
    page.tap('#classic')
    page.tap('#lesson button')
    cdp = page.context.new_cdp_session(page)
    def touch(kind, xy=None):
        points=[] if xy is None else [dict(x=xy[0],y=xy[1])]
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
    def point(selector, dx=0, dy=0):
        b=page.locator(selector).bounding_box()
        return b['x']+b['width']/2+dx,b['y']+b['height']/2+dy
    def above(selector):
        return point(selector)[0],page.locator(selector).bounding_box()['y']-35
    touch('Start', point('[data-part-hit=can]',-38,-100))
    touch('Move', above('#metal-target'))
    expect(page.locator('#metal-target.drop-hover')).to_be_visible()
    touch('Move', above('#drain-target'))
    expect(page.locator('#drain-target.drop-hover')).to_be_visible()
    if os.getenv('CAPTURE'):
        page.screenshot(path='../drag.png')
    touch('End')
    expect(page.locator('#score')).to_have_text('50')
    touch('Start',point('#can-control'))
    touch('Move',above('#metal-target'))
    touch('Cancel')
    expect(page.locator('.drop-hover,.drag-ghost')).to_have_count(0)
    touch('Start',point('#can-control'))
    touch('Move',above('#metal-target'))
    touch('End')
    page.tap('#next')
    page.tap('#lesson button')
    controls = page.locator('.piece:visible')
    widths = [control.bounding_box() for control in controls.all()]
    assert len(widths) == 3
    assert all(box['width'] >= 48 and box['height'] >= 48 for box in widths)
    assert all(before['x'] + before['width'] < after['x'] for before, after in zip(widths, widths[1:]))
    assert len({box['y'] for box in widths}) == 1
    assert widths[0]['y'] > point('[data-part-hit=bottle]')[1]
    page.tap('#label-control')
    label_x = point('#label-control')[0]
    expect(page.locator('[data-part-hit=label]')).to_have_attribute('data-selected', 'true')
    touch('Start',point('#cap-control'))
    touch('Move',above('#plastic-target'))
    touch('End')
    expect(page.locator('#cap-control')).to_be_hidden()
    expect(page.locator('#label-control')).to_be_visible()
    assert point('#label-control')[0] == label_x
    browser.close()
