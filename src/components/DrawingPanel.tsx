import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import type { CSSProperties } from 'react';
import type React from 'react';
import SampleDrawing from './SampleDrawing';

const VW = 900;
const VH = 540;

/** The sample drawing in a small sheet. When a step names dimensions, it zooms in on them. */
export type Corner = 'tr' | 'br' | 'tl' | 'bl';
// the grip sits on the corner away from the one the sheet is pinned to
const GRIP: Record<Corner, Corner> = { tr: 'bl', br: 'tl', tl: 'br', bl: 'tr' };
const MIN_W = 300;

interface Props {
  dims?: string[];
  style: CSSProperties & { width: number };
  corner: Corner;
  maxWidth: number;
  compact?: boolean;
  onResizeStart: () => void;
  onResize: (width: number) => void;
  onHide: () => void;
}

export default function DrawingPanel({ dims, style, corner, maxWidth, compact, onResizeStart, onResize, onHide }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [whole, setWhole] = useState(false);
  const [open, setOpen] = useState(false);
  const small = compact && !open;
  const canZoom = !!dims && dims.length > 0;
  const grip = GRIP[corner];
  // moving away from the pinned corner makes the sheet bigger
  const sx = corner[1] === 'r' ? -1 : 1;
  const sy = corner[0] === 't' ? 1 : -1;
  const clamp = (w: number) => Math.round(Math.min(maxWidth, Math.max(MIN_W, w)));

  const startResize = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX, y0 = e.clientY, w0 = style.width;
    onResizeStart();
    const cur = grip === 'br' || grip === 'tl' ? 'rs-nwse' : 'rs-nesw';
    document.body.classList.add('is-resizing', cur);
    const move = (ev: PointerEvent) => {
      const byX = sx * (ev.clientX - x0);
      const byY = sy * (ev.clientY - y0) * (VW / VH);
      onResize(clamp(w0 + (Math.abs(byX) > Math.abs(byY) ? byX : byY)));
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      document.body.classList.remove('is-resizing', cur);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const keyResize = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 40 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -40 : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    onResizeStart();
    onResize(clamp(style.width + step));
  };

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
    <section className={`drawing-float${small ? ' is-small' : ''} grip-${grip}`} style={style} aria-label={t('Sample drawing', 'サンプル図面')}>
      <header>
        <span>{small ? t('Sample drawing: no dimension on this step', 'サンプル図面：このステップで使う寸法はありません') : t('Sample drawing', 'サンプル図面')}</span>
        <span className="df-actions">
          {compact && (
            <button type="button" onClick={() => setOpen((o) => !o)}>
              {open ? t('Make small', '小さくする') : t('Open', '開く')}
            </button>
          )}
          {canZoom && (
            <button type="button" onClick={() => setWhole((w) => !w)}>
              {whole ? t('Zoom to this step', 'このステップを拡大') : t('Whole drawing', '図面全体')}
            </button>
          )}
          <button type="button" onClick={onHide}>
            {t('Hide', '閉じる')}
          </button>
        </span>
      </header>
      <div ref={ref} hidden={small}>
        <SampleDrawing highlight={dims} />
      </div>
      {!small && (
        <button
          type="button"
          className={`df-grip at-${grip}`}
          onPointerDown={startResize}
          onKeyDown={keyResize}
          onClick={(e) => e.stopPropagation()}
          aria-label={t('Resize the drawing: drag, or use the arrow keys', '図面の大きさを変える：ドラッグ、または矢印キー')}
          title={t('Drag to resize', 'ドラッグで大きさを変える')}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M13 2 2 13M13 7 7 13M13 12 12 13" />
          </svg>
        </button>
      )}
    </section>
  );
}
