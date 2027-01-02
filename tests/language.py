"""Check Thai localization and language switching on the standalone mobile build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='dist')) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(locale='th-TH', viewport={'width': 360, 'height': 800},
                            has_touch=True, is_mobile=True, reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""const setTimer = window.setInterval;
    window.setInterval = (fn, ms) => ms === 1000 ? (window.advance = fn, -1) : setTimer(fn, ms)""")
    page.route('**/api/leaderboard/daily', lambda route: route.fulfill(json={'entries': []}))
    page.goto(f'http://127.0.0.1:{server.server_port}/Gomi.html')
    expect(page.locator('html')).to_have_attribute('lang', 'th')
    expect(page.locator('#infinite')).to_contain_text('เที่ยงเดือด')
    page.locator('#menu [data-leaderboard]').tap()
    expect(page.locator('#leaderboard [role=status]')).to_have_text('วันนี้ยังไม่มีใครส่งคะแนน')
    page.locator('#leaderboard form button').first.tap()

    page.tap('#campaign')
    expect(page.locator('#journey')).to_be_visible()
    expect(page.locator('#journey .town')).to_have_text('หมู่บ้านซากุระ')
    scene = page.locator('#chapter-cutscene')
    expect(scene.locator('.chapter-name')).to_have_text('ฮานะ')
    assert scene.locator('.chapter-scene-art').evaluate("art => getComputedStyle(art).backgroundImage.startsWith('url(\"data:image/webp;base64,')")
    expect(scene.locator('.chapter-scene-caption')).to_contain_text('มีรูให้สอดแขนตั้งสามรู')
    scene.locator('[data-skip]').tap()
    expect(page.locator('#journey .story-text')).to_contain_text('ทยอยเข้าทีละใบ')
    page.tap('#share-progress')
    expect(page.locator('#share-caption')).to_contain_text('ตะลุยด่านกับโกมิ')
    expect(page.locator('#share-preview')).to_be_visible()
    assert page.locator('#share-preview').evaluate('img => img.decode().then(() => img.naturalWidth > 0)')
    page.tap('#share-close')
    page.tap('#journey .return')

    page.tap('#practice-modes summary')
    page.tap('#cabinet')
    expect(page.locator('#cabinet-title')).to_have_text('ลองสกิลของสะสม')
    expect(page.locator('#cabinet-scenario option').first).to_have_text('กะปกติ')
    page.locator('#cabinet-brief form[method=dialog] button').tap()
    page.tap('#infinite')
    expect(page.locator('#lesson-title')).to_have_text('กระป๋องน้ำอัดลม')
    page.get_by_role('button', name='เข้าใจแล้ว').tap()
    expect(page.locator('#metal-target')).to_contain_text('空き缶')
    expect(page.locator('#metal-target')).to_contain_text('กระป๋องเปล่า')
    expect(page.locator('#score')).to_have_text('0')
    page.tap('#can-control')
    expect(page.locator('#feedback')).to_contain_text('ล้างกระป๋องที่อ่าง')
    page.tap('#drain-target')
    page.evaluate('window.advance()')
    expect(page.locator('#sink-clock')).to_have_text('2 วิ')
    page.tap('#mode')
    page.tap('#menu-options summary')
    page.select_option('#language', 'en')
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    expect(page.locator('#level')).to_contain_text('Lunchpocalypse')
    expect(page.locator('#sink-clock')).to_have_text('2s')
    page.evaluate('window.advance(); window.advance()')
    page.tap('#metal-target')
    expect(page.locator('#shift-progress')).to_have_text('1 sorted')
    page.reload()
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    assert not errors, errors
    browser.close()
