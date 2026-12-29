"""Run against npm run rooms. All native shares stay inside this browser test."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 384,'height': 824}, has_touch=True, is_mobile=True)
    page.set_default_timeout(6000)
    page.add_init_script("""localStorage.setItem('gomi.journey.v1.stars0',JSON.stringify({stars:3,time:45,score:300}))
    for(const id of ['canEpic','bottleLegendary','boxNormal','bentoRare','newsNormal'])
        localStorage.setItem('gomi.collection.v1.'+id,'n:10')
    navigator.canShare = data => data.files[0].type === 'image/png'
    navigator.share = async data => {window.sent = data; throw new DOMException('Cancelled','AbortError')}""")
    page.goto(os.getenv('ROOM_URL','http://127.0.0.1:4173/')+'?room=secret#private')
    def card(name, text):
        expect(page.locator('#share-caption')).to_contain_text(text)
        expect(page.locator('#share-preview')).to_be_visible()
        expect(page.locator('#share-native')).to_be_enabled()
        assert page.eval_on_selector('#share-preview','i=>[i.naturalWidth,i.naturalHeight]') == [1080,1350]
        assert page.eval_on_selector('#share-dialog','d=>d.scrollWidth<=d.clientWidth')
        if os.getenv('CAPTURE'):
            page.screenshot(path='../'+name+'-preview.png')
        with page.expect_download() as download:
            page.tap('#share-save')
        if os.getenv('CAPTURE'):
            download.value.save_as('../'+name+'-card.png')
        page.tap('#share-native')
        assert page.evaluate("sent.files[0].size>1000 && !JSON.stringify(sent).includes('secret')")
        expect(page.locator('#share-status')).to_be_empty()
        page.tap('#share-close')
    page.tap('#campaign')
    page.tap('#share-progress')
    card('journey','3/120 stars')
    page.tap('.return')
    page.click('#practice-modes summary')
    page.tap('#arcade')
    if page.locator('#lesson').is_visible(): page.tap('#lesson button')
    page.tap('#mode')
    page.tap('#guide')
    page.tap('#share-collection')
    card('collection','1 epic')
    browser.close()
