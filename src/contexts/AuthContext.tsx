import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateEmail,
  User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  deleteEntireUserAccountData,
  ensureUserProfile,
  updatePrivateEmailRecord,
  updatePublicProfile,
} from '../services/huddleService';
import { PrivateUser, PublicUser } from '../types';

interface AuthContextValue {
  user: User | null;
  publicProfile: PublicUser | null;
  privateProfile: PrivateUser | null;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfileUpdates: (updates: { anonymousUsername: string; avatar: string; bio: string }) => Promise<void>;
  updateAccountEmail: (newEmail: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing login.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Please use "Continue with Google" or enable Email/Password in your Firebase project settings.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before changing your email or deleting your account.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicUser | null>(null);
  const [privateProfile, setPrivateProfile] = useState<PrivateUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let unsubPublic: (() => void) | undefined;
    let unsubPrivate: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubPublic) unsubPublic();
      if (unsubPrivate) unsubPrivate();

      setUser(firebaseUser);
      if (!firebaseUser) {
        setPublicProfile(null);
        setPrivateProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const { publicProfile: pub, privateProfile: priv } = await ensureUserProfile(firebaseUser);
        setPublicProfile(pub);
        setPrivateProfile(priv);

        unsubPublic = onSnapshot(
          doc(db, 'users_public', firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              setPublicProfile(snap.data() as PublicUser);
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users_public/${firebaseUser.uid}`)
        );

        unsubPrivate = onSnapshot(
          doc(db, 'users_private', firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              setPrivateProfile(snap.data() as PrivateUser);
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users_private/${firebaseUser.uid}`)
        );
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubPublic) unsubPublic();
      if (unsubPrivate) unsubPrivate();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    }
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const saveProfileUpdates = useCallback(
    async (updates: { anonymousUsername: string; avatar: string; bio: string }) => {
      if (!user) throw new Error('Must be signed in.');
      await updatePublicProfile(user.uid, updates);
    },
    [user]
  );

  const updateAccountEmail = useCallback(
    async (newEmail: string) => {
      if (!user) throw new Error('Must be signed in.');
      try {
        await updateEmail(user, newEmail.trim());
        await updatePrivateEmailRecord(user.uid, newEmail.trim());
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    },
    [user]
  );

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('Must be signed in.');
    const uid = user.uid;
    await deleteEntireUserAccountData(uid);
    try {
      await deleteUser(user);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      const isGoogleUser = user.providerData.some((p) => p.providerId === 'google.com');
      if (code === 'auth/requires-recent-login' && isGoogleUser) {
        await reauthenticateWithPopup(user, googleProvider);
        await deleteUser(user);
        return;
      }
      throw new Error(formatAuthError(err));
    }
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        publicProfile,
        privateProfile,
        authReady,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        logout,
        saveProfileUpdates,
        updateAccountEmail,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
