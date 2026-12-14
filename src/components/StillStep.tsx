import { useEffect, useState } from 'react';
import type { Step } from '../data/types';

const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

/** A still of one lesson step, drawn the way the player draws it: dimmed screen, green box, label. */
export default function StillStep({ step, cw = 620, ch = 400, dy = 0, typed }: { step: Step; cw?: number; ch?: number; dy?: number; typed?: string }) {
  const [bx, by, bw, bh] = step.box ?? [0, 0, 0, 0];
  const ox = Math.min(Math.max(bx + bw / 2 - cw / 2, 0), 1280 - cw);
  const oy = Math.min(Math.max(by + bh / 2 - ch / 2 + dy, 0), 1024 - ch);
  const p = 6;
  const label = step.kind === 'type' ? 'Type' : step.kind === 'drag' ? 'Drag' : 'Click';
  // load the screen first, then show it and its box together
  const src = frameSrc(step.frame);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const im = new Image();
    im.src = src;
    im.decode()
      .catch(() => undefined)
      .then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [src]);
  return (
    <svg className="still" viewBox={`${ox} ${oy} ${cw} ${ch}`} role="img" aria-label={`Example lesson step: ${step.say}`}>
      {ready && (
        <g className="still-in">
      <image href={src} x={0} y={0} width={1280} height={1024} />
      <path fillRule="evenodd" fill="rgba(6,8,10,.5)" d={`M${ox} ${oy}h${cw}v${ch}h${-cw}Z M${bx - p} ${by - p}h${bw + p * 2}v${bh + p * 2}h${-bw - p * 2}Z`} />
      {typed && (
        <>
          <rect x={bx + 3} y={by + 15} width={bw - 6} height={bh - 18} fill="#1d232b" />
          <text x={bx + 12} y={by + 15 + (bh - 18) / 2 + 6} fill="#fff" fontSize={17} fontFamily="IBM Plex Mono, ui-monospace, monospace">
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
  );
}
