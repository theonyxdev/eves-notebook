import { Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { EPISODES } from './episodes/registry';
import Hub from './pages/Hub';

/** Each page starts at the top, like a real page turn. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Hash routes, so one static index.html serves every page on GitHub Pages. */
export function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Hub />} />
          {EPISODES.flatMap(ep =>
            Object.entries(ep.pages).map(([sub, Page]) => (
              <Route key={`${ep.id}/${sub}`} path={sub ? `/${ep.id}/${sub}` : `/${ep.id}`} element={<Page />} />
            )),
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
