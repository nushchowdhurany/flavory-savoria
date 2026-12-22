'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase/config';
import type { SavedAddress, UserProfile } from '../types/restaurant';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  wishlist: string[];
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  updateProfileData: (data: { name: string; phone: string; addresses: SavedAddress[] }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const LOCAL_WISHLIST_KEY = 'flavory_savoria_wishlist_v1';
const LEGACY_WISHLIST_KEY = 'aurelia_wishlist_v1';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [localWishlist, setLocalWishlist] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved =
        window.localStorage.getItem(LOCAL_WISHLIST_KEY) || window.localStorage.getItem(LEGACY_WISHLIST_KEY);
      if (saved) {
        setLocalWishlist(JSON.parse(saved) as string[]);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const adminByEmail = firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified;
    let adminByDoc = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      adminByDoc = adminSnap.exists();
    } catch {
      adminByDoc = false;
    }

    const computedAdmin = adminByEmail || adminByDoc;
    setIsAdmin(computedAdmin);

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        if (data.wishlist) {
          setLocalWishlist(data.wishlist);
        }
      } else {
        let initialWishlist: string[] = [];
        try {
          const saved =
            window.localStorage.getItem(LOCAL_WISHLIST_KEY) || window.localStorage.getItem(LEGACY_WISHLIST_KEY);
          if (saved) initialWishlist = JSON.parse(saved) as string[];
        } catch {
          initialWishlist = [];
        }
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          name: (firebaseUser.displayName || 'Guest Diner').slice(0, 120),
          email: (firebaseUser.email || '').slice(0, 180),
          phone: '',
          role: computedAdmin ? 'admin' : 'customer',
          addresses: [],
          wishlist: initialWishlist.slice(0, 50),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncUserProfile(firebaseUser);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [syncUserProfile]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const current = profile?.wishlist ?? localWishlist;
      const exists = current.includes(productId);
      const updated = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId].slice(0, 50);

      setLocalWishlist(updated);
      try {
        window.localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }

      if (user && profile) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            wishlist: updated,
            updatedAt: serverTimestamp(),
          });
          setProfile((prev) => (prev ? { ...prev, wishlist: updated } : prev));
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [localWishlist, profile, user]
  );

  const updateProfileData = useCallback(
    async (data: { name: string; phone: string; addresses: SavedAddress[] }) => {
      if (!user) throw new Error('Must be signed in to update profile.');
      try {
        const cleanName = data.name.trim().slice(0, 120);
        const cleanPhone = data.phone.trim().slice(0, 32);
        const cleanAddresses = data.addresses.slice(0, 5);
        await updateDoc(doc(db, 'users', user.uid), {
          name: cleanName,
          phone: cleanPhone,
          addresses: cleanAddresses,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                name: cleanName,
                phone: cleanPhone,
                addresses: cleanAddresses,
              }
            : prev
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        wishlist: profile?.wishlist ?? localWishlist,
        signInWithGoogle,
        logout,
        toggleWishlist,
        updateProfileData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
