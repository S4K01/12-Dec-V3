import React, { useCallback, useEffect, useState } from 'react';
import { PortalProvider, usePortal } from './context/PortalContext';
import { PublicShowcasePage } from './components/showcase/PublicShowcasePage';
import { StageDisplayPage } from './components/stage/StageDisplayPage';
import { StageControllerPage } from './components/stage/StageControllerPage';
import { AdminDashboardPage } from './components/admin/AdminDashboardPage';
import { MobileBlockerPage } from './components/showcase/MobileBlockerPage';

function AppRouter() {
  const { state } = usePortal();
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [forceDesktop, setForceDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('force_desktop') === '1';
  });
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('popstate', onPop);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const simulateMobile =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('simulate_mobile') === '1';

  const shouldBlockMobile =
    pathname === '/mobile-blocked' ||
    (pathname === '/' &&
      !forceDesktop &&
      (simulateMobile || (state.settings.mobile_blocker_enabled && viewportWidth < 1024)));

  if (shouldBlockMobile) {
    return (
      <MobileBlockerPage
        onForceDesktop={() => {
          setForceDesktop(true);
          navigate('/');
        }}
      />
    );
  }

  if (pathname === '/stage') {
    return <StageDisplayPage />;
  }

  if (pathname === '/stage-controller') {
    return <StageControllerPage onNavigateRoute={navigate} />;
  }

  if (pathname === '/admin') {
    return <AdminDashboardPage onNavigateRoute={navigate} />;
  }

  return <PublicShowcasePage onNavigateRoute={navigate} />;
}

export default function App() {
  return (
    <PortalProvider>
      <AppRouter />
    </PortalProvider>
  );
}
