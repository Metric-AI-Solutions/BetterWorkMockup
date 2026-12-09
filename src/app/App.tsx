import { MotionConfig } from 'framer-motion';
import { Component, type ReactNode } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import { About } from '../features/about/About';
import { Clarify } from '../features/clarify/Clarify';
import { Curator } from '../features/curator/Curator';
import { Drafts } from '../features/drafts/Drafts';
import { Find } from '../features/find/Find';
import { Home } from '../features/home/Home';
import { Library } from '../features/library/Library';
import { ResourceDetail } from '../features/library/ResourceDetail';
import { PrintView } from '../features/session/PrintView';
import { Session } from '../features/session/Session';
import { Shell } from './Shell';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-lg p-10 text-center">
        <h1 className="display text-3xl">Something went wrong</h1>
        <p className="mt-2 text-ink-2">The demo hit an unexpected error. Resetting the demo clears saved drafts in this browser.</p>
        <button
          className="btn-primary mt-6"
          onClick={() => {
            try {
              localStorage.clear();
            } catch {
              /* storage unavailable */
            }
            location.hash = '#/';
            location.reload();
          }}
        >
          Reset demo
        </button>
      </div>
    );
  }
}

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <p className="eyebrow">Not found</p>
      <h1 className="display mt-2 text-4xl">We couldn't find that {what}</h1>
      <p className="mt-3 text-ink-2">It may have been deleted, or the link is from another browser. Drafts are stored only in the browser where they were made.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/session/demo-sokha" className="btn-outline">Open the sample session</Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <HashRouter>
          <Routes>
            <Route path="print/:id" element={<PrintView />} />
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="clarify" element={<Clarify />} />
              <Route path="find" element={<Find />} />
              <Route path="library" element={<Library />} />
              <Route path="library/:id" element={<ResourceDetail />} />
              <Route path="session/:id" element={<Session />} />
              <Route path="drafts" element={<Drafts />} />
              <Route path="curator" element={<Curator />} />
              <Route path="about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </HashRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
