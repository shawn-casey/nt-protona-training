import type { Step } from '../data/types';

const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

/** A still of one lesson step, drawn the way the player draws it: dimmed screen, green box, label. */
export default function StillStep({ step, cw = 620, ch = 400, dy = 0, typed }: { step: Step; cw?: number; ch?: number; dy?: number; typed?: string }) {
  const [bx, by, bw, bh] = step.box ?? [0, 0, 0, 0];
  const ox = Math.min(Math.max(bx + bw / 2 - cw / 2, 0), 1280 - cw);
  const oy = Math.min(Math.max(by + bh / 2 - ch / 2 + dy, 0), 1024 - ch);
  const p = 3;
  const label = step.kind === 'type' ? 'Type' : step.kind === 'drag' ? 'Drag' : 'Click';
  return (
    <svg className="still" viewBox={`${ox} ${oy} ${cw} ${ch}`} role="img" aria-label={`Example lesson step: ${step.say}`}>
      <image href={frameSrc(step.frame)} x={0} y={0} width={1280} height={1024} />
      <path fillRule="evenodd" fill="rgba(6,8,10,.5)" d={`M${ox} ${oy}h${cw}v${ch}h${-cw}Z M${bx - p} ${by - p}h${bw + p * 2}v${bh + p * 2}h${-bw - p * 2}Z`} />
      {typed && (
        <>
          <rect x={bx + 3} y={by + 3} width={bw - 6} height={bh - 6} fill="#1d232b" />
          <text x={bx + 12} y={by + bh / 2 + 6} fill="#fff" fontSize={17} fontFamily="IBM Plex Mono, ui-monospace, monospace">
            {typed}
          </text>
        </>
      )}
      <rect x={bx - p - 1.5} y={by - p - 1.5} width={bw + p * 2 + 3} height={bh + p * 2 + 3} fill="none" stroke="#fff" strokeWidth={1.5} />
      <rect x={bx - p + 1.5} y={by - p + 1.5} width={bw + p * 2 - 3} height={bh + p * 2 - 3} fill="none" stroke="#03743a" strokeWidth={3} />
      <g transform={`translate(${bx - p - 1.5} ${by - p - 30})`}>
        <rect width={label.length * 9 + 18} height={25} fill="#03743a" stroke="#fff" strokeWidth={1.5} />
        <text x={9} y={17.5} fill="#fff" fontSize={13.5} fontWeight={700}>
          {label}
        </text>
      </g>
    </svg>
  );
}
