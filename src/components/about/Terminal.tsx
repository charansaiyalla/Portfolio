import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ABOUT, type Answer, type Command } from '../../config/about';

/** Time per letter of the command after the prompt. */
const COMMAND_LETTER_MS = 45;
/** A short beat between the command and its answer. */
const ANSWER_PAUSE_MS = 120;
/** Typed answers take at most this long (letters type faster if longer):
    with the command, every answer is done in under 2 seconds. */
const ANSWER_MAX_MS = 1450;
const ANSWER_LETTER_MS = 30;
/** Stack rows come in one after another, this far apart. */
const STACK_ROW_MS = 160;

/** How many steps an answer types in: letters, or rows for the stack. */
function answerSteps(answer: Answer): number {
  return answer.kind === 'stack' ? answer.groups.length : answer.main.length + answer.detail.length;
}

function answerDuration(answer: Answer): number {
  const steps = answerSteps(answer);
  return answer.kind === 'stack' ? steps * STACK_ROW_MS : Math.min(ANSWER_MAX_MS, steps * ANSWER_LETTER_MS);
}

/** The whole answer as plain text, for screen readers. */
function answerText(answer: Answer): string {
  return answer.kind === 'stack'
    ? answer.groups.map((group) => `${group.name}: ${group.items.join(', ')}.`).join(' ')
    : `${answer.main} ${answer.detail}`;
}

const Cursor = () => <span className="term__cursor" aria-hidden="true" />;

/** The first `count` letters of a text (none below 0), and the cursor after them if set. */
function typeText(text: string, count: number, cursor: boolean): ReactNode {
  return (
    <>
      {count > 0 ? text.slice(0, count) : ''}
      {cursor && <Cursor />}
    </>
  );
}

/**
 * An answer as far as `steps` have typed it (Infinity: whole), with the
 * cursor at that point when `cursor` is set (at the end once it is done).
 */
function AnswerView({ answer, steps, cursor }: { answer: Answer; steps: number; cursor: boolean }) {
  switch (answer.kind) {
    case 'text': {
      // The main text first, then the smaller one.
      const inMain = steps < answer.main.length;
      return (
        <div className="answer answer--text">
          <p className="answer__main">{typeText(answer.main, steps, cursor && inMain)}</p>
          <p className="answer__detail">{typeText(answer.detail, steps - answer.main.length, cursor && !inMain)}</p>
        </div>
      );
    }
    case 'stack': {
      const shown = Math.min(steps, answer.groups.length);
      return (
        <dl className="answer answer--stack">
          {answer.groups.slice(0, shown).map((group, index) => (
            <div key={group.name} className="answer__row">
              <dt className="answer__group">{group.name}</dt>
              <dd className="answer__items">
                {group.items.join(', ')}
                {cursor && index === shown - 1 && <Cursor />}
              </dd>
            </div>
          ))}
        </dl>
      );
    }
  }
}

/** The command run first, on its own (ABOUT.firstCommand). */
const FIRST_INDEX = Math.max(
  0,
  ABOUT.commands.findIndex((command) => command.name === ABOUT.firstCommand),
);

/** A picked command; a new id for every pick, even of the same one. */
interface Pick {
  index: number;
  id: number;
}

/** How far the picked command has typed. */
interface Progress {
  /** Letters of the command typed so far. */
  typed: number;
  /** Steps of the answer typed so far. */
  steps: number;
  done: boolean;
}

const DONE: Progress = { typed: Infinity, steps: Infinity, done: true };
const BLANK: Progress = { typed: 0, steps: 0, done: false };

interface TerminalProps {
  /** True once the section is in view: runs the first command, once. */
  start: boolean;
  /** Answers appear whole, with no typing. */
  reducedMotion: boolean;
  /** Told when typing starts and stops (the desk video follows it). */
  onTypingChange: (typing: boolean) => void;
}

/**
 * A small terminal: pick a command and it is typed after the prompt, then
 * its answer types itself out (the stack's rows come in one by one) behind
 * a blinking orange cursor. Picking another command mid-way stops the one
 * typing and starts the new one at once. The screen keeps one height, that
 * of the longest answer, so nothing around it moves.
 *
 * Screen readers do not hear the letters: the typed screen is hidden from
 * them, and a live region holds the chosen command's whole answer, so a
 * new pick is read out once, in full.
 */
export function Terminal({ start, reducedMotion, onTypingChange }: TerminalProps) {
  // Until a command is picked, the first one runs once the section is in
  // view (with reduced motion it is simply there, whole).
  const [picked, setPicked] = useState<Pick | null>(null);
  const autoPick = useMemo<Pick | null>(
    () => (start || reducedMotion ? { index: FIRST_INDEX, id: 0 } : null),
    [start, reducedMotion],
  );
  const active = picked ?? autoPick;
  const [progress, setProgress] = useState<Progress>(reducedMotion ? DONE : BLANK);

  const pick = (index: number) => {
    setPicked((last) => ({ index, id: (last?.id ?? 0) + 1 }));
    setProgress(reducedMotion ? DONE : BLANK);
  };

  // Typing the picked command, frame by frame. A new pick cancels this one
  // before the next starts.
  useEffect(() => {
    if (!active || reducedMotion) return;
    const command: Command = ABOUT.commands[active.index];
    const commandMs = command.name.length * COMMAND_LETTER_MS;
    const answerMs = answerDuration(command.answer);
    const totalSteps = answerSteps(command.answer);
    const begin = performance.now();
    let frame = 0;
    onTypingChange(true);

    const tick = (now: number) => {
      const elapsed = now - begin;
      const typed = Math.min(command.name.length, Math.floor(elapsed / COMMAND_LETTER_MS) + 1);
      const into = elapsed - commandMs - ANSWER_PAUSE_MS;
      const steps =
        into <= 0
          ? 0
          : command.answer.kind === 'stack'
            ? Math.min(totalSteps, Math.floor(into / STACK_ROW_MS) + 1)
            : Math.min(totalSteps, Math.ceil((into / answerMs) * totalSteps));
      const done = steps >= totalSteps;
      setProgress((last) =>
        last.typed === typed && last.steps === steps && last.done === done ? last : { typed, steps, done },
      );
      if (done) {
        onTypingChange(false);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      onTypingChange(false);
    };
  }, [active, reducedMotion, onTypingChange]);

  const run = active && { index: active.index, ...progress };
  const current = ABOUT.commands[run?.index ?? FIRST_INDEX];
  const answering = run !== null && run.typed >= current.name.length && (run.steps > 0 || run.done);

  return (
    <div className="term">
      <div className="term__window">
        <div className="term__bar">
          <span className="term__lights" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="term__host">{ABOUT.host}</span>
        </div>

        <div id="about-terminal-screen" className="term__body">
          {/* What is typed, letter by letter: hidden from screen readers,
              which get the live region below instead. */}
          <div className="term__screen" aria-hidden="true">
            <p className="term__prompt">
              <span className="term__dollar">$</span>
              <span className="term__command">{run ? current.name.slice(0, run.typed) : ''}</span>
              {!answering && <Cursor />}
            </p>

            {/* Every answer, whole and invisible, in the same place: the
                screen is as tall as the longest at any width. */}
            <div className="term__answers">
              {ABOUT.commands.map((command) => (
                <div key={command.name} className="term__ghost">
                  <AnswerView answer={command.answer} steps={Infinity} cursor={false} />
                </div>
              ))}
              {run && answering && (
                <div className="term__live">
                  <AnswerView answer={current.answer} steps={run.done ? Infinity : run.steps} cursor />
                </div>
              )}
            </div>
          </div>

          <p className="term__sr" aria-live="polite" aria-atomic="true">
            {`${current.name}: ${answerText(current.answer)}`}
          </p>
        </div>
      </div>

      <div className="term__commands" role="group" aria-label="Terminal commands">
        {ABOUT.commands.map((command, index) => (
          <button
            key={command.name}
            type="button"
            className="term__button"
            aria-pressed={run?.index === index}
            aria-controls="about-terminal-screen"
            onClick={() => pick(index)}
          >
            {command.name}
          </button>
        ))}
      </div>
    </div>
  );
}
