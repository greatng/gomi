"""Check chapter playback and stage entry with an accelerated browser clock."""
import os
from shutil import which

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True,
                            is_mobile=True, reduced_motion='reduce')
    page.clock.install()
    page.goto(os.getenv('ROOM_URL', 'http://127.0.0.1:4173/'))
    page.tap('#campaign')
    scene = page.locator('#chapter-cutscene')
    caption = scene.locator('.chapter-scene-caption')
    page.tap('#depart')
    expect(scene).to_be_visible()
    expect(caption).to_contain_text('rival parade')
    scene.locator('[data-pause]').tap()
    page.clock.run_for(7200)
    expect(caption).to_contain_text('rival parade')
    scene.locator('[data-pause]').tap()
    page.clock.run_for(7200)
    expect(caption).to_contain_text('resigned')
    page.clock.run_for(7000)
    expect(caption).to_contain_text('permit')
    page.clock.run_for(5700)
    expect(scene).to_be_visible()
    page.clock.run_for(1800)
    expect(scene).to_be_hidden()
    expect(page.locator('#lesson')).to_be_visible()
    page.tap('#lesson button')
    expect(page.locator('#time')).to_have_text('0:26')

    page.evaluate("""() => {
      for (let i = 0; i < 35; i++)
        localStorage.setItem('gomi.journey.v1.stars' + i, JSON.stringify({stars: 1,time: 50,score: 100}))
    }""")
    page.reload()
    page.tap('#mode')
    page.tap('#campaign')
    chapters = ['Sakura Village', 'Konbini Street', 'School District', 'Supermarket',
                'Tokyo Station', 'Summer Festival', 'Industrial District', 'District 13']
    for index, name in enumerate(chapters, 1):
        page.tap(f'.atlas button:nth-of-type({index})')
        page.tap('#watch-chapter')
        expect(scene.get_by_role('heading')).to_have_text(name)
        expect(scene.locator('.chapter-prop')).to_be_visible()
        scene.locator('[data-skip]').tap()
        expect(page.locator('#journey')).to_be_visible()
    browser.close()
