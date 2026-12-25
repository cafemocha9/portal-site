"""カエルと雨のデータを、内容を変えずに小さく詰め直す。

使い方: python3 scripts/pack-kaeru-ame.py <元の作品のフォルダ> public/games/kaeru-ame
  frog.json + sac.json -> model.bin（隣との差分にして並べ替え、gzip）
  grain.png, beads.png -> 劣化なしのWebP（Pillowが必要）
元に戻す処理は app.js の unpack。作品を更新したら、app.js の読み込み部分も合わせること。
"""
import array, base64, gzip, json, os, sys
from PIL import Image

src, dst = sys.argv[1:3]
# 名前ごとの数値の型と、1組の個数
TYPES = {'pos': ('h', 3), 'nor': ('b', 4), 'col': ('B', 4), 'dat': ('B', 4), 'idx': ('I', 1),
         'i': ('I', 1), 'd': ('h', 3), 'n': ('b', 4), 'ao': ('B', 1)}
body = bytearray()


def delta(raw, code, step):
    a = array.array(code)
    a.frombytes(raw)
    w = a.itemsize
    mask, half = (1 << 8 * w) - 1, 1 << (8 * w - 1)
    diff = [(a[i] - (a[i - step] if i >= step else 0)) & mask for i in range(len(a))]
    zig = [((x << 1) & mask) if x < half else (((mask + 1 - x) << 1) - 1) & mask for x in diff]
    r = array.array({1: 'B', 2: 'H', 4: 'I'}[w], zig).tobytes()
    return b''.join(r[c * w + k::step * w] for c in range(step) for k in range(w))


def walk(o, pick=False):
    for k, v in o.items():
        if isinstance(v, dict):
            walk(v, k == 'pick')
        elif isinstance(v, str) and len(v) > 1000:
            code, step = TYPES[k]
            if pick and k == 'idx' and o['w'] == 2:
                code = 'H'
            raw = base64.b64decode(v)
            _, s, data = min((len(gzip.compress(e, 9)), s, e) for s, e in ((0, raw), (step, delta(raw, code, step))))
            o[k] = {'$': [len(body), len(raw), array.array(code).itemsize, s]}
            body.extend(data)


load = lambda n: json.load(open(os.path.join(src, n), encoding='utf-8'))
d = {'frog': load('frog.json'), 'sac': load('sac.json')}
walk(d)
head = json.dumps(d, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(os.path.join(dst, 'model.bin'), 'wb') as f:
    f.write(gzip.compress(len(head).to_bytes(4, 'little') + head + body, 9, mtime=0))

for n in ('grain', 'beads'):
    im = Image.open(os.path.join(src, n + '.png'))
    out = os.path.join(dst, n + '.webp')
    im.save(out, lossless=True, quality=100, method=6, exact=True)
    assert Image.open(out).convert(im.mode).tobytes() == im.tobytes(), n
