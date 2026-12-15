import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import type { Box, Lesson, Step } from '../data/types';
import SampleDrawing from '../components/SampleDrawing';
import DrawingPanel, { type Corner } from '../components/DrawingPanel';
import { drawingOpen, getProgress, markDone, saveStep, setDrawingOpen, setTipSeen, tipSeen } from '../lib/progress';
import { sameValue, wrongReason } from '../lib/check';
import { t } from '../i18n';
import LangSwitch from '../components/LangSwitch';
import { lessonLabel, lrecap, lt, stx } from '../lib/text';

const FW = 1280;
const FH = 1024;
const MARGIN = 48;
const LABEL_GAP = 15; // number boxes include the field's floating label: the typing area starts below it // keep this much of the frame around the target
const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

type Phase = 'step' | 'end';

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Highlight the value inside the instruction, e.g. "Type the start diameter: 45." */
/** Keep coordinates such as Z-30, -10 or (0, -10) on one line: browsers may break after a hyphen. */
function nobr(text?: string) {
  if (!text) return text;
  const parts = text.split(/((?:[XYZC] ?)?-\d+(?:\.\d+)?|\(-?\d+, -?\d+\))/);
  return parts.map((p, k) => (k % 2 ? <span key={k} className="nb">{p}</span> : p));
}

function Say({ step }: { step: Step }) {
  const v = step.value;
  const say = stx(step, 'say') ?? step.say;
  if (!v || step.kind === 'click' || step.kind === 'look') return <p className="say">{nobr(say)}</p>;
  const i = say.lastIndexOf(v);
  if (i < 0) return <p className="say">{nobr(say)}</p>;
  const rest = say.slice(i + v.length);
  return (
    <p className="say">
      {nobr(say.slice(0, i))}
      <span className="val nb">{v}</span>
      {rest === '.' || rest === '。' ? '' : rest}
    </p>
  );
}

export default function LessonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const idx = LESSONS.findIndex((l) => l.id === id);
  const lesson: Lesson | undefined = LESSONS[idx];
  const next = idx >= 0 ? LESSONS[idx + 1] : undefined;

  const [phase, setPhase] = useState<Phase>('step');
  const [i, setI] = useState(0);
  const [resumedAt, setResumedAt] = useState(0);
  const [, setMisses] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const whole = true; // the whole Protona screen is always shown: no close-ups
  // The drawing opens by itself on steps that use a dimension. Opened by hand, it stays open until
  // closed; closed by hand on a measurement step, it stays closed for that step only.
  const [pinned, setPinned] = useState(drawingOpen);
  const [closedAt, setClosedAt] = useState<string | null>(null);
  // a size the learner dragged to: kept until the drawing is closed by hand
  const [drawW, setDrawW] = useState<number | null>(null);
  // while the learner resizes, the sheet keeps its corner until the step changes
  const [lockCorner, setLockCorner] = useState<{ at: string; corner: Corner } | null>(null);
  const [tip, setTip] = useState(() => !tipSeen());
  const [typed, setTyped] = useState('');
  const [armed, setArmed] = useState(false);
  const [filled, setFilled] = useState(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const eatClick = useRef(false); // the click that ends a drag must not also press the next step
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const origin = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);



  // open straight on a step: where the learner left off, or step 1
  useEffect(() => {
    if (!lesson) return;
    const saved = getProgress(lesson.id);
    const at = saved && !saved.done && saved.step > 0 && saved.step < lesson.steps.length ? saved.step : 0;
    setPhase('step');
    setI(at);
    setResumedAt(at);
    setMisses(0);
    setHint(null);
    setTyped('');
    setArmed(false);
    setFilled(false);
    origin.current = null;
    saveStep(lesson.id, at);
    document.title = `${lessonLabel(lesson)}: ${lt(lesson, 'title')} | ${t('Protona Training', 'Protonaトレーニング')}`;
  }, [lesson]);

  const step: Step | undefined = lesson?.steps[i];
  const here = `${lesson?.id}:${phase}:${i}`;
  const autoDrawing = phase === 'step' && !!step?.dims?.length && !lesson?.card;
  const drawing = pinned || (autoDrawing && closedAt !== here);
  const setDrawing = (on: boolean) => {
    if (on) {
      setPinned(true);
      setDrawingOpen(true);
      setClosedAt(null);
    } else {
      setPinned(false);
      setDrawingOpen(false);
      setClosedAt(here);
      setDrawW(null);
    }
  };

  // The screen and its box appear together, going forward or back. Each screen is loaded and
  // decoded first, then drawn onto a canvas in the same update that shows its box, so the browser
  // paints both at once. Until a screen is ready the previous one stays up without a box. The
  // screens around the current step are decoded ahead, so usually there is no wait at all.
  const wantFrame = lesson ? (phase === 'step' && step ? step.frame : lesson.partFrame) : 0;
  const [shownFrame, setShownFrame] = useState(0);
  const cache = useRef(new Map<number, HTMLImageElement>());
  const load = useCallback((n: number) => {
    const have = cache.current.get(n);
    if (have) return Promise.resolve(have);
    const im = new Image();
    im.src = frameSrc(n);
    return im
      .decode()
      .catch(() => undefined)
      .then(() => {
        cache.current.set(n, im);
        return im;
      });
  }, []);
  useLayoutEffect(() => {
    if (wantFrame <= 0 || cache.current.has(wantFrame)) {
      setShownFrame(wantFrame);
      return;
    }
    let live = true;
    load(wantFrame).then(() => live && setShownFrame(wantFrame));
    return () => {
      live = false;
    };
  }, [wantFrame, load]);
  const ready = shownFrame === wantFrame;
  // while the next screen loads, the previous step stays exactly as it was (dim and box included),
  // so the screen never shows undimmed between steps
  const lastShown = useRef<{ step: Step; i: number } | null>(null);
  if (ready && phase === 'step' && step) lastShown.current = { step, i };
  // a new lesson starts clean: nothing held over from the last one
  useLayoutEffect(() => {
    lastShown.current = null;
    if (wantFrame > 0 && !cache.current.has(wantFrame)) setShownFrame(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);
  const vis = ready ? (phase === 'step' ? step : undefined) : phase === 'step' ? lastShown.current?.step : undefined;
  const visI = ready ? i : (lastShown.current?.i ?? i);
  useEffect(() => {
    if (!lesson) return;
    // the next three screens and the previous one, so stepping either way is instant
    const near = [...lesson.steps.slice(i + 1, i + 4), ...lesson.steps.slice(Math.max(0, i - 1), i)].map((s2) => s2.frame);
    if (i >= lesson.steps.length - 2) near.push(lesson.partFrame);
    for (const n of near) if (n > 0) load(n);
  }, [lesson, i, load]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawFrame = shownFrame > 0 ? shownFrame : 0;
  const lastView = useRef<{ s: number; vw: number; vh: number; ox: number; oy: number } | null>(null);

  const goTo = useCallback(
    (n: number) => {
      if (!lesson) return;
      setMisses(0);
      setHint(null);
      setTyped('');
      setArmed(false);
      setFilled(false);
      setGhost(null);
      if (n >= lesson.steps.length) {
        markDone(lesson.id);
        setPhase('end');
        return;
      }
      setI(Math.max(0, n));
      setPhase('step');
      saveStep(lesson.id, Math.max(0, n));
    },
    [lesson],
  );

  const dismissTip = useCallback(() => {
    setTip(false);
    setTipSeen();
  }, []);
  const succeed = useCallback(() => {
    if (tip) dismissTip();
    goTo(i + 1);
  }, [goTo, i, tip, dismissTip]);
  const miss = useCallback(() => {
    setMisses((m) => m + 1);
    setPulse((p) => p + 1);
    if (step && step.kind !== 'type') {
      setHint(
        step.kind === 'drag'
          ? t('Press on the green box, move into the dashed box and let go. Or click one, then the other.', '緑の枠を押したまま点線の枠まで動かして離します。緑の枠をクリックしてから点線の枠をクリックしても移せます。')
          : t('Click inside the green box.', '緑の枠の中をクリックします。'),
      );
    }
  }, [step]);

  // --- stage geometry: a close-up that never upscales and moves only when it must
  const view = useMemo(() => {
    if (!ready && lastView.current) return lastView.current;
    const W = Math.max(stage.w - 32, 200);
    const H = Math.max(stage.h - 32, 160);
    const fit = Math.min(W / FW, H / FH, 1);
    const box = phase === 'step' ? step?.box : undefined;
    const s = fit;
    const vw = Math.min(W, FW * s);
    const vh = Math.min(H, FH * s);
    const cw = vw / s;
    const ch = vh / s;
    let ox = 0;
    let oy = 0;
    if (box && !whole) {
      const f = phase === 'step' ? step?.focus : undefined;
      const [bx, by, bw, bh] = f
        ? [Math.min(box[0], f[0]), Math.min(box[1], f[1]), Math.max(box[0] + box[2], f[0] + f[2]) - Math.min(box[0], f[0]), Math.max(box[1] + box[3], f[1] + f[3]) - Math.min(box[1], f[1])]
        : box;
      const prev = origin.current;
      const fits = (x: number, y: number) => bx - MARGIN >= x && by - MARGIN >= y && bx + bw + MARGIN <= x + cw && by + bh + MARGIN <= y + ch;
      if (prev && fits(prev.x, prev.y)) {
        ox = prev.x;
        oy = prev.y;
      } else {
        ox = bx + bw / 2 - cw / 2;
        oy = by + bh / 2 - ch / 2;
      }
      ox = Math.min(Math.max(ox, 0), FW - cw);
      oy = Math.min(Math.max(oy, 0), FH - ch);
    }
    const v = { s, vw, vh, ox, oy };
    lastView.current = v;
    return v;
  }, [stage.w, stage.h, step, phase, whole, ready]);

  useLayoutEffect(() => {
    const cv = canvasRef.current;
    const im = cache.current.get(drawFrame);
    if (cv && !im && drawFrame === 0) {
      cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
      delete cv.dataset.frame;
    }
    if (!cv || !im) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(view.vw * dpr);
    const H = Math.round(view.vh * dpr);
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, view.ox, view.oy, view.vw / view.s, view.vh / view.s, 0, 0, W, H);
    cv.dataset.frame = String(drawFrame);
  });

  useEffect(() => {
    if (ready && phase === 'step' && step?.box && !whole) origin.current = { x: view.ox, y: view.oy };
  }, [view, phase, step, whole, ready]);

  // focus the typing box on type steps
  useEffect(() => {
    if (ready && phase === 'step' && step?.kind === 'type') inputRef.current?.focus({ preventScroll: true });
  }, [phase, step, i, ready]);

  const toNative = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { nx: view.ox + (e.clientX - r.left) / view.s, ny: view.oy + (e.clientY - r.top) / view.s };
  };
  const inBox = (b: Box, nx: number, ny: number, tol = 6) => nx >= b[0] - tol && nx <= b[0] + b[2] + tol && ny >= b[1] - tol && ny <= b[1] + b[3] + tol;

  // drag steps: press on the source and release on the target, or click one and then the other
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || phase !== 'step' || step?.kind !== 'drag' || !step.box) return;
    const { nx, ny } = toNative(e);
    if (inBox(step.box, nx, ny)) {
      setArmed(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (armed && step.to && inBox(step.to, nx, ny)) {
      eatClick.current = true;
      succeed();
    } else {
      setArmed(false);
      miss();
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!armed || step?.kind !== 'drag' || !(e.buttons & 1)) return;
    const r = e.currentTarget.getBoundingClientRect();
    setGhost({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || phase !== 'step' || step?.kind !== 'drag' || !armed || !step.to) return;
    const wasDragging = ghost !== null;
    setGhost(null);
    const { nx, ny } = toNative(e);
    if (inBox(step.to, nx, ny)) {
      eatClick.current = true;
      succeed();
    } else if (wasDragging) {
      setArmed(false);
      miss();
    }
  };

  const onStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (eatClick.current) {
      eatClick.current = false;
      return;
    }
    if (!ready || phase !== 'step' || !step?.box || step.kind === 'drag') return;
    if (step.kind === 'type') {
      inputRef.current?.focus();
      return;
    }
    if (step.kind === 'look') {
      succeed();
      return;
    }
    const { nx, ny } = toNative(e);
    if (inBox(step.box, nx, ny)) succeed();
    else miss();
  };

  const submitTyped = () => {
    if (!step?.value) return;
    if (sameValue(typed, step.value)) {
      succeed();
      return;
    }
    miss();
    setHint(wrongReason(typed, step.value, step.field) ?? stx(step, 'hint') ?? t(`Type ${step.value}.`, `${step.value}を入力します。`));
  };

  // keyboard: Enter or Space walks through everything. On a number step the first press puts the
  // number in, the next press moves on. ← goes back, D opens the drawing.
  const advanceByKey = () => {
    if (phase === 'step' && !ready) return; // wait for the screen, so the box never gets ahead of it
    if (phase === 'end') {
      if (next) navigate(`/lesson/${next.id}`);
      return;
    }
    if (!step) return;
    if (step.kind === 'type' && step.value) {
      if (sameValue(typed, step.value)) succeed();
      else if (typed.trim() === '') {
        setTyped(step.value);
        setHint(null);
      } else submitTyped();
      return;
    }
    if (step.kind === 'fill' && !filled) {
      setFilled(true);
      return;
    }
    succeed();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawing && e.key === 'Escape') {
        setDrawing(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      const isGo = e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight';
      const inField = tag === 'INPUT';
      const fieldBusy = inField && step?.value && typed.trim() !== '' && !sameValue(typed, step.value);
      if ((e.key === 'd' || e.key === 'D') && plain && inField && lesson && !lesson.card) {
        e.preventDefault();
        setDrawing(!drawing);
        return;
      }
      if (isGo && plain) {
        // buttons and links reached with Tab keep their own Enter / Space
        if ((tag === 'A' || tag === 'BUTTON') && e.key !== 'ArrowRight') return;
        if (tag === 'TEXTAREA') return;
        // in the number box, Space and → only act while the box is empty or already right
        if (fieldBusy && e.key === ' ') return;
        if (fieldBusy && e.key === 'ArrowRight') {
          const el = e.target as HTMLInputElement;
          if (el.selectionStart !== el.value.length) return;
          e.preventDefault();
          submitTyped();
          return;
        }
        e.preventDefault();
        advanceByKey();
        return;
      }
      if (e.key === 'ArrowLeft' && plain) {
        if (fieldBusy && (e.target as HTMLInputElement).selectionStart !== 0) return;
        e.preventDefault();
        if (phase === 'end') goTo(lesson ? lesson.steps.length - 1 : 0);
        else if (i > 0) goTo(i - 1);
        return;
      }
      if (inField || tag === 'TEXTAREA') return;
      if ((e.key === 'd' || e.key === 'D') && plain && lesson && !lesson.card) {
        e.preventDefault();
        setDrawing(!drawing);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // a mouse click shouldn't leave a button focused, or the next Enter would press it again
  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const a = document.activeElement as HTMLElement | null;
      if (a && a.tagName === 'BUTTON') a.blur();
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  if (!lesson) {
    return (
      <div className="wrap page-head">
        <h1>{t('Lesson not found', 'レッスンが見つかりません')}</h1>
        <p className="lead">
          <Link className="text-link" to="/lessons">{t('See all lessons', 'レッスン一覧を見る')}</Link>
        </p>
      </div>
    );
  }

  const total = lesson.steps.length;
  const isCard = !!lesson.card;
  const label = lessonLabel(lesson);
  const doneCount = phase === 'end' ? total : i;
  const showDrawing = drawing && !isCard;
  const body = step ? [stx(step, 'where'), step.kind === 'type' || step.kind === 'fill' ? stx(step, 'source') : undefined].filter(Boolean).join(t(' ', '')) : '';

  // The drawing goes in a steady corner: top right unless that would cover the green box, then the
  // next corner that doesn't. Its size stays the same from step to step.
  const drawCompact = !(phase === 'step' && step?.dims && step.dims.length > 0);
  const drawStyle = (() => {
    const M = 14, HEAD = 37, BOTTOM = 14, MIN_W = 260;
    const R = 540 / 900;
    const W = stage.w, H = stage.h;
    const maxW = Math.round(Math.max(320, Math.min(W - 2 * M, (H - M - BOTTOM - HEAD) / R)));
    const pref = Math.round(Math.min(maxW, drawW ?? Math.min(620, W * 0.56, (H * 0.62 - HEAD) / R)));
    type C = 'tr' | 'br' | 'tl' | 'bl';
    const css = (c: C) => ({ ...(c[1] === 'r' ? { right: M } : { left: M }), ...(c[0] === 't' ? { top: M } : { bottom: BOTTOM }) });
    const out = (c: C, width: number, fit = maxW) => ({ css: { ...css(c), width: Math.round(width) }, corner: c, maxW: Math.round(Math.max(MIN_W, Math.min(maxW, fit))) });
    const order: C[] = ['tr', 'br', 'tl', 'bl'];
    if (!(phase === 'step' && step?.box)) return out(lockCorner?.at === here ? lockCorner.corner : 'tr', pref);
    // the green box, with room for its tag (above) and a margin
    const offX = (W - view.vw) / 2, offY = (H - view.vh) / 2;
    const b = step.kind === 'drag' && step.to
      ? [Math.min(step.box[0], step.to[0]), Math.min(step.box[1], step.to[1]), Math.max(step.box[0] + step.box[2], step.to[0] + step.to[2]), Math.max(step.box[1] + step.box[3], step.to[1] + step.to[3])]
      : [step.box[0], step.box[1], step.box[0] + step.box[2], step.box[1] + step.box[3]];
    const bx1 = offX + (b[0] - view.ox) * view.s - 40, by1 = offY + (b[1] - view.oy) * view.s - 42;
    const bx2 = offX + (b[2] - view.ox) * view.s + 18, by2 = offY + (b[3] - view.oy) * view.s + 18;
    // the widest the sheet can be in a corner without touching the box: clear of it sideways or above/below
    const fit = (c: C) => {
      const side = c[1] === 'r' ? (W - M <= bx1 ? Infinity : W - M - bx2) : M >= bx2 ? Infinity : bx1 - M;
      const room = c[0] === 't' ? (M >= by2 ? Infinity : by1 - M - HEAD) : H - BOTTOM <= by1 ? Infinity : H - BOTTOM - by2 - HEAD;
      const vert = drawCompact ? (room >= 0 ? Infinity : -Infinity) : room / R;
      return Math.max(side, vert);
    };
    if (lockCorner?.at === here) {
      const f = fit(lockCorner.corner);
      return out(lockCorner.corner, Math.min(pref, Math.max(MIN_W, f)), f);
    }
    // a corner where it fits at full size, else the corner with the most room, shrunk to fit
    const full = order.find((c) => fit(c) >= pref);
    if (full) return out(full, pref, fit(full));
    const best = order.reduce((a, c) => (fit(c) > fit(a) ? c : a));
    if (fit(best) >= MIN_W) return out(best, fit(best), fit(best));
    // nowhere is clear even at the smallest size: smallest size, in the corner that covers the least of the box
    const hgt = drawCompact ? HEAD : MIN_W * R + HEAD;
    const cover = (c: C) => {
      const x = c[1] === 'r' ? W - M - MIN_W : M, y = c[0] === 't' ? M : H - BOTTOM - hgt;
      return Math.max(0, Math.min(x + MIN_W, bx2) - Math.max(x, bx1)) * Math.max(0, Math.min(y + hgt, by2) - Math.max(y, by1));
    };
    return out(order.reduce((a, c) => (cover(c) < cover(a) ? c : a)), MIN_W, MIN_W);
  })();

  return (
    <div className="lesson-page">
      <header className="lesson-bar">
        <div className="lesson-bar-inner">
          <Link to="/lessons" className="lesson-back">
            <span aria-hidden="true">←</span> {t('Lessons', 'レッスン一覧')}
          </Link>
          <div className="lesson-bar-title">
            <span className="lesson-bar-num">{label}</span> {lt(lesson, 'title')}
          </div>
          <div className="lesson-bar-right">
            {!isCard && (
              <button type="button" className="bar-toggle" aria-pressed={drawing} onClick={() => setDrawing(!drawing)} title={t('Press D to open or close', 'Dキーでも開閉できます')}>
                {drawing ? t('Hide drawing', '図面を閉じる') : t('Show drawing', '図面を表示')}
              </button>
            )}
            <LangSwitch />
          </div>
        </div>
        <nav className="steps-line" aria-label={`Lesson progress: step ${Math.min(i + 1, total)} of ${total}`}>
          {lesson.steps.map((st, n) => (
            <button
              type="button"
              key={n}
              className={n < doneCount ? 'is-done' : n === i && phase === 'step' ? 'is-now' : ''}
              title={t(`Step ${n + 1}: ${st.say}`, `ステップ${n + 1}：${stx(st, 'say')}`)}
              aria-label={t(`Go to step ${n + 1}`, `ステップ${n + 1}へ移動`)}
              aria-current={n === i && phase === 'step' ? 'step' : undefined}
              onClick={() => goTo(n)}
            />
          ))}
        </nav>
      </header>

      <div className="player">
        <div className="stage" ref={stageRef}>
          {isCard ? (
            <div className="card-stage">
              <div className="card-sheet">
                <SampleDrawing highlight={phase === 'step' ? step?.dims : []} axes />
              </div>
            </div>
          ) : (
            stage.w > 0 && (
              <div
                className={`stage-view${phase === 'step' && step?.box && step.kind !== 'type' ? ' can-click' : ''}${phase === 'step' && step?.kind === 'drag' ? ' is-drag' : ''}`}
                style={{ width: view.vw, height: view.vh }}
                onClick={onStageClick}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerMove={onPointerMove}
              >
                <canvas
                  ref={canvasRef}
                  className="stage-img"
                  role="img"
                  aria-label={phase === 'step' && step ? t(`Protona screen: ${step.where ?? step.say}`, `Protonaの画面：${stx(step, 'where') ?? stx(step, 'say')}`) : t(`Protona screen for ${lesson.title}`, `${lt(lesson, 'title')}のProtona画面`)}
                  style={{ width: view.vw, height: view.vh }}
                />
                {vis?.box && (
                  <Spot
                    frame={vis.frame}
                    boxKey={`${visI}-${pulse}`}
                    box={vis.box}
                    kind={vis.kind}
                    target={vis.kind === 'drag' ? vis.to : undefined}
                    armed={armed}
                    view={view}
                    pulse={pulse > 0}
                    size={{ w: view.vw, h: view.vh }}
                  />
                )}
                {ghost && step?.kind === 'drag' && step.box && (
                  <div
                    className="drag-ghost"
                    style={{ left: ghost.x - (step.box[2] * view.s) / 2, top: ghost.y - (step.box[3] * view.s) / 2, width: step.box[2] * view.s, height: step.box[3] * view.s }}
                  />
                )}
                {ready && phase === 'step' && step?.kind === 'type' && step.box && (
                  <TypeField
                    ref={inputRef}
                    box={step.box}
                    inner={step.inner}
                    bg={step.bg}
                    view={view}
                    value={typed}
                    onChange={(v) => {
                      setTyped(v);
                      setHint(null);
                    }}
                    label={step.say}
                  />
                )}
                {ready && phase === 'step' && step?.kind === 'fill' && step.box && step.value && (step.inner || filled) && (
                  <FilledValue box={step.box} inner={step.inner} bg={step.bg} view={view} value={filled ? step.value : ''} />
                )}
              </div>
            )
          )}


          {!showDrawing && !isCard && phase === 'step' && stage.w > 0 && (
            <button type="button" className="drawing-tab" style={{ ...drawStyle.css, width: undefined }} onClick={() => setDrawing(true)} title={t('Press D to open or close', 'Dキーでも開閉できます')}>
              <svg viewBox="0 0 18 14" width="18" height="14" aria-hidden="true">
                <rect x="1" y="1" width="16" height="12" rx="1.5" />
                <path d="M4 9.5h5M4 6.5h3M11.5 4v6M10 4h3M10 10h3" />
              </svg>
              {t('Show drawing', '図面を表示')}
            </button>
          )}
          {showDrawing && stage.w > 0 && <DrawingPanel key={drawCompact ? `c${i}` : 'full'} dims={phase === 'step' ? step?.dims : undefined} compact={drawCompact} style={drawStyle.css} corner={drawStyle.corner} maxWidth={drawStyle.maxW} onResizeStart={() => setLockCorner({ at: here, corner: drawStyle.corner })} onResize={setDrawW} onHide={() => setDrawing(false)} />}
        </div>

        <aside className="panel" aria-live="polite">
          {phase === 'step' && step && (
            <>
              <div className="panel-body">
                {i === 0 && resumedAt === 0 && <p className="goal">{lt(lesson, 'goal')}</p>}
                {resumedAt > 0 && i === resumedAt && (
                  <p className="goal">
                    {t('Picked up where you left off.', '前回の続きから再開しました。')}{' '}
                    <button type="button" className="inline-btn" onClick={() => { setResumedAt(0); goTo(0); }}>
                      {t('Start the lesson over', '最初からやり直す')}
                    </button>
                  </p>
                )}
                <div className="step-block">
                  <p className="step-count">
                    {t(`Step ${i + 1} of ${total}`, `ステップ${i + 1}／${total}`)}
                  </p>
                  <Say step={step} />
                  {body && <p className="body">{nobr(body)}</p>}
                  {step.kind === 'read' && step.source && <p className="body">{nobr(stx(step, 'source'))}</p>}
                </div>
                {tip && i === resumedAt && !isCard && (
                  <div className="tip">
                    <p>
                      {t(
                        <><strong>First time here?</strong> Do what this panel says on the green box, or press Enter to go step by step. When a step needs a number, the sample drawing opens by itself.</>,
                        <><strong>はじめての方へ</strong>　この欄の指示どおりに緑の枠を操作します。Enterキーを押すと1ステップずつ進みます。数値が必要なステップでは、サンプル図面が自動で開きます。</>,
                      )}
                    </p>
                    <button type="button" className="tip-close" onClick={dismissTip}>
                      {t('Got it', 'わかりました')}
                    </button>
                  </div>
                )}
                {hint && (
                  <p className="hint" role="status">
                    {nobr(hint ?? undefined)}
                  </p>
                )}
                {step.dims && step.dims.length > 0 && !isCard && !drawing && (
                  <button type="button" className="inline-btn drawing-link" onClick={() => setDrawing(true)}>
                    {t('Show this on the drawing', '図面で確認する')}
                  </button>
                )}
                {step.good && (
                  <div className="good">
                    <p className="good-title">{t('Good to know', 'ポイント')}</p>
                    <p>{nobr(stx(step, 'good'))}</p>
                  </div>
                )}
                {step.unconfirmed && <p className="unconfirmed">{t('Not yet confirmed with Nakamura-Tome.', '中村留で確認中です。')}</p>}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => goTo(i - 1)} disabled={i === 0}>
                  {t('Back', '戻る')}
                </button>
                <span className="spacer" />
                <span className="key-hint">
                  {step.kind === 'type' && typed.trim() !== '' && !sameValue(typed, step.value ?? '')
                    ? t('Enter to check', 'Enterで確認')
                    : (step.kind === 'type' && !sameValue(typed, step.value ?? '')) || (step.kind === 'fill' && !filled)
                      ? t('Enter fills it in', 'Enterで入力')
                      : t('Enter to continue', 'Enterで次へ')}
                </span>
                {step.kind === 'look' || step.kind === 'read' ? (
                  <button type="button" className="btn btn-primary" onClick={succeed} autoFocus>
                    {t('Next', '次へ')}
                  </button>
                ) : (
                  <button type="button" className="btn btn-secondary" onClick={succeed}>
                    {t('Skip step', 'スキップ')}
                  </button>
                )}
              </div>
            </>
          )}

          {phase === 'end' && (
            <>
              <div className="panel-body">
                <div className="step-block">
                  <p className="step-count done-mark">{t(`${label} complete`, `${label}完了`)}</p>
                  <h1 className="end-title">{lt(lesson, 'title')}</h1>
                </div>
                <div>
                  <p className="good-title">{t('What you did', 'このレッスンで行ったこと')}</p>
                  <ul className="recap">
                    {lrecap(lesson).map((r) => (
                      <li key={r}>{nobr(r)}</li>
                    ))}
                  </ul>
                </div>
                {next ? (
                  <p className="body">
                    {t('Next: ', '次：')}
                    <strong>
                      {next.num === 'Card' ? '' : t(`Lesson ${next.num}, `, `レッスン${next.num}「`)}
                      {lt(next, 'title')}
                      {next.num === 'Card' ? '' : t('', '」')}
                    </strong>
                  </p>
                ) : (
                  <p className="body">{t('That was the last lesson. The whole part is programmed, and the finishing pass now runs on the lower turret.', 'これで最後のレッスンです。製品全体のプログラムができ、仕上げ加工は下タレットで行うようになりました。')}</p>
                )}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => { setResumedAt(0); goTo(0); }}>
                  {t('Do it again', 'もう一度')}
                </button>
                <span className="spacer" />
                {next ? (
                  <button type="button" className="btn btn-primary" onClick={() => navigate(`/lesson/${next.id}`)} autoFocus>
                    {t('Next lesson', '次のレッスン')}
                  </button>
                ) : (
                  <Link to="/lessons" className="btn btn-primary">
                    {t('All lessons', 'レッスン一覧')}
                  </Link>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

interface View {
  s: number;
  ox: number;
  oy: number;
}

const TAGS_EN: Partial<Record<Step['kind'], string>> = { click: 'Click', fill: 'Click', type: 'Type', look: 'Look', drag: 'Drag' };
const TAGS_JA: Partial<Record<Step['kind'], string>> = { click: 'クリック', fill: 'クリック', type: '入力', look: '確認', drag: 'ドラッグ' };

function Spot({ frame, boxKey, box, kind, target, armed, view, pulse, size }: { frame?: number; boxKey: string; box: Box; kind: Step['kind']; target?: Box; armed?: boolean; view: View; pulse: boolean; size: { w: number; h: number } }) {
  const pad = kind === 'type' || kind === 'fill' ? 3 : 4;
  const rect = (b: Box) => ({
    x: (b[0] - view.ox) * view.s - pad,
    y: (b[1] - view.oy) * view.s - pad,
    w: b[2] * view.s + pad * 2,
    h: b[3] * view.s + pad * 2,
  });
  const a = rect(box);
  const tg = target ? rect(target) : null;
  const hole = (r: { x: number; y: number; w: number; h: number }) => ` M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`;
  // the label sits just above the box, or below it when there is no room
  const tagPos = (r: { x: number; y: number; h: number }) => ({ left: Math.max(0, r.x), top: r.y >= 22 ? r.y - 21 : r.y + r.h });
  const tag = t(TAGS_EN, TAGS_JA)[kind];
  return (
    <>
      <svg className="dim-svg" width={size.w} height={size.h} aria-hidden="true">
        <path fillRule="evenodd" d={`M0 0H${size.w}V${size.h}H0Z${hole(a)}${tg ? hole(tg) : ''}`} />
      </svg>
      <div key={`b-${boxKey}`} className={`spot${pulse ? ' pulse' : ''}`} data-frame={frame} style={{ left: a.x, top: a.y, width: a.w, height: a.h }} />
      {tag && (
        <span key={`t-${boxKey}`} className="spot-tag" style={tagPos(a)} aria-hidden="true">
          {tag}
        </span>
      )}
      {tg && (
        <>
          <div className={`spot spot-target${armed ? ' armed' : ''}`} style={{ left: tg.x, top: tg.y, width: tg.w, height: tg.h }} />
          <span className="spot-tag is-target" style={tagPos(tg)} aria-hidden="true">
            {t('Drop here', 'ここに離す')}
          </span>
        </>
      )}
    </>
  );
}

function FilledValue({ box, inner, bg, view, value }: { box: Box; inner?: Box; bg?: string; view: View; value: string }) {
  return (
    <span
      className="field-input is-filled"
      aria-hidden="true"
      style={{
        ...areaStyle(box, view, inner, bg),
      }}
    >
      {/^-?\d+$/.test(value) ? `${value}.0` : value}
    </span>
  );
}

/** Where the typing area goes: the measured inside of the field, or a safe guess inside the box. */
function areaStyle(box: Box, view: View, inner?: Box, bg?: string) {
  const [x, y, w, h] = inner ?? [box[0] + 3, box[1] + LABEL_GAP, box[2] - 6, box[3] - LABEL_GAP - 3];
  // set like Protona's own values: Roboto at 16.5 px, 13 px in from the outline, on the same baseline
  return {
    left: (x - view.ox) * view.s,
    top: (y - view.oy) * view.s,
    width: w * view.s,
    height: h * view.s,
    fontSize: 16.5 * view.s,
    lineHeight: `${(h - 6) * view.s}px`,
    padding: `0 0 ${6 * view.s}px ${10 * view.s}px`,
    ...(bg ? { background: bg } : {}),
  };
}

interface TypeFieldProps {
  box: Box;
  inner?: Box;
  bg?: string;
  view: View;
  value: string;
  label: string;
  onChange: (v: string) => void;
  ref: Ref<HTMLInputElement>;
}

function TypeField({ box, inner, bg, view, value, label, onChange, ref }: TypeFieldProps) {
  return (
    <input
      ref={ref}
      className="field-input"
      aria-label={label}
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      value={value}
      placeholder=""
      onChange={(e) => onChange(e.target.value)}
      style={{
        ...areaStyle(box, view, inner, bg),
      }}
    />
  );
}
