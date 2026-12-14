"""Measure the dashed "add" rows (LINE | ARC | CORNER, or HOLE ADD) on a frame."""
import numpy as np, cv2

def _trans(b):
    return int(np.count_nonzero(b[1:] != b[:-1]))

def addrow(im, box):
    return _addrow(im, box, False) or _addrow(im, box, True)

def _addrow(im, box, solid):
    """Return (x1, y1, x2, y2, separators) for the dashed row around box, or None."""
    x, y, w, h = box
    X1, Y1 = max(0, min(x - 40, 240)), max(0, y - 40)
    X2, Y2 = min(im.shape[1], max(x + w + 40, 1220)), min(im.shape[0], y + h + 40)
    g = cv2.cvtColor(im[Y1:Y2, X1:X2], cv2.COLOR_BGR2GRAY)
    b = g > 72
    H, W = b.shape
    # dashed lines, or solid ones (a row being tapped is drawn with a solid border)
    dash_rows = [r for r in range(H) if (0.25 <= b[r].mean() <= 0.85 and _trans(b[r]) >= 30) or (solid and b[r].mean() > 0.85)]
    if len(dash_rows) < 2: return None
    # group neighbouring rows into lines
    lines = []
    for r in dash_rows:
        if lines and r - lines[-1][-1] <= 2: lines[-1].append(r)
        else: lines.append([r])
    centres = [int(np.mean(l)) for l in lines]
    best = None
    for a in centres:
        for c in centres:
            if 28 <= c - a <= 80:
                score = abs(a - (y - Y1)) + abs(c - (y + h - Y1))
                if best is None or score < best[0]: best = (score, a, c)
    if not best:
        # the bottom line is hidden (off the screen, or under the touch marker): rows are 68 px tall
        a = min(centres, key=lambda c: abs(c - (y - Y1)))
        if abs(a - (y - Y1)) > 30: return None
        best = (0, a, min(a + 68, H - 1))
    _, top, bot = best
    band = b[top + 4:max(top + 10, bot - 3)]
    colfrac = band.mean(axis=0)
    coltr = np.array([_trans(band[:, c]) for c in range(W)])
    edge_cols = [c for c in range(W) if colfrac[c] >= 0.25 and coltr[c] >= 3]
    # the row's own dashed sides: the outermost dashed columns that still have dashed rows above them
    row_top = b[max(0, top - 1):top + 2].any(axis=0)
    cols_on_top = np.where(row_top)[0]
    if not len(cols_on_top): return None
    left, right = int(cols_on_top.min()), int(cols_on_top.max())
    mid = (band.shape[0] // 4, band.shape[0] * 3 // 4)
    seps = []
    for c in range(left + 20, right - 20):
        run = band[mid[0]:mid[1], c]
        if run.mean() > 0.9:
            if not seps or c - seps[-1] > 6: seps.append(c)
    return (X1 + left, Y1 + top, X1 + right, Y1 + bot, [X1 + s for s in seps])
