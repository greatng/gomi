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
    expect(page.locator('#journey .story-art [data-character=hana]')).to_be_visible()
    expect(scene).to_be_visible()
    expect(scene.locator('[data-skip]')).to_have_text('Skip intro')
    backdrop = scene.locator('.chapter-scene-art')
    expect(backdrop).to_have_css('background-size', '200% 400%')
    assert backdrop.evaluate("""async (art) => {
      const background = getComputedStyle(art).backgroundImage;
      const response = await fetch(background.slice(5, -2));
      const image = await createImageBitmap(await response.blob());
      return image.width === 1254 && image.height === 1254;
    }""")
    expect(scene.locator('.chapter-companion [data-character=hana]')).to_be_visible()
    expect(scene.locator('.chapter-name')).to_have_text('Hana')
    expect(scene.locator('.chapter-gomi [data-character=cat]')).to_be_visible()
    expect(caption.locator('b')).to_have_text('Hana:')
    expect(caption).to_contain_text('Three holes for arms')
    expect(scene.locator('.chapter-gomi')).to_have_css('animation-name', 'none')
    expect(scene.locator('.chapter-gomi')).to_have_attribute('data-cue', 'walk')
    page.evaluate("window.hanaSprite = document.querySelector('[data-actor=hana]')")
    scene.locator('[data-pause]').tap()
    page.clock.run_for(7200)
    expect(caption).to_contain_text('Three holes for arms')
    scene.locator('[data-pause]').tap()
    page.clock.run_for(7200)
    expect(caption).to_contain_text('Which hole did you leave empty?')
    expect(scene.locator('.chapter-gomi')).to_have_attribute('data-cue', 'look')
    assert page.evaluate("window.hanaSprite === document.querySelector('[data-actor=hana]')")
    page.clock.run_for(7000)
    expect(caption).to_contain_text('Different hole.')
    page.clock.run_for(5700)
    expect(scene).to_be_visible()
    page.clock.run_for(1800)
    expect(caption).to_contain_text('clear the shrine steps')
    page.clock.run_for(7000)
    expect(scene).to_be_hidden()
    expect(page.locator('#journey')).to_be_visible()
    expect(page.locator('#lesson')).to_be_hidden()
    expect(page.locator('#journey .story-text')).to_contain_text('They’re queuing behind it')
    page.tap('.atlas button:first-of-type')
    expect(scene).to_be_hidden()
    page.tap('#depart')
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
    expect(scene.get_by_role('heading')).to_have_text('District 13')
    scene.locator('[data-skip]').tap()
    chapters = ['Sakura Village', 'Konbini Street', 'School District', 'Supermarket',
                'Tokyo Station', 'Summer Festival', 'Industrial District', 'District 13']
    hosts = ['hana', 'ken', 'aoi', 'miki', 'ren', 'yui', 'tetsu', 'sora']
    backgrounds = set()
    for index, name in enumerate(chapters, 1):
        page.tap(f'.atlas button:nth-of-type({index})')
        page.tap('#watch-chapter')
        expect(scene.get_by_role('heading')).to_have_text(name)
        expect(scene.locator('.chapter-prop').first).to_be_visible()
        expect(scene.locator(f'.chapter-companion[data-actor={hosts[index - 1]}]')).to_be_visible()
        expect(scene.locator('.chapter-gomi .chapter-feet')).to_be_visible()
        backgrounds.add(backdrop.evaluate('art => getComputedStyle(art).backgroundPosition'))
        scene.locator('[data-skip]').tap()
        expect(page.locator('#journey')).to_be_visible()
    assert len(backgrounds) == 8

    page.set_viewport_size({'width': 844, 'height': 390})
    page.tap('#watch-chapter')
    expect(scene.locator('[data-skip]')).to_be_in_viewport()
    assert scene.evaluate('dialog => dialog.scrollHeight <= dialog.clientHeight')
    browser.close()
