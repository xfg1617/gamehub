"""List CC0 sounds on freesound.org for a few search words: id | user | seconds | title | preview url."""
import re, subprocess, sys, urllib.parse
def search(q, n=12):
    url = 'https://freesound.org/search/?q=' + urllib.parse.quote_plus(q) + '&f=license:%22Creative+Commons+0%22&s=Rating+highest+first'
    h = subprocess.run(['curl', '-s', '-m', '40', url], capture_output=True, text=True).stdout
    out = []
    for blk in h.split('data-sound-id="')[1:]:
        sid = blk.split('"')[0]
        mp3 = re.search(r'data-mp3="([^"]+)"', blk); dur = re.search(r'data-duration="([^"]+)"', blk)
        t = re.search(r'href="/people/([^/]+)/sounds/%s/" title="([^"]*)"' % sid, blk)
        if mp3 and t: out.append((sid, t.group(1), float(dur.group(1)) if dur else 0, t.group(2), mp3.group(1).replace('-lq.', '-hq.')))
        if len(out) >= n: break
    return out
if __name__ == '__main__':
    for q in sys.argv[1:]:
        print('##', q)
        for r in search(q): print(' | '.join(map(str, r)))
