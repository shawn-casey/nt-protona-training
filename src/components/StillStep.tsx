import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { stx } from '../lib/text';
import type { Step } from '../data/types';

const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

/** A still of one lesson step, drawn the way the player draws it: dimmed screen, green box, label. */
export default function StillStep({ step, cw = 620, ch = 400, dy = 0, typed }: { step: Step; cw?: number; ch?: number; dy?: number; typed?: string }) {
  const [bx, by, bw, bh] = step.box ?? [0, 0, 0, 0];
  const ox = Math.min(Math.max(bx + bw / 2 - cw / 2, 0), 1280 - cw);
  const oy = Math.min(Math.max(by + bh / 2 - ch / 2 + dy, 0), 1024 - ch);
  const p = step.kind === 'type' || step.kind === 'fill' ? 3 : 4;
  const label = step.kind === 'type' ? t('Type', '入力') : step.kind === 'drag' ? t('Drag', 'ドラッグ') : t('Click', 'クリック');
  // load the screen first, then show it and its box together
  const src = frameSrc(step.frame);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const im = new Image();
    im.src = src;
    im.decode()
      .catch(() => undefined)
      .then(() => live && setImg(im));
    return () => {
      live = false;
    };
  }, [src]);
  // the screen is drawn in the same update that shows the box, so both appear together
  useLayoutEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !img) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth * dpr, h = cv.clientHeight * dpr;
    cv.width = Math.round(w); cv.height = Math.round(h);
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, ox, oy, cw, ch, 0, 0, cv.width, cv.height);
  });
  const ready = !!img;
  const [ix, iy, iw, ih] = step.inner ?? [bx + 3, by + 15, bw - 6, bh - 18];
  return (
    <div className={`still${ready ? ' still-in' : ''}`} style={{ aspectRatio: `${cw} / ${ch}` }}>
    <canvas ref={canvasRef} className="still-canvas" aria-hidden="true" />
    <svg className="still-svg" viewBox={`${ox} ${oy} ${cw} ${ch}`} role="img" aria-label={t(`Example lesson step: ${step.say}`, `レッスンのステップ例：${stx(step, 'say')}`)}>
      {ready && (
        <g>
      <path fillRule="evenodd" fill="rgba(6,8,10,.5)" d={`M${ox} ${oy}h${cw}v${ch}h${-cw}Z M${bx - p} ${by - p}h${bw + p * 2}v${bh + p * 2}h${-bw - p * 2}Z`} />
      {typed && (
        <>
          <rect x={ix} y={iy} width={iw} height={ih} fill={step.bg ?? '#1d232b'} />
          <text x={ix + 10} y={iy + ih - 9} fill="#e8e8e8" fontSize={16.5} fontFamily="Roboto, Arial, sans-serif">
            {typed}
          </text>
        </>
      )}
      <rect x={bx - p - 3} y={by - p - 3} width={bw + p * 2 + 6} height={bh + p * 2 + 6} fill="none" stroke="rgba(63,207,128,.22)" strokeWidth={4} />
      <rect x={bx - p} y={by - p} width={bw + p * 2} height={bh + p * 2} fill="none" stroke="#3fcf80" strokeWidth={2} />
      <g transform={`translate(${bx - p - 1} ${by - p - 22})`}>
        <rect width={label.length * 8.5 + 16} height={22} fill="#3fcf80" />
        <text x={8} y={15.5} fill="#06301a" fontSize={12.5} fontWeight={700}>
          {label}
        </text>
      </g>
        </g>
      )}
    </svg>
    </div>
  );
}
