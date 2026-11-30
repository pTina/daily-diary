import { auth } from '@/shared/lib/firebase';
import { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  getRedirectResult,
  linkWithPopup,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { useEffect, useState } from 'react';

const googleProvider = () => new GoogleAuthProvider();

export function restoreAppHash() {
  const hashPath = window.location.hash.replace(/^#/, '');
  if (hashPath && !hashPath.startsWith('/')) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/`);
  }
}

export function subscribeAuth(onUser: (user: User | null) => void) {
  return onAuthStateChanged(auth, onUser);
}

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [ready, setReady] = useState(Boolean(auth.currentUser));

  useEffect(() => {
    return onAuthStateChanged(auth, (next) => {
      setUser(next);
      setReady(true);
    });
  }, []);

  return { user, ready };
}

export function requireUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('로그인이 필요합니다.');
  }
  return uid;
}

export function isGoogleUser(user: User | null) {
  return Boolean(user?.providerData.some((provider) => provider.providerId === 'google.com'));
}

export async function completeGoogleRedirect() {
  try {
    await getRedirectResult(auth);
  } finally {
    restoreAppHash();
  }
}

function loginErrorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    if (
      error.code === 'auth/popup-blocked' ||
      error.code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return '팝업이 차단되었습니다. 브라우저에서 팝업을 허용한 뒤 다시 시도해 주세요.';
    }
    if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
      return '로그인이 취소되었습니다.';
    }
  }
  return error instanceof Error ? error.message : '로그인에 실패했습니다.';
}

export async function signInWithGoogle() {
  const provider = googleProvider();
  const current = auth.currentUser;

  try {
    await signInWithGooglePopup(current, provider);
  } catch (error) {
    throw new Error(loginErrorMessage(error));
  } finally {
    restoreAppHash();
  }
}

async function signInWithGooglePopup(current: User | null, provider: GoogleAuthProvider) {
  if (current?.isAnonymous) {
    try {
      await linkWithPopup(current, provider);
      return;
    } catch (error) {
      if (error instanceof FirebaseError && error.code === 'auth/credential-already-in-use') {
        const credential = GoogleAuthProvider.credentialFromError(error);
        if (credential) {
          await signInWithCredential(auth, credential);
          return;
        }
      }
      throw error;
    }
  }

  await signInWithPopup(auth, provider);
}

export function logOut() {
  return signOut(auth);
}
