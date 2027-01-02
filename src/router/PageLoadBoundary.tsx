import { Component, type ReactNode } from 'react';

const RELOADED_KEY = 'page-load-retried-at';
/** No second automatic reload within this long of the first. */
const RETRY_GAP = 15_000;

interface State {
  failed: boolean;
}

/**
 * Around the pages that load on demand (the blogs). When one cannot be
 * fetched, usually because the site was updated since this tab opened and
 * the old file is gone, the page reloads once to get the new version; if
 * that fails too, a short message with a Reload button shows instead of an
 * empty screen.
 */
export class PageLoadBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch() {
    const last = Number(sessionStorage.getItem(RELOADED_KEY)) || 0;
    if (Date.now() - last > RETRY_GAP) {
      sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
      window.location.reload();
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page-failed" role="alert">
        <p>This page could not be loaded.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    );
  }
}
