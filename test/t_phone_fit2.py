"""Phones (Dec 9 2026): Poker's betting bar sits above CHAT and never covers your cards (the table scales to fit), and
Daily Word's board + keyboard fit one screen with the keyboard above CHAT. Four phone sizes, no scrolling."""
import sys; sys.path.insert(0, 'test')
from tlib import launch, open_page
from playwright.sync_api import sync_playwright
bad = []
def ck(ok, what): print('OK  ' if ok else 'FAIL', what); bad.append(what) if not ok else None
B = """(s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.top, r.bottom]; }"""
with sync_playwright() as p:
    br = launch(p)
    for w, h in [(390, 844), (375, 667), (360, 740), (430, 932)]:
        pg = open_page(br, w, h, mobile=True)
        pg.evaluate("openGame('poker')"); pg.wait_for_timeout(600); pg.evaluate("document.querySelector('#su-go').click()")
        pg.wait_for_function("document.querySelector('#pk-fold')", timeout=30000); pg.wait_for_timeout(800)
        b = lambda s: pg.evaluate(f"({B})('{s}')")
        over = pg.evaluate("document.documentElement.scrollHeight - innerHeight")
        ctl, tag, chat = b('#pk-ctl'), b('#pk-seat-0 .tg-tag'), b('#chat-fab') or b('#chat-btn')
        ck(over <= 0 and tag[1] <= ctl[0] + 1 and ctl[1] <= chat[0] + 1, f'poker {w}x{h}: no scroll {over}, your tag {tag[1]:.0f} above the bar {ctl[0]:.0f}, bar above CHAT {chat[0]:.0f}')
        ck(not pg.errs, 'no errors ' + str(pg.errs[:2]))
        pg.context.close()
        pg = open_page(br, w, h, mobile=True)
        pg.evaluate("openDailyWord(true)"); pg.wait_for_timeout(1000)
        b = lambda s: pg.evaluate(f"({B})('{s}')")
        over = pg.evaluate("document.documentElement.scrollHeight - innerHeight"); kb, chat = b('#dw-keyboard'), b('#chat-fab') or b('#chat-btn')
        ck(over <= 0 and kb[1] <= chat[0] + 1, f'daily word {w}x{h}: no scroll {over}, keyboard ends {kb[1]:.0f} above CHAT {chat[0]:.0f}')
        pg.context.close()
    br.close()
print('ALL GOOD' if not bad else 'FAILED: ' + str(len(bad)))
