"""Builds the Christmas prototype: the real site (dist/gamehub.html) + the Christmas layer. Run after build.py."""
import os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
page = open(os.path.join(root, 'dist', 'gamehub.html'), encoding='utf-8').read()
layer = open(os.path.join(here, 'xmas-layer.html'), encoding='utf-8').read()
i = page.rfind('</body>')
open(os.path.join(here, 'christmas.html'), 'w', encoding='utf-8').write(page[:i] + layer + page[i:])
print('wrote prototypes/round12/christmas.html')
