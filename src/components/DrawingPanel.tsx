import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import SampleDrawing from './SampleDrawing';

const VW = 900;
const VH = 540;

/** The sample drawing in a small sheet. When a step names dimensions, it zooms in on them. */
export default function DrawingPanel({ dims, style, compact, onHide }: { dims?: string[]; style: CSSProperties; compact?: boolean; onHide: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [whole, setWhole] = useState(false);
  const [open, setOpen] = useState(false);
  const small = compact && !open;
  const canZoom = !!dims && dims.length > 0;

  useLayoutEffect(() => {
    const svg = ref.current?.querySelector('svg');
    if (!svg) return;
    let vb = `0 0 ${VW} ${VH}`;
    const on = Array.from(svg.querySelectorAll<SVGGraphicsElement>('.dim-on'));
    if (canZoom && !whole && on.length) {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const el of on) {
        const b = el.getBBox();
        x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
        x2 = Math.max(x2, b.x + b.width); y2 = Math.max(y2, b.y + b.height);
      }
      // pad, keep the sheet's 5:3 shape, never zoom in more than 2x
      let w = Math.max(x2 - x1 + 120, VW / 2);
      let h = Math.max(y2 - y1 + 90, VH / 2);
      if (w / h > VW / VH) h = w * (VH / VW);
      else w = h * (VW / VH);
      w = Math.min(w, VW); h = Math.min(h, VH);
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      const x = Math.min(Math.max(cx - w / 2, 0), VW - w);
      const y = Math.min(Math.max(cy - h / 2, 0), VH - h);
      vb = `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
    }
    svg.setAttribute('viewBox', vb);
  });

  return (
    <section className={`drawing-float${small ? ' is-small' : ''}`} style={style} aria-label="Sample drawing">
      <header>
        <span>{small ? 'Sample drawing: no dimension on this step' : 'Sample drawing'}</span>
        <span className="df-actions">
          {compact && (
            <button type="button" onClick={() => setOpen((o) => !o)}>
              {open ? 'Make small' : 'Open'}
            </button>
          )}
          {canZoom && (
            <button type="button" onClick={() => setWhole((w) => !w)}>
              {whole ? 'Zoom to this step' : 'Whole drawing'}
            </button>
          )}
          <button type="button" onClick={onHide}>
            Hide
          </button>
        </span>
      </header>
      <div ref={ref} hidden={small}>
        <SampleDrawing highlight={dims} />
      </div>
    </section>
  );
}
