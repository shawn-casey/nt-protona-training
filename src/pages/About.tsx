const SITE = 'https://www.nakamura-tome.com/software/protona/';

export default function About() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>About Protona</h1>
        <p className="lead">
          Protona is Nakamura-Tome's conversational NC programming software for multitasking machines. You enter the values from your drawing, guided step by step, and Protona writes the NC program for both turrets.
        </p>
      </div>
      <div className="facts">
        <div className="card fact">
          <h3>Which machines have it</h3>
          <p>As of July 2026, all current models except the NTJ-100, Super NTJ and NEW TW-30. The AS and SC series use the PC version. Existing machines can be upgraded for a fee.</p>
          <p className="src">
            Source: <a className="text-link" href={SITE} target="_blank" rel="noreferrer">nakamura-tome.com</a>. Check with your Nakamura-Tome representative for your machine.
          </p>
        </div>
        <div className="card fact">
          <h3>What it does for you</h3>
          <p>No G-code to memorise. Approach points and cutting conditions are filled in from the material. Lengths you do not know are worked out. You see the shape and the toolpath straight away, and you can move processes between turrets by drag and drop.</p>
        </div>
        <div className="card fact">
          <h3>Faster to program</h3>
          <p>Nakamura-Tome timed two engineers programming the same part.</p>
          <table>
            <tbody>
              <tr><th>Second-year engineer</th><td>30 min by hand · 14 min older software · 10 min Protona</td></tr>
              <tr><th>Beginner, with support</th><td>Not possible by hand · 28 min · 14 min</td></tr>
            </tbody>
          </table>
          <p className="src">Source: Nakamura-Tome Protona presentation.</p>
        </div>
        <div className="card fact">
          <h3>Faster to machine</h3>
          <p>
            Protona shows each turret's machining time. In lesson 10, moving the finishing pass to the lower turret takes the upper turret's total from 16:29 to 13:46. That is programming for balance, separate from the programming time above.
          </p>
        </div>
      </div>
    </div>
  );
}
