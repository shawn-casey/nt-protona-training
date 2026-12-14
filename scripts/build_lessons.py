"""Resolve the lesson spec into src/data/lessons.ts and draw QA overlays (one sheet per lesson)."""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, '/home/claude/protona/tools'); sys.path.insert(0, os.path.dirname(__file__))
from ui import img, rect_at, words
from fields import outline, interior_colour, unit_left
from addrows import addrow
import lessons_spec as S
from lessons_ja import JA

QA = '/home/claude/protona/qa/lessons'; os.makedirs(QA, exist_ok=True)

_edges = {}
def _rects(frame):
    """Bounding boxes of every closed outline in a frame (fields, buttons, tiles)."""
    if frame not in _edges:
        g = cv2.cvtColor(img(frame), cv2.COLOR_BGR2GRAY)
        e = cv2.Canny(g, 20, 60)
        e = cv2.dilate(e, np.ones((2, 2), np.uint8))
        cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        _edges[frame] = [cv2.boundingRect(c) for c in cs]
    return _edges[frame]

def refine(frame, box):
    """Snap a hand-placed box to the control outline it was meant for, so every box sits the same way."""
    x, y, w, h = box
    best, best_iou = None, 0.0
    for (rx, ry, rw, rh) in _rects(frame):
        if rw < 14 or rh < 14: continue
        ix = max(0, min(x + w, rx + rw) - max(x, rx)); iy = max(0, min(y + h, ry + rh) - max(y, ry))
        inter = ix * iy
        if not inter: continue
        iou = inter / (w * h + rw * rh - inter)
        ratio = (rw * rh) / (w * h)
        if iou > best_iou and 0.55 <= ratio <= 1.7:
            best, best_iou = (rx, ry, rw, rh), iou
    if best and best_iou >= 0.6:
        return [int(v) for v in best], best_iou
    return box, 0.0

CHANGES = []

def resolve(t):
    if t is None: return None
    if t[0] == 'box': return [int(v) for v in t[1:]]
    if t[0] == 'snap':
        return None  # resolved per frame below
    raise ValueError(t)

out = []
for L in S.LESSONS:
    steps = []
    for i, st in enumerate(L['steps']):
        st = dict(st); t = st.get('box')
        if t and t[0] == 'snap':
            r = rect_at(st['frame'], t[1], t[2])
            if r is None: raise SystemExit(f"{L['id']} step {i+1}: no control found at {t[1:]} on frame {st['frame']}")
            st['box'] = [int(v) for v in r]
        elif t: st['box'] = resolve(t)
        if st.get('to'): st['to'] = resolve(st['to'])
        if st.get('focus'): st['focus'] = resolve(st['focus'])
        if st.get('box') and st['frame'] > 0 and st['kind'] in ('type', 'fill'):
            # a number field: measure its outline; the box takes in the floating label above it,
            # and the typing area sits inside the outline, below the label, in the field's own colour
            im = img(st['frame']); o = outline(im, st['box'])
            if not o: raise SystemExit(f"{L['id']} step {i+1}: no field outline found on frame {st['frame']} near {st['box']}")
            x1, y1, x2, y2 = o
            nb = [x1, y1 - 8, x2 - x1 + 1, y2 - y1 + 9]
            # the typing area stops short of a unit inside the field (mm, mm/rev, deg ...)
            right = x2 - 2
            for w in words(st['frame']):
                if w[0].strip().lower() in ('mm', 'mm/rev', 'mm/min', 'deg', 'min-1', 'min') and x1 < w[1] < x2 and y1 < w[2] + w[4] / 2 < y2:
                    right = min(right, w[1] - 6)
            u = unit_left(im, o)
            if u: right = min(right, u - 6)
            st['inner'] = [x1 + 3, y1 + 9, right - x1 - 3, y2 - y1 - 11]
            st['bg'] = interior_colour(im, o)
            d = max(abs(a - b) for a, b in zip(nb, st['box']))
            if d: CHANGES.append((L['id'], i + 1, st['frame'], st['kind'], st['box'], nb, 1.0, d))
            st['box'] = nb
        elif st.get('box') and st['frame'] > 0 and st['kind'] == 'click' and (st['box'][2], st['box'][3]) in ((300, 66), (915, 66), (915, 36)):
            # a dashed add row: LINE | ARC | CORNER, or HOLE ADD. Box the segment exactly.
            r = addrow(img(st['frame']), st['box'])
            if not r: raise SystemExit(f"{L['id']} step {i+1}: no add row found on frame {st['frame']}")
            x1, y1, x2, y2, seps = r
            if st['box'][2] == 915: nb = [x1, y1, min(x2, 1180) - x1, y2 - y1]
            elif st['box'][0] > 600: nb = [seps[-1], y1, x2 - seps[-1], y2 - y1]
            else: nb = [x1, y1, seps[0] - x1, y2 - y1]
            CHANGES.append((L['id'], i + 1, st['frame'], 'addrow', st['box'], nb, 1.0, max(abs(a - b) for a, b in zip(nb, st['box']))))
            st['box'] = nb
        elif st.get('box') and st['frame'] > 0 and not st.get('exact') and st['kind'] == 'click' and st['box'][2] * st['box'][3] < 300 * 160:
            nb, iou = refine(st['frame'], st['box'])
            d = max(abs(a - b) for a, b in zip(nb, st['box']))
            if d: CHANGES.append((L['id'], i + 1, st['frame'], st['kind'], st['box'], nb, round(iou, 2), d))
            st['box'] = nb
        if st['kind'] == 'type' and st.get('value'):
            say = st['say']; v = st['value']
            if 'field' in st: pass
            elif 'diameter' in say: st['field'] = 'xd'
            elif 'base X' in say or (L['id'] in ('side-holes', 'face-holes') and ' X' in say): st['field'] = 'xr'
            elif v.startswith('-') and ('position' in say or ' Z' in say or 'length' in say): st['field'] = 'z'
        st.pop('exact', None)
        steps.append(st)
    L = dict(L); L['steps'] = steps
    # Japanese: every English text needs its Japanese, step for step
    ja = JA.get(L['id'])
    if not ja: raise SystemExit(f"{L['id']}: no Japanese in lessons_ja.py")
    if len(ja['steps']) != len(steps): raise SystemExit(f"{L['id']}: {len(steps)} steps but {len(ja['steps'])} in Japanese")
    if len(ja['recap']) != len(L['recap']): raise SystemExit(f"{L['id']}: recap has {len(L['recap'])} lines, Japanese {len(ja['recap'])}")
    L['ja'] = {k: ja[k] for k in ('title', 'blurb', 'goal', 'recap')}
    for i, (st, sj) in enumerate(zip(steps, ja['steps'])):
        for k in ('say', 'where', 'source', 'good', 'hint'):
            if bool(st.get(k)) != bool(sj.get(k)):
                raise SystemExit(f"{L['id']} step {i+1}: '{k}' is {'missing' if st.get(k) else 'extra'} in Japanese")
        if st['kind'] in ('type', 'fill') and st.get('value') and st['value'] not in sj['say']:
            raise SystemExit(f"{L['id']} step {i+1}: the Japanese instruction must contain the value {st['value']}")
        st['ja'] = {k: sj[k] for k in ('say', 'where', 'source', 'good', 'hint') if sj.get(k)}
    out.append(L)

with open('/home/claude/protona/qa/snap-report.txt', 'w') as f:
    for c in CHANGES: f.write(repr(c) + '\n')
print('snapped', len(CHANGES), 'boxes; moved more than 8 px:', sum(1 for c in CHANGES if c[-1] > 8))

ts = '// Generated by scripts/build_lessons.py from scripts/lessons_spec.py. Edit the spec, not this file.\n'
ts += "import type { Lesson } from './types';\n\n"
ts += 'export const LESSONS: Lesson[] = ' + json.dumps(out, indent=1, ensure_ascii=False) + ';\n'
open(os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'lessons.ts'), 'w').write(ts)

# QA sheets
for L in out:
    tiles = []
    for i, st in enumerate(L['steps']):
        if not st.get('box') or st['frame'] < 1: continue
        im = img(st['frame']).copy(); x, y, w, h = st['box']
        cv2.rectangle(im, (x - 6, y - 6), (x + w + 5, y + h + 5), (128, 207, 63), 2)
        if st.get('to'):
            tx, ty, tw, th = st['to']; cv2.rectangle(im, (tx, ty), (tx + tw, ty + th), (0, 200, 255), 2)
        lab = f"{L['num']}.{i+1} f{st['frame']} {st['kind']}"
        cv2.rectangle(im, (0, 0), (360, 34), (0, 0, 180), -1)
        cv2.putText(im, lab, (6, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        # crop around the box so small targets are visible, keep context
        cx, cy = x + w // 2, y + h // 2; W, H = 760, 560
        x0 = min(max(cx - W // 2, 0), 1280 - W); y0 = min(max(cy - H // 2, 0), 1024 - H)
        crop = im[y0:y0 + H, x0:x0 + W].copy()
        cv2.rectangle(crop, (0, 0), (360, 34), (0, 0, 180), -1); cv2.putText(crop, lab, (6, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        tiles.append(crop)
    if not tiles: continue
    cols = 3
    while len(tiles) % cols: tiles.append(np.zeros_like(tiles[0]))
    sheet = np.vstack([np.hstack(tiles[r:r + cols]) for r in range(0, len(tiles), cols)])
    sc = 1800 / sheet.shape[1]
    cv2.imwrite(f"{QA}/{L['id']}.jpg", cv2.resize(sheet, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 82])
print('lessons:', len(out), 'steps:', sum(len(l['steps']) for l in out))
for L in out:
    print(L['id'], [s.get('box') for s in L['steps']])
