import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useRunSequence } from '../../hooks/useRunSequence';
import { CODE_FILE_NAME } from './codeSample';
import { CodeEditor } from './CodeEditor';
import { EditorOutput } from './EditorOutput';

/**
 * The right-hand panel: one window frame whose body switches between the
 * code and the output of running it. Its only controls are Code and Run.
 */
export function CodePanel() {
  const reducedMotion = usePrefersReducedMotion();
  const { view, status, runId, busy, hasRun, run, showCode, markRendering, markDone } = useRunSequence();
  const showingOutput = view === 'output' && runId > 0;

  return (
    <div className="code-panel" data-view={view} data-status={status}>
      {!hasRun && (
        <p className="run-hint" aria-hidden="true">
          <span>Press Run to render my profile</span>
          <svg viewBox="0 0 34 26" width="34" height="26" focusable="false">
            <path d="M2 4c12 0 22 5 26 17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M22.5 17.5 28 22l2.5-6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
      )}

      <div className="editor">
        <div className="editor__titlebar">
          <div className="editor__dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <div className="editor__tab" aria-hidden="true">
            <span className="editor__tab-icon">TS</span>
            {CODE_FILE_NAME}
          </div>

          <div className="editor__toolbar">
            <div className="editor__modes" role="group" aria-label="Code panel">
              <button
                type="button"
                className="editor__mode editor__mode--code"
                onClick={showCode}
                aria-pressed={view === 'code'}
                aria-label="Show the code"
              >
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
                  <path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Code</span>
              </button>
              <button
                type="button"
                className="editor__mode editor__run"
                onClick={run}
                disabled={busy}
                data-active={view === 'output' || undefined}
                aria-label={busy ? 'Running' : `Run ${CODE_FILE_NAME} to render Charan Sai Yalla's profile`}
              >
                {busy ? (
                  <span className="editor__run-pulse" aria-hidden="true" />
                ) : (
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
                    <path d="M3 1.8v8.4L10 6z" fill="currentColor" />
                  </svg>
                )}
                <span>Run</span>
              </button>
            </div>
          </div>
        </div>

        <div className="editor__body">
          <CodeEditor hidden={showingOutput} />
          {showingOutput && (
            <EditorOutput key={runId} reducedMotion={reducedMotion} onRendering={markRendering} onDone={markDone} />
          )}
        </div>
      </div>
    </div>
  );
}
