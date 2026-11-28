import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthSession, Permission, PublicUser } from '../types';
import { hasPermission } from '../security/rbac';
import { clearSecureSession, loadSecureSession, saveSecureSession } from '../services/storage';
<<<<<<< HEAD
import { hubService } from '../services/hubService';
=======
import { visitorService } from '../services/visitorService';
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

interface AuthContextValue {
  user: PublicUser | null;
  session: AuthSession | null;
  isLoading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
<<<<<<< HEAD
    let active = true;
    (async () => {
      try {
        const raw = await loadSecureSession();
        if (raw) {
          const parsed = JSON.parse(raw) as AuthSession;
          const exp = new Date(parsed.expiresAt).getTime();
          if (!Number.isNaN(exp) && exp > Date.now() && parsed.user?.isActive) {
            if (active) setSession(parsed);
=======
    let mounted = true;
    (async () => {
      try {
        const serialized = await loadSecureSession();
        if (serialized) {
          const parsed = JSON.parse(serialized) as AuthSession;
          const expires = new Date(parsed.expiresAt).getTime();
          if (!Number.isNaN(expires) && expires > Date.now() && parsed.user?.isActive) {
            if (mounted) setSession(parsed);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
          } else {
            await clearSecureSession();
          }
        }
      } catch {
        await clearSecureSession();
      } finally {
<<<<<<< HEAD
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = setInterval(async () => {
      if (Date.now() >= new Date(session.expiresAt).getTime()) {
=======
        if (mounted) setIsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Periodic session expiration check (Security Control #9)
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(async () => {
      const expiresAt = new Date(session.expiresAt).getTime();
      if (Date.now() >= expiresAt) {
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
        await clearSecureSession();
        setSession(null);
      }
    }, 30000);
<<<<<<< HEAD
    return () => clearInterval(timer);
  }, [session]);

  const signIn = useCallback(async (username: string, password: string) => {
    const next = await hubService.login(username, password);
    await saveSecureSession(JSON.stringify(next));
    setSession(next);
=======
    return () => clearInterval(interval);
  }, [session]);

  const signIn = useCallback(async (username: string, password: string) => {
    const newSession = await visitorService.login(username, password);
    await saveSecureSession(JSON.stringify(newSession));
    setSession(newSession);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  }, []);

  const signOut = useCallback(async () => {
    if (session?.user) {
<<<<<<< HEAD
      await hubService.logLogout(session.user).catch(() => undefined);
=======
      await visitorService.logLogout(session.user).catch(() => undefined);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    }
    await clearSecureSession();
    setSession(null);
  }, [session]);

  const can = useCallback(
<<<<<<< HEAD
    (permission: Permission) => (session?.user ? hasPermission(session.user.role, permission) : false),
=======
    (permission: Permission) => {
      if (!session?.user) return false;
      return hasPermission(session.user.role, permission);
    },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    [session]
  );

  return (
<<<<<<< HEAD
    <AuthContext.Provider value={{ user: session?.user ?? null, session, isLoading, signIn, signOut, can }}>
=======
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        isLoading,
        signIn,
        signOut,
        can,
      }}
    >
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
<<<<<<< HEAD
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
=======
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  return ctx;
}
