import { useState } from 'react';
import { LogOut, Moon, Sun, ChevronDown, User } from 'lucide-react';
import { AppRoute } from '../../hooks/useRouter';
import { useAuthStore } from '../../store/useAuthStore';
import { logoutUser } from '../../lib/firebase';
import { useToastStore } from '../ui/Toast';

interface TopNavProps {
  route: AppRoute;
  navigate: (path: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export function TopNav({ route, navigate, darkMode, toggleDarkMode }: TopNavProps) {
  const { firebaseUser, profile, setAuthModalOpen } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = profile?.role === 'admin' || firebaseUser?.email === 'mohsinshahzad4142@gmail.com';

  const navLinks: Array<{ label: string; path: string; active: boolean }> = [
    { label: 'Builder', path: '/', active: route.view === 'builder' },
    { label: 'Templates', path: '/templates', active: route.view === 'templates' },
    { label: 'Dashboard', path: '/dashboard', active: route.view === 'dashboard' },
    { label: 'Pricing', path: '/pricing', active: route.view === 'pricing' },
  ];

  if (isAdmin) {
    navLinks.push({ label: 'Admin', path: '/admin', active: route.view === 'admin' });
  }

  return (
    <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 lg:px-6 flex items-center justify-between gap-8 shrink-0 no-print z-30 relative">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => navigate('/')}
        className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 font-display focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
      >
        AI Resume Studio
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
        {navLinks.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              item.active
                ? 'text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Zone 3: Single Primary Action / Account Menu */}
      <div className="relative shrink-0">
        {firebaseUser ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser.photoURL ? (
                <img
                  src={firebaseUser.photoURL}
                  alt={firebaseUser.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-slate-500" />
              )}
              <span className="max-w-[120px] truncate">
                {profile?.displayName || firebaseUser.displayName || firebaseUser.email?.split('@')[0]}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-2 z-50"
                onMouseLeave={() => setMenuOpen(false)}
              >
                <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {firebaseUser.email}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {profile?.plan === 'pro' ? 'Pro Plan' : 'Free Plan'} · {profile?.credits ?? 25} AI credits
                  </p>
                </div>

                <div className="md:hidden py-1 border-b border-slate-100 dark:border-slate-800">
                  {navLinks.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toggleDarkMode();
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{darkMode ? 'Light Interface' : 'Dark Interface'}</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await logoutUser();
                    setMenuOpen(false);
                    pushToast('info', 'Signed out.');
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
