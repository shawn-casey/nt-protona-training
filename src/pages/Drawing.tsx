import SampleDrawing from '../components/SampleDrawing';

export default function Drawing() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>Sample drawing</h1>
        <p className="lead">The part the lessons build. It comes from Nakamura-Tome's Protona introduction. All lengths are measured from the right-hand face.</p>
      </div>
      <div className="card drawing-card">
        <SampleDrawing />
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>
        Redrawn for this course. Dimensions in mm. Stock: Ø100 bar. Lesson 9 turns the back side to the demo's values (X90, C2, Z25), which this drawing does not show.
      </p>
    </div>
  );
}
