import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useResumeStore } from '../store/useResumeStore';
import { saveResumeToCloud } from '../lib/firestoreService';

export function useAutoSave() {
  const { firebaseUser } = useAuthStore();
  const { resume, hasUnsavedChanges, setSavingState } = useResumeStore();
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (!firebaseUser || !firebaseUser.emailVerified) return;

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(async () => {
      try {
        setSavingState(true);
        const docToSave = {
          ...resume,
          ownerId: firebaseUser.uid,
        };
        await saveResumeToCloud(docToSave);
        setSavingState(false, false, new Date().toISOString());
      } catch (err) {
        console.error('Auto-save failed:', err);
        setSavingState(false, true);
      }
    }, 1800);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [resume, hasUnsavedChanges, firebaseUser, setSavingState]);
}
