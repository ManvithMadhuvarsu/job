// src/hooks/useResumeListener.ts
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Resume } from '../types';

/**
 * Real-time Firestore listener for a resume document.
 * Automatically updates when the backend finishes parsing.
 */
export function useResumeListener(resumeId: string | null) {
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!resumeId) {
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'resumes', resumeId),
      (snap) => {
        if (snap.exists()) {
          setResume({ id: snap.id, ...snap.data() } as Resume);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Resume listener error:', err);
        setLoading(false);
      }
    );

    return unsub;
  }, [resumeId]);

  return { resume, loading };
}
