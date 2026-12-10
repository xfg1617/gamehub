"""Install as an app + Vietnamese Terms/Privacy + new Vietnamese lines (Dec 10 2026).
Install: the browser's install box (a fake beforeinstallprompt) makes "Install app" appear in the side menu; pressing it
calls prompt(). iPhone Safari: the button shows the Add to Home Screen steps. Legal: in Vietnamese the Terms and Privacy
are the Vietnamese text; switching back gives English."""
import sys; sys.path.insert(0, 'test')
from nplib import *
with sync_playwright() as p:
    br = launch(p)
    pg = br.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.add_init_script("window.__installTest = true")
    pg.goto('file://' + FILE); pg.wait_for_timeout(1200)
    check(pg.evaluate("!!document.querySelector('link[rel=manifest]')"), 'the app manifest is linked')
    check(not pg.query_selector('#nav-install'), 'no Install button before the browser offers it')
    pg.evaluate("""() => { window.__asked = 0; const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__asked++; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }""")
    pg.wait_for_timeout(300)
    check(pg.query_selector('#nav-install') is not None, 'Install app shows in the side menu')
    pg.click('#nav-install'); pg.wait_for_timeout(400)
    check(pg.evaluate("window.__asked") == 1 and not pg.query_selector('#nav-install'), 'pressing it opens the browser install box, then the button goes')
    # iPhone Safari
    ctx = br.new_context(**p.devices['iPhone 13']); ip = ctx.new_page(); ip.errs = []; ip.on('pageerror', lambda e: ip.errs.append(str(e)))
    ip.add_init_script("window.__installTest = true"); ip.goto('file://' + FILE); ip.wait_for_timeout(1500)
    check(ip.evaluate("INSTALL.can()") is True, 'iPhone Safari: install is offered')
    ip.evaluate("INSTALL.install()"); ip.wait_for_timeout(300)
    t = ip.evaluate("(document.getElementById('ins-pop') || {}).innerText || ''")
    check('Add to Home Screen' in t, 'iPhone: the Add to Home Screen steps show')
    ip.click('.ins-ok'); check(not ip.query_selector('#ins-pop'), 'Got it closes them')
    # legal in Vietnamese
    pg.evaluate("setLang('vi')"); pg.wait_for_timeout(500)
    pg.evaluate("openLegal('terms')"); pg.wait_for_timeout(400)
    t = pg.evaluate("document.getElementById('legal-modal').innerText")
    check('Ai có thể chơi' in t and 'ĐIỀU KHOẢN SỬ DỤNG' in t and 'Who can play' not in t, 'Terms in Vietnamese')
    pg.click('[data-lg="privacy"]'); pg.wait_for_timeout(300)
    t = pg.evaluate("document.getElementById('legal-modal').innerText")
    check('Chúng tôi thu thập gì' in t and 'What we collect' not in t, 'Privacy in Vietnamese')
    pg.evaluate("setLang('en')"); pg.wait_for_timeout(500)
    t = pg.evaluate("document.getElementById('legal-modal').innerText")
    check('What we collect' in t, 'switching to English while it is open gives English')
    pg.evaluate("document.getElementById('legal-modal').classList.add('hidden'); setLang('vi')"); pg.wait_for_timeout(300)
    pg.evaluate("showToast('Really give up?')"); pg.wait_for_timeout(500)
    check('Thật sự bỏ cuộc?' in pg.evaluate("document.body.innerText"), 'a game message shows in Vietnamese')
    pg.evaluate("setLang('en')")
    check(not pg.errs and not ip.errs, f'no page errors {pg.errs[:2]} {ip.errs[:2]}')
    br.close()
done()
