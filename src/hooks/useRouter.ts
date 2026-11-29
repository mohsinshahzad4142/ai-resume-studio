import { useEffect, useState } from 'react';

export type AppRoute =
  | { view: 'builder' }
  | { view: 'templates' }
  | { view: 'dashboard' }
  | { view: 'pricing' }
  | { view: 'admin' }
  | { view: 'public'; slug: string };

function parsePath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/r/')) {
    const slug = decodeURIComponent(clean.slice(3));
    if (slug) return { view: 'public', slug };
  }
  if (clean === '/templates') return { view: 'templates' };
  if (clean === '/dashboard') return { view: 'dashboard' };
  if (clean === '/pricing') return { view: 'pricing' };
  if (clean === '/admin') return { view: 'admin' };
  return { view: 'builder' };
}

export function useRouter() {
  const [route, setRoute] = useState<AppRoute>(() => parsePath(window.location.pathname));

  useEffect(() => {
    const handlePop = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setRoute(parsePath(path));
    }
  };

  return { route, navigate };
}
