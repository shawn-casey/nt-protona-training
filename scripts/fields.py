"""Measure a number field's outline on a frame: the left, right and bottom border lines and the top line
(broken by the floating label). Returns (x1, y1, x2, y2) of the outline, or None."""
import cv2, numpy as np

def _runs(line):
    best = cur = 0
    for v in line:
        cur = cur + 1 if v else 0
        best = max(best, cur)
    return best

def outline(im, box):
    x, y, w, h = box
    X1, Y1 = max(0, x - 14), max(0, y - 14)
    X2, Y2 = min(im.shape[1], x + w + 14), min(im.shape[0], y + h + 14)
    g = im[Y1:Y2, X1:X2].max(axis=2).astype(np.int16)  # brightest channel, so red borders count too
    # a border pixel is clearly brighter than the pixel 3 px away on at least one side
    edge = np.zeros_like(g, bool)
    for dy, dx in ((0, 3), (0, -3), (3, 0), (-3, 0)):
        sh = np.roll(np.roll(g, dy, 0), dx, 1)
        edge |= (g - sh) > 22
    H, W = edge.shape
    cols = [_runs(edge[:, c]) for c in range(W)]
    rows = [_runs(edge[r, :]) for r in range(H)]
    vmin = max(18, int(h * 0.45)); hmin = max(30, int(w * 0.4))
    vc = [c for c in range(W) if cols[c] >= vmin]
    hr = [r for r in range(H) if rows[r] >= hmin]
    if len(vc) < 2 or len(hr) < 2: return None
    # take the lines nearest the expected edges, not neighbouring fields or row separators
    ex1, ex2 = x - X1, x + w - X1
    left = min(vc, key=lambda c: abs(c - ex1))
    right = min(vc, key=lambda c: abs(c - ex2))
    eb = y + h - Y1
    bottom = min(hr, key=lambda r: abs(r - eb))
    tops = [r for r in hr if 34 <= bottom - r <= 54]
    # a long label can hide the whole top line: then the field is the usual 44 px tall
    top = min(tops, key=lambda r: abs(bottom - r - 45)) if tops else bottom - 44
    if right - left < w * 0.6: return None
    return (X1 + left, Y1 + top, X1 + right, Y1 + bottom)

def interior_colour(im, o):
    x1, y1, x2, y2 = o
    patch = im[y1 + 9:y2 - 3, x1 + 4:x2 - 4].reshape(-1, 3)
    if not len(patch): return None
    q = (patch // 8) * 8 + 4
    vals, counts = np.unique(q, axis=0, return_counts=True)
    b, g, r = vals[counts.argmax()]
    return '#%02x%02x%02x' % (int(r), int(g), int(b))

def unit_left(im, o):
    """Left edge of a right-aligned unit (mm, deg ...) inside the field, or None."""
    x1, y1, x2, y2 = o
    w = x2 - x1
    a, b = x1 + int(w * 0.55), x2 - 4
    patch = im[y1 + 12:y2 - 5, a:b].max(axis=2).astype(int)
    if patch.size == 0: return None
    bg = int(np.median(patch))
    cols = (patch > bg + 55).any(axis=0)
    idx = np.where(cols)[0]
    if not len(idx) or idx[-1] < (b - a) - 22: return None
    # walk left from the rightmost bright column while the gap stays small (one word)
    left = idx[-1]
    for c in idx[::-1]:
        if left - c > 7: break
        left = c
    return a + int(left)
