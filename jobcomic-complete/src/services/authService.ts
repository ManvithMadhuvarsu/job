// src/services/authService.ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User } from '../types';

export const authService = {
  async register(email: string, password: string, displayName: string): Promise<User> {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });

    const user: User = {
      id: credential.user.uid,
      email: credential.user.email!,
      displayName,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', credential.user.uid), {
      ...user,
      createdAt: serverTimestamp(),
    });

    return user;
  },

  async login(email: string, password: string): Promise<User> {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const snap = await getDoc(doc(db, 'users', credential.user.uid));

    if (snap.exists()) {
      return snap.data() as User;
    }

    return {
      id: credential.user.uid,
      email: credential.user.email!,
      displayName: credential.user.displayName || email,
      createdAt: new Date().toISOString(),
    };
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email);
  },

  onAuthChanged(callback: (user: FirebaseUser | null) => void) {
    return onAuthStateChanged(auth, callback);
  },
};
