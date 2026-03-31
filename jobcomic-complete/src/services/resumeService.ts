// src/services/resumeService.ts  (Phase 2 — calls real backend)
import {
  collection, doc, addDoc, updateDoc,
  getDocs, getDoc, query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import * as DocumentPicker from 'expo-document-picker';
import { db, storage, auth } from './firebase';
import { Resume } from '../types';
import { notificationService } from './notificationService';
import axios from 'axios';

const API = axios.create({
  baseURL: process.env.EXPO_PUBLIC_BACKEND_URL,
  timeout: 120000,
});
API.interceptors.request.use(async (config) => {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { /* no-op */ }
  return config;
});

export const resumeService = {
  async pickAndUpload(
    userId: string,
    onProgress?: (progress: number) => void
  ): Promise<Resume> {
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      copyToCacheDirectory: true,
    });

    if (result.canceled) throw new Error('User cancelled document picker');
    const file = result.assets[0];

    // Create Firestore doc (status: uploading)
    const resumeRef = await addDoc(collection(db, 'resumes'), {
      userId,
      fileName: file.name,
      fileUrl: '',
      status: 'uploading',
      uploadedAt: serverTimestamp(),
    });

    try {
      const fetchResponse = await fetch(file.uri);
      const blob = await fetchResponse.blob();

      const storageRef = ref(storage, `resumes/${userId}/${resumeRef.id}/${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, blob);

      const fileUrl = await new Promise<string>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const p = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            onProgress?.(p);
          },
          reject,
          async () => {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(url);
          }
        );
      });

      await updateDoc(doc(db, 'resumes', resumeRef.id), { fileUrl, status: 'parsing' });

      // Non-blocking backend parse — backend writes result back to Firestore
      API.post('/resume/parse', { fileUrl, resumeId: resumeRef.id, userId })
        .then(async (res) => {
          const score = res.data?.atsScore?.overall ?? 0;
          await notificationService.sendATSReadyNotification(file.name, score);
        })
        .catch(async () => {
          await updateDoc(doc(db, 'resumes', resumeRef.id), { status: 'error' });
        });

      const snap = await getDoc(doc(db, 'resumes', resumeRef.id));
      return { id: resumeRef.id, ...snap.data() } as Resume;

    } catch (error) {
      await updateDoc(doc(db, 'resumes', resumeRef.id), { status: 'error' });
      throw error;
    }
  },

  async getUserResumes(userId: string): Promise<Resume[]> {
    try {
      const q = query(
        collection(db, 'resumes'),
        where('userId', '==', userId),
        orderBy('uploadedAt', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Resume));
    } catch {
      return [];
    }
  },

  async getResume(resumeId: string): Promise<Resume | null> {
    try {
      const snap = await getDoc(doc(db, 'resumes', resumeId));
      if (!snap.exists()) return null;
      return { id: snap.id, ...snap.data() } as Resume;
    } catch {
      return null;
    }
  },

  async deleteResume(resumeId: string, fileUrl: string): Promise<void> {
    try {
      const storageRef = ref(storage, fileUrl);
      await deleteObject(storageRef);
    } catch { /* already deleted */ }
    await updateDoc(doc(db, 'resumes', resumeId), { status: 'deleted' });
  },
};
