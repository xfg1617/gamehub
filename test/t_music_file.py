"""Recorded music (Nov 29 2026, Inna): "Nonstop Remix" shows in Sound & Music on the website, plays the mp3 from
music/nonstop.mp3, follows the volume, stops when music is switched off and goes back to a made-by-the-browser tune."""
import sys; sys.path.insert(0, 'test')
from nplib import *
with sync_playwright() as p:
    A, = players(p, 1)
    A.evaluate("navigateTo('play', true)"); A.mouse.click(5, 5); A.wait_for_timeout(300)
    A.evaluate("openSoundPanel(document.body)"); A.wait_for_timeout(300)
    check(A.query_selector('#mu-pop [data-pick="nonstop"]') is not None, 'Nonstop Remix is a choice in Sound & Music')
    A.evaluate("MUSIC.set('on', true); MUSIC.set('vol', 0.5)")
    A.evaluate("document.querySelector('#mu-pop [data-pick=\"nonstop\"]').click()"); A.wait_for_timeout(2500)
    st = A.evaluate("({ p: MUSIC.state().playing, src: MUSIC._aud() && MUSIC._aud().src, t: MUSIC._aud() && MUSIC._aud().currentTime, paused: MUSIC._aud() && MUSIC._aud().paused, v: MUSIC._aud() && MUSIC._aud().volume, err: MUSIC._aud() && MUSIC._aud().error && MUSIC._aud().error.code })")
    print(st)
    check(st['p'] == 'nonstop' and st['src'].endswith('/music/nonstop.mp3') and not st['paused'] and A.evaluate("new Promise(r => { const a = MUSIC._aud(), t = a.currentTime; setTimeout(() => r(a.currentTime > t + 0.5), 1500); })"), 'the recording is playing (time moves on)')
    check(abs(st['v'] - 0.45) < 0.01, 'volume follows the slider')
    A.evaluate("MUSIC.set('pick', 'harbor')"); A.wait_for_timeout(600)
    check(A.evaluate("MUSIC._aud().paused && MUSIC.state().playing === 'harbor'"), 'picking another tune stops the recording')
    A.evaluate("MUSIC.set('pick', 'nonstop')"); A.wait_for_timeout(800)
    A.evaluate("MUSIC.set('on', false)"); A.wait_for_timeout(600)
    check(A.evaluate("MUSIC._aud().paused && !MUSIC.state().playing"), 'music off stops it')
    check(not A.errs, f'no page errors {A.errs[:2]}')
done()
