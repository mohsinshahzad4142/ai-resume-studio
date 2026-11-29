import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { MotionConfig } from 'motion/react';
import { auth } from './lib/firebase';
import {
  ensureUserProfile,
  subscribeUserResumes,
  upgradeUserPlanToPro,
} from './lib/firestoreService';
import { useAuthStore } from './store/useAuthStore';
import { useResumeStore } from './store/useResumeStore';
import { useRouter } from './hooks/useRouter';
import { useAutoSave } from './hooks/useAutoSave';
import { TopNav } from './components/layout/TopNav';
import { BuilderWorkspace } from './components/editor/BuilderWorkspace';
import { TemplateGalleryView } from './components/templates/TemplateGalleryView';
import { DashboardView } from './components/dashboard/DashboardView';
import { PricingView } from './components/dashboard/PricingView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { PublicResumeView } from './components/public/PublicResumeView';
import { AuthModal } from './components/ui/AuthModal';
import { ToastContainer, useToastStore } from './components/ui/Toast';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

function AppShell() {
  const { route, navigate } = useRouter();
  const [darkMode, setDarkMode] = useState(false);

  const { setFirebaseUser, setProfile, setAuthReady, updatePlan } = useAuthStore();
  const { setResumesList } = useResumeStore();
  const pushToast = useToastStore((s) => s.push);

  useAutoSave();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    let unsubResumes: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (unsubResumes) {
        unsubResumes();
        unsubResumes = null;
      }

      if (user) {
        try {
          const prof = await ensureUserProfile(user);
          setProfile(prof);
          unsubResumes = subscribeUserResumes(user.uid, (docs) => {
            setResumesList(docs);
          });

          // Handle Stripe redirect completion if present
          const params = new URLSearchParams(window.location.search);
          const sessionId = params.get('session_id');
          if (params.get('checkout') === 'success' && sessionId && user.emailVerified) {
            fetch('/api/stripe/verify-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId }),
            })
              .then((r) => r.json())
              .then(async (d) => {
                if (d.verified) {
                  const nextCredits = await upgradeUserPlanToPro(
                    user.uid,
                    prof.credits,
                    d.creditsToAdd || 500
                  );
                  updatePlan('pro', nextCredits);
                  pushToast('success', 'Pro subscription activated!');
                  window.history.replaceState({}, '', window.location.pathname);
                }
              })
              .catch(() => {});
          }
        } catch (err) {
          console.error('Auth initialization error:', err);
        }
      } else {
        setProfile(null);
        setResumesList([]);
      }
      setAuthReady(true);
    });

    return () => {
      unsubAuth();
      if (unsubResumes) unsubResumes();
    };
  }, [setFirebaseUser, setProfile, setAuthReady, setResumesList, updatePlan, pushToast]);

  if (route.view === 'public') {
    return (
      <>
        <PublicResumeView slug={route.slug} onNavigate={navigate} />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <TopNav
        route={route}
        navigate={navigate}
        darkMode={darkMode}
        toggleDarkMode={() => setDarkMode((d) => !d)}
      />

      <div className="flex-1">
        {route.view === 'builder' && <BuilderWorkspace onNavigate={navigate} />}
        {route.view === 'templates' && <TemplateGalleryView onNavigate={navigate} />}
        {route.view === 'dashboard' && <DashboardView onNavigate={navigate} />}
        {route.view === 'pricing' && <PricingView />}
        {route.view === 'admin' && <AdminDashboardView />}
      </div>

      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppShell />
      </ErrorBoundary>
    </MotionConfig>
  );
}
