import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthSession, Permission, PublicUser } from '../types';
import { hasPermission } from '../security/rbac';
import { clearSecureSession, loadSecureSession, saveSecureSession } from '../services/storage';
import { visitorService } from '../services/visitorService';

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
    let mounted = true;
    (async () => {
      try {
        const serialized = await loadSecureSession();
        if (serialized) {
          const parsed = JSON.parse(serialized) as AuthSession;
          const expires = new Date(parsed.expiresAt).getTime();
          if (!Number.isNaN(expires) && expires > Date.now() && parsed.user?.isActive) {
            if (mounted) setSession(parsed);
          } else {
            await clearSecureSession();
          }
        }
      } catch {
        await clearSecureSession();
      } finally {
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
        await clearSecureSession();
        setSession(null);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [session]);

  const signIn = useCallback(async (username: string, password: string) => {
    const newSession = await visitorService.login(username, password);
    await saveSecureSession(JSON.stringify(newSession));
    setSession(newSession);
  }, []);

  const signOut = useCallback(async () => {
    if (session?.user) {
      await visitorService.logLogout(session.user).catch(() => undefined);
    }
    await clearSecureSession();
    setSession(null);
  }, [session]);

  const can = useCallback(
    (permission: Permission) => {
      if (!session?.user) return false;
      return hasPermission(session.user.role, permission);
    },
    [session]
  );

  return (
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
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
