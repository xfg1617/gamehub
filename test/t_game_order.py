"""Games grid in a personal order (Dec 2026): Random Game first; two new players get different orders; a player's favourite
games and the games like them move up; brand-new games show high for people who haven't tried them; the order doesn't
change between visits in the same week."""
import sys; sys.path.insert(0, 'test')
from tlib import *
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
GRID = "[...document.querySelectorAll('.hp-grid .gtile .gname')].map(e => e.textContent)"
with sync_playwright() as p:
    br = launch(p)
    a = open_page(br, 1440, 900); b = open_page(br, 1440, 900)
    ga, gb = a.evaluate(GRID), b.evaluate(GRID)
    print('   A:', ga[:8]); print('   B:', gb[:8])
    check(ga[0] == 'Random Game' and gb[0] == 'Random Game', 'Random Game stays first')
    check(ga != gb and sorted(ga) == sorted(gb), 'two new players see the same games in different orders')
    a.reload(); a.wait_for_timeout(800)
    check(a.evaluate(GRID) == ga, 'the order stays the same on the next visit')
    # a chess + checkers fan
    a.evaluate("""() => { const now = Date.now(); for (let i = 0; i < 12; i++) { profile.history.unshift({ game: i % 3 ? 'chess' : 'checkers', result: 'win', at: now - i * 3600e3 });
      profile.stats.chess = profile.stats.chess || { played: 0, wins: 0, losses: 0, draws: 0 }; profile.stats.chess.played += 1; } renderShelves(); }""")
    g2 = a.evaluate(GRID); print('   chess fan:', g2[:8])
    check(g2.index('Chess') <= 2, 'the favourite game moves to the top')
    board = ['Caro', 'Wall Maze', 'Landlord', 'Four-in-a-Row', 'Tic-Tac-Toe', 'Island Settlers', 'Whodunit', 'Dominoes']
    avg_b = sum(g2.index(x) for x in board) / len(board); avg_b0 = sum(ga.index(x) for x in board) / len(board)
    check(avg_b < avg_b0, f'other board games move up for a board-game player ({avg_b0:.1f} -> {avg_b:.1f})')
    sc = dict(b.evaluate("window.__gameOrder()"))
    check(sc['erasiege'] > sorted(sc.values())[len(sc) // 2], f"a new game is high for someone who hasn't tried it ({sc['erasiege']})")
    a.evaluate("() => { const b = document.querySelector('#shelves [data-cat=CARD]'); b.click(); }")
    gc = a.evaluate(GRID); print('   card tab:', gc)
    check(len(gc) == 8, 'category tabs still show their games')
    a.set_viewport_size({'width': 390, 'height': 844}); a.wait_for_timeout(200)
    check(not a.errs and not b.errs, 'no page errors')
    br.close()
print('ALL PASS' if not fails else f'{len(fails)} FAILED'); sys.exit(1 if fails else 0)
