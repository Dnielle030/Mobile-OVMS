import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthSession, Permission, PublicUser } from '../types';
import { hasPermission } from '../security/rbac';
import { clearSecureSession, loadSecureSession, saveSecureSession } from '../services/storage';
import { hubService } from '../services/hubService';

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
    let active = true;
    (async () => {
      try {
        const raw = await loadSecureSession();
        if (raw) {
          const parsed = JSON.parse(raw) as AuthSession;
          const exp = new Date(parsed.expiresAt).getTime();
          if (
  !Number.isNaN(exp) &&
  exp > Date.now() &&
  parsed.user?.isActive &&
  (parsed.user.role as string) !== 'STUDENT'
) {
            if (active) setSession(parsed);
          } else {
            await clearSecureSession();
          }
        }
      } catch {
        await clearSecureSession();
      } finally {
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
        await clearSecureSession();
        setSession(null);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [session]);

  const signIn = useCallback(async (username: string, password: string) => {
    const next = await hubService.login(username, password);
    await saveSecureSession(JSON.stringify(next));
    setSession(next);
  }, []);

  const signOut = useCallback(async () => {
    if (session?.user) {
      await hubService.logLogout(session.user).catch(() => undefined);
    }
    await clearSecureSession();
    setSession(null);
  }, [session]);

  const can = useCallback(
    (permission: Permission) => (session?.user ? hasPermission(session.user.role, permission) : false),
    [session]
  );

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, session, isLoading, signIn, signOut, can }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
