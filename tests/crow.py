"""Test Karasu's first encounter and saved lesson against a running Gomi server."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.add_init_script("""const timer = window.setInterval;
      window.setInterval = (fn, ms) => ms === 1000 ? (window.advance = fn, -1) : timer(fn, ms);
      if (!localStorage.getItem('gomi.mode')) {
        localStorage.setItem('gomi.mode', 'campaign');
        localStorage.setItem('gomi.journey.v1.current', '3');
        localStorage.setItem('gomi.journey.v1.run3', JSON.stringify([{type: 'focus', slot: 0}]));
        for (let i = 0; i < 3; i++) {
          localStorage.setItem('gomi.journey.v1.stars' + i, '{"stars":1,"score":100,"time":25}');
        }
      }
    """)
    page.goto(os.getenv('ROOM_URL', 'http://127.0.0.1:4173/'))
    lesson = page.locator('#lesson')
    title = lesson.locator('h2')
    if title.inner_text() != 'Meet Karasu the crow':
        lesson.get_by_role('button').click()
    expect(title).to_have_text('Meet Karasu the crow')
    expect(lesson).to_contain_text('Tap Shoo on the crow')
    page.evaluate('for (let i = 0; i < 10; i++) window.advance()')
    shoo = page.get_by_role('button', name='Shoo Karasu, 6 seconds left')
    expect(shoo).to_have_text('Shoo 6')
    lesson.get_by_role('button').click()
    expect(shoo).to_be_focused()
    page.reload()
    expect(lesson).to_be_hidden()
    expect(shoo).to_be_visible()
    shoo.click()
    expect(page.locator('[data-visitor="1"]')).to_have_count(0)
    browser.close()
