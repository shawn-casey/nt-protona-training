/** A rectangle in the frame's own pixels (every frame is 1280 x 1024). */
export type Box = [x: number, y: number, w: number, h: number];

export type StepKind =
  /** Click inside the box to move on. */
  | 'click'
  /** Drag from the box to the `to` box (or click one, then the other). */
  | 'drag'
  /** Type the value into the field under the box, then Enter. */
  | 'type'
  /** Click the box and the value fills in (numbers that are not worth typing). */
  | 'fill'
  /** Look at the boxed area, then Next. Nothing to click on the screen. */
  | 'look'
  /** A text card with no screenshot box: the drawing explained, a recap. */
  | 'read';

export interface Step {
  /** Japanese text for the step. */
  ja?: Partial<Record<'say' | 'where' | 'source' | 'good' | 'hint', string>>;
  /** State number of the frame shown while the learner acts (1-242). */
  frame: number;
  kind: StepKind;
  /** The target. Required for click, type, fill and look. */
  box?: Box;
  /** Number fields: what the field holds (X as diameter or radius, Z), for the right hint. */
  field?: 'xd' | 'xr' | 'z';
  /** Number fields: the typing area inside the field outline, below its label. */
  inner?: Box;
  /** Number fields: the field's own background colour, so the typing area blends in. */
  bg?: string;
  /** Drop target for drag steps. */
  to?: Box;
  /** Expected value for type steps; the value that appears for fill steps. */
  value?: string;
  /** The one instruction. Starts with a verb, names the button as the screen spells it. */
  say: string;
  /** Where to look when someone is lost, e.g. "bottom of the dialog". */
  where?: string;
  /** Optional line for people who already know conversational programming. */
  good?: string;
  /** Hint shown after a wrong typed value. */
  hint?: string;
  /** Where a filled or typed number comes from. */
  source?: string;
  /** Mark that the explanation has not been confirmed by Nakamura yet. */
  unconfirmed?: boolean;
  /** Which drawing dimension to highlight (ids in SampleDrawing). */
  dims?: string[];
  /** Frame to show after the step is done, if it is not the next step's frame. */
  after?: number;
  /** Area of the frame worth keeping in view, used to steady the close-up. */
  focus?: Box;
}

export interface Lesson {
  id: string;
  /** "1", "4a", "card" ... shown in lists. */
  num: string;
  part: 1 | 2 | 3;
  title: string;
  /** One line under the title on the lesson list. */
  blurb: string;
  /** What the learner will do, for the start card. */
  goal: string;
  /** Frame shown as the part so far on the end card. */
  partFrame: number;
  /** Bullet recap on the end card. */
  recap: string[];
  steps: Step[];
  /** Short card lessons (the drawing card) have no frames. */
  card?: boolean;
  /** Japanese text for the lesson. */
  ja?: { title: string; blurb: string; goal: string; recap: string[] };
}
