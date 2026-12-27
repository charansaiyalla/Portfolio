import { useCallback, useRef, useState } from 'react';

/**
 * State of the hero's code panel.
 *
 *   view     which side is showing: the code, or the program's output
 *   status   idle → compiling → rendering → done (per run)
 *   runId    increases on every Run, so each run mounts a fresh output
 *
 * A run cannot start while another is in progress. Switching back to the
 * code cancels a run in progress (its output unmounts and stops drawing).
 */
export type PanelView = 'code' | 'output';
export type RunStatus = 'idle' | 'compiling' | 'rendering' | 'done';

export function useRunSequence() {
  const [view, setView] = useState<PanelView>('code');
  const [status, setStatus] = useState<RunStatus>('idle');
  const [runId, setRunId] = useState(0);
  const busyRef = useRef(false);

  const run = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    setRunId((id) => id + 1);
    setView('output');
    setStatus('compiling');
  }, []);

  const showCode = useCallback(() => {
    if (busyRef.current) {
      busyRef.current = false;
      setStatus('idle');
    }
    setView('code');
  }, []);

  const markRendering = useCallback(() => setStatus('rendering'), []);

  const markDone = useCallback(() => {
    busyRef.current = false;
    setStatus('done');
  }, []);

  return {
    view,
    status,
    runId,
    busy: status === 'compiling' || status === 'rendering',
    hasRun: runId > 0,
    run,
    showCode,
    markRendering,
    markDone,
  };
}
