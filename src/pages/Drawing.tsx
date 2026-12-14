import SampleDrawing from '../components/SampleDrawing';

export default function Drawing() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>Sample drawing</h1>
        <p className="lead">The part every lesson builds. It comes from Nakamura-Tome's Protona introduction. All lengths are measured from the right-hand face.</p>
      </div>
      <div className="card drawing-card">
        <SampleDrawing />
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>
        Redrawn for this course. Dimensions in mm. Stock: Ø100 × 102 bar (dash-dot line). The 25 at the back is measured from the back face, where lesson 9 turns it.
      </p>
    </div>
  );
}
