import { t } from '../i18n';

/**
 * The deck's sample part, redrawn: front view (left) and end view (right).
 * Every dimension has an id so a lesson step can highlight the one it is about.
 * Ids: d45 d60 d90 d100 (stock) stock z0 z30 z38 z50 z100 c2 r3a r3b a60 a80 side face bc2 bz25
 * The back end is drawn as lesson 9 turns it: Ø90 for the last 25 mm with a C2 chamfer.
 */
const S = 3.2; // px per mm
const X0 = 420; // right-hand face (Z0)
const CY = 210; // centreline
const zx = (z: number) => X0 - z * S; // z measured from the face, toward the chuck
const ry = (d: number) => (d / 2) * S;

// Profile geometry from the drawing (mm). Taper starts follow from the end point and angle.
const T1 = 30 - 7.5 / Math.tan((60 * Math.PI) / 180); // Ø45 -> Ø60 taper starts here
const T2 = 50 - 15 / Math.tan((80 * Math.PI) / 180); // Ø60 -> Ø90 taper starts here

function half(sign: 1 | -1) {
  const y = (d: number) => CY - sign * ry(d);
  return [
    `M ${zx(0)} ${CY - sign * ry(45 - 4)}`,
    `L ${zx(2)} ${y(45)}`,
    `L ${zx(T1)} ${y(45)}`,
    `L ${zx(30)} ${y(60)}`,
    `L ${zx(T2)} ${y(60)}`,
    `L ${zx(50)} ${y(90)}`,
    `L ${zx(98)} ${y(90)}`,
    `L ${zx(100)} ${y(86)}`,
  ].join(' ');
}

interface Props {
  highlight?: string[];
  /** Show the Z / X direction marks used by the "read the drawing" card. */
  axes?: boolean;
  className?: string;
}

export default function SampleDrawing({ highlight = [], axes = false, className }: Props) {
  const on = (id: string) => highlight.includes(id);
  const cls = (id: string) => `dim${on(id) ? ' dim-on' : ''}`;
  const bottom = CY + ry(100);

  // Vertical diameter dimensions to the right of the part
  const dia = (id: string, d: number, x: number, z: number, label?: string) => (
    <g className={cls(id)} key={id}>
      <line x1={zx(z)} y1={CY - ry(d)} x2={x + 6} y2={CY - ry(d)} className="ext" />
      <line x1={zx(z)} y1={CY + ry(d)} x2={x + 6} y2={CY + ry(d)} className="ext" />
      <line x1={x} y1={CY - ry(d)} x2={x} y2={CY + ry(d)} markerStart="url(#arr)" markerEnd="url(#arr)" />
      <text x={x - 6} y={CY} transform={`rotate(-90 ${x - 6} ${CY})`} textAnchor="middle">
        {label ?? `Ø${d}`}
      </text>
    </g>
  );
  // Horizontal length dimensions below the part, all from the right-hand face
  const len = (id: string, z: number, row: number) => {
    const y = bottom + 26 + row * 24;
    return (
      <g className={cls(id)} key={id}>
        <line x1={zx(z)} y1={bottom + 6} x2={zx(z)} y2={y + 6} className="ext" />
        <line x1={zx(0)} y1={y} x2={zx(z)} y2={y} markerStart="url(#arr)" markerEnd="url(#arr)" />
        <text x={(zx(0) + zx(z)) / 2} y={y - 5} textAnchor="middle">
          {z}
        </text>
      </g>
    );
  };

  const ex = 730; // end view centre
  return (
    <svg viewBox="0 0 900 540" className={`sample-drawing${highlight.length ? ' has-on' : ''} ${className ?? ''}`} role="img" aria-label={t('Sample part drawing', 'サンプル製品の図面')}>
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="context-stroke" />
        </marker>
      </defs>

      {/* centre lines */}
      <line x1={zx(100) - 14} y1={CY} x2={zx(0) + 120} y2={CY} className="cl" />
      <line x1={ex - ry(100) - 14} y1={CY} x2={ex + ry(100) + 14} y2={CY} className="cl" />
      <line x1={ex} y1={CY - ry(100) - 14} x2={ex} y2={CY + ry(100) + 14} className="cl" />

      {/* front view outline */}
      <path d={half(1)} className="part" />
      <path d={half(-1)} className="part" />
      <line x1={zx(0)} y1={CY - ry(41)} x2={zx(0)} y2={CY + ry(41)} className={`part face${on('z0') ? ' face-on' : ''}`} />
      {[T1, 30, T2, 50, 98].map((z) => {
        const d = z <= T1 ? 45 : z <= 30 ? 60 : z <= T2 ? 60 : 90;
        return <line key={z} x1={zx(z)} y1={CY - ry(d)} x2={zx(z)} y2={CY + ry(d)} className="thin" />;
      })}
      <line x1={zx(2)} y1={CY - ry(45)} x2={zx(2)} y2={CY + ry(45)} className="thin" />
      {/* left end of the part, and the extension line at Z0 that every length starts from */}
      <line x1={zx(100)} y1={CY - ry(86)} x2={zx(100)} y2={CY + ry(86)} className="part" />
      {/* the stock bar, Ø100 × 102, as a thin phantom line */}
      <g className={`stock${on('stock') || on('d100') ? ' stock-on' : ''}`}>
        <rect x={zx(101)} y={CY - ry(100)} width={102 * S} height={100 * S} />
      </g>
      <line x1={zx(0)} y1={CY + ry(45) + 4} x2={zx(0)} y2={bottom + 26 + 4 * 24 + 6} className="dim ext-z0" />

      {/* side holes (4 x Ø10, 15 deep) at Z38 */}
      <g className={cls('side')}>
        <rect x={zx(38) - ry(10)} y={CY - ry(60)} width={10 * S} height={15 * S} className="hidden" />
        <rect x={zx(38) - ry(10)} y={CY + ry(60) - 15 * S} width={10 * S} height={15 * S} className="hidden" />
        <circle cx={zx(38)} cy={CY} r={ry(10)} className="part" />
      </g>
      {/* face holes (8 x Ø4, 20 deep), seen from the side */}
      <g className={cls('face')}>
        {[-10, 0, 10].map((o) => (
          <rect key={o} x={zx(20)} y={CY + o * S - ry(4)} width={20 * S} height={4 * S} className="hidden" />
        ))}
      </g>

      {/* diameters */}
      {dia('d45', 45, X0 + 34, 0)}
      {dia('d60', 60, X0 + 58, 30)}
      {dia('d90', 90, X0 + 82, 50)}
      {dia('d100', 100, X0 + 106, -1, t('Ø100 stock', 'Ø100 素材'))}

      {/* lengths from the face */}
      {len('z30', 30, 0)}
      {len('z38', 38, 1)}
      {len('z50', 50, 2)}
      {len('z100', 100, 3)}

      {/* chamfer, corners, angles */}
      <g className={cls('c2')}>
        <line x1={zx(1)} y1={CY - ry(43)} x2={zx(-8)} y2={CY - ry(43) - 34} />
        <text x={zx(-9)} y={CY - ry(43) - 38}>C2</text>
      </g>
      <g className={cls('r3a')}>
        <line x1={zx(T1)} y1={CY - ry(45)} x2={zx(T1) + 12} y2={CY - ry(45) - 52} />
        <text x={zx(T1) + 6} y={CY - ry(45) - 56}>R3</text>
      </g>
      <g className={cls('a60')}>
        <path d={`M ${zx(30) + 2} ${CY - ry(60) - 2} A 30 30 0 0 1 ${zx(30) + 26} ${CY - ry(60) + 10}`} fill="none" />
        <text x={zx(30) - 30} y={CY - ry(60) - 14}>60°</text>
      </g>
      <g className={cls('r3b')}>
        <line x1={zx(T2)} y1={CY - ry(60)} x2={zx(T2) + 10} y2={CY - ry(90) - 20} />
        <text x={zx(T2) + 4} y={CY - ry(90) - 24}>R3</text>
      </g>
      <g className={cls('a80')}>
        <path d={`M ${zx(50)} ${CY - ry(90) - 2} A 26 26 0 0 0 ${zx(50) - 24} ${CY - ry(90) + 8}`} fill="none" />
        <text x={zx(50) - 52} y={CY - ry(90) - 10}>80°</text>
      </g>

      {/* back end, turned in lesson 9: Ø90 for 25 mm from the back face, C2 */}
      <g className={cls('bz25')}>
        <line x1={zx(75)} y1={CY + ry(90) + 4} x2={zx(75)} y2={bottom + 26 + 4 * 24 + 6} className="ext" />
        <line x1={zx(100)} y1={bottom + 6} x2={zx(100)} y2={bottom + 26 + 4 * 24 + 6} className="ext" />
        <line x1={zx(100)} y1={bottom + 26 + 4 * 24} x2={zx(75)} y2={bottom + 26 + 4 * 24} markerStart="url(#arr)" markerEnd="url(#arr)" />
        <text x={(zx(100) + zx(75)) / 2} y={bottom + 26 + 4 * 24 - 5} textAnchor="middle">25</text>
      </g>
      <g className={cls('bc2')}>
        <line x1={zx(99)} y1={CY + ry(88)} x2={zx(99) + 26} y2={CY + ry(100) + 30} />
        <text x={zx(99) + 28} y={CY + ry(100) + 44}>C2</text>
      </g>

      {/* hole notes */}
      <g className={cls('side')}>
        <line x1={zx(38) + 12} y1={CY + 10} x2={zx(38) + 70} y2={bottom - 8} />
        <text x={zx(38) + 74} y={bottom - 4}>{t('4 × Ø10, 15 deep', '4×Ø10 深さ15')}</text>
      </g>

      {/* end view */}
      <g>
        {[90, 60, 45].map((d) => (
          <circle key={d} cx={ex} cy={CY} r={ry(d)} className={d === 90 || d === 45 ? 'part' : 'thin'} />
        ))}
      </g>
      <g className={cls('face')}>
        {[
          [-10, -10], [0, -10], [10, -10], [-10, 0], [10, 0], [-10, 10], [0, 10], [10, 10],
        ].map(([x, y]) => (
          <circle key={`${x},${y}`} cx={ex + x * S} cy={CY - y * S} r={ry(4)} className="part" />
        ))}
        <line x1={ex + 10 * S + 6} y1={CY - 10 * S - 4} x2={ex + 74} y2={CY - ry(100) - 6} />
        <text x={ex + 40} y={CY - ry(100) - 12}>{t('8 × Ø4, 20 deep', '8×Ø4 深さ20')}</text>
        <line x1={ex - 10 * S} y1={CY + ry(100) + 22} x2={ex} y2={CY + ry(100) + 22} markerStart="url(#arr)" markerEnd="url(#arr)" />
        <line x1={ex} y1={CY + ry(100) + 22} x2={ex + 10 * S} y2={CY + ry(100) + 22} markerStart="url(#arr)" markerEnd="url(#arr)" />
        <text x={ex - 5 * S} y={CY + ry(100) + 17} textAnchor="middle">10</text>
        <text x={ex + 5 * S} y={CY + ry(100) + 17} textAnchor="middle">10</text>
      </g>

      {/* direction marks for the drawing card */}
      {axes && (
        <g className="axes">
          <line x1={X0} y1={CY + ry(100) + 150} x2={X0 - 120} y2={CY + ry(100) + 150} markerEnd="url(#arr)" />
          <text x={X0 - 124} y={CY + ry(100) + 154} textAnchor="end">{t('−Z, toward the chuck', '−Z（チャック側）')}</text>
          <circle cx={X0} cy={CY + ry(100) + 150} r={4} />
          <text x={X0 + 10} y={CY + ry(100) + 154}>Z0</text>
        </g>
      )}
      <text x={zx(100)} y={28} className="view-label">{t('FRONT', '正面図')}</text>
      <text x={ex - ry(100)} y={28} className="view-label">{t('END (from the right)', '側面図（右から見る）')}</text>
    </svg>
  );
}
