import { useEffect, useMemo, useState } from 'react';
import {
  faceLogin as faceLoginRequest,
  getCurrentUser,
  login as loginRequest,
  logout as clearAuth,
  restoreAuth,
} from '../services/authService.js';
import { AuthContext } from './authContext.js';

export const AuthProvider = ({ children }) => {
  const [restored] = useState(restoreAuth);
  const [user, setUser] = useState(restored?.user || null);
  const [loading, setLoading] = useState(Boolean(restored?.token));

  const logout = () => {
    clearAuth();
    setUser(null);
  };

  useEffect(() => {
    let cancelled = false;

    if (!restored?.token) {
      setLoading(false);
      return undefined;
    }

    getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [restored?.token]);

  useEffect(() => {
    const handleExpiredSession = () => logout();
    window.addEventListener('gks:session-expired', handleExpiredSession);
    return () => window.removeEventListener('gks:session-expired', handleExpiredSession);
  }, []);

  useEffect(() => {
    const auth = restoreAuth();
    if (!user || !auth?.expiresAt) return undefined;
    let timer;
    const checkExpiry = () => {
      clearTimeout(timer);
      if (restoreAuth()?.token !== auth.token) {
        setUser(null);
        return;
      }
      const remaining = auth.expiresAt - Date.now();
      if (remaining <= 0) logout();
      else timer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    };
    checkExpiry();
    window.addEventListener('focus', checkExpiry);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', checkExpiry);
    };
  }, [user]);

  const login = async (credentials) => {
    const auth = await loginRequest(credentials);
    setUser(auth.user);
    return auth.user;
  };

  const faceLogin = async (image, remember) => {
    const auth = await faceLoginRequest(image, remember);
    setUser(auth.user);
    return auth;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      faceLogin,
      logout,
      refreshUser: async () => {
        const token = restoreAuth()?.token;
        const currentUser = await getCurrentUser();
        if (token && restoreAuth()?.token === token) setUser(currentUser);
      },
      hasPermission: (permission) => Boolean(user?.permissions?.includes(permission)),
      hasAnyPermission: (permissions) => permissions.some((permission) => user?.permissions?.includes(permission)),
    }),
    [loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
