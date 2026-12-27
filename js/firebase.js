// Firebase Web SDK initialization (Auth + named Firestore Enterprise DB)
// Uses official Firebase Modular ESM CDN (v11.10.0) so zero bundler step is required.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocFromServer,
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

// Guard: Firebase Auth pre-authorizes localhost, not 127.0.0.1
if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  const normalized = new URL(window.location.href);
  normalized.hostname = 'localhost';
  window.location.replace(normalized.toString());
}

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

let app = null;
let auth = null;
let db = null;
let firebaseConfig = null;
let initPromise = null;

export async function initFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch('./firebase-applet-config.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Unable to load firebase-applet-config.json');
    firebaseConfig = await res.json();
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    return { app, auth, db, firebaseConfig };
  })();
  return initPromise;
}

export function getFirebase() {
  return { app, auth, db, firebaseConfig };
}

export function handleFirestoreError(error, operationType, path) {
  const u = auth?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path: path || null,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo: u?.providerData?.map((p) => ({
        providerId: p.providerId || null,
        email: p.email || null,
      })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isEmbeddedIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle() {
  await initFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = err?.code || '';
    const needsStandalone = [
      'auth/popup-blocked',
      'auth/popup-closed-by-user',
      'auth/cancelled-popup-request',
      'auth/unauthorized-domain',
    ].includes(code) || isEmbeddedIframe();
    return {
      ok: false,
      code,
      message: err?.message || 'Sign-in could not be completed.',
      needsStandalone,
    };
  }
}

export async function signOutUser() {
  await initFirebase();
  await fbSignOut(auth);
}

export async function verifyUserDocConnectivity(uid) {
  try {
    await getDocFromServer(doc(db, 'userPreferences', uid));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('the client is offline')) {
      console.warn('Firestore appears offline — check connection or config.');
    }
  }
}

export {
  onAuthStateChanged,
  collection,
  doc,
  query,
  where,
  setDoc,
  deleteDoc,
  onSnapshot,
};
