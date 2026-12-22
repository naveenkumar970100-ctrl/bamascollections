'use client';

import React, { useState, useEffect, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CustomerContext, CustomerUser } from '@/components/bamas/auth-context';
import { api } from '@/lib/api';
import { Toaster } from '@/components/ui/sonner';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }));

  const [user, setUser] = useState<CustomerUser | null>(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('bamas_token');
      const stored = localStorage.getItem('bamas_user');
      if (token && stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return null;
        }
      }
      if (stored && !token) {
        localStorage.removeItem('bamas_user');
      }
    }
    return null;
  });

  const [ready, setReady] = useState(false);

  const refreshUser = async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('bamas_token');
    if (!token) {
      localStorage.removeItem('bamas_user');
      setUser(null);
      setReady(true);
      return;
    }
    try {
      const res = await api.auth.getProfile();
      if (res && res.data) {
        setUser(res.data);
        localStorage.setItem('bamas_user', JSON.stringify(res.data));
      } else {
        localStorage.removeItem('bamas_token');
        localStorage.removeItem('bamas_user');
        setUser(null);
      }
    } catch (err: any) {
      const status = err?.status;
      if (status === 401 || status === 403 || status === 404) {
        localStorage.removeItem('bamas_token');
        localStorage.removeItem('bamas_user');
        setUser(null);
      }
    } finally {
      setReady(true);
    }
  };

  const login = async (payload: { email: string; password: string }) => {
    const res = await api.auth.login(payload);
    if (res && res.data) {
      setUser(res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bamas_token', res.data.token || '');
        localStorage.setItem('bamas_user', JSON.stringify(res.data));
      }
    }
    return res;
  };

  const register = async (payload: { name: string; email: string; password: string; phone?: string }) => {
    const res = await api.auth.register(payload);
    if (res && res.data) {
      setUser(res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bamas_token', res.data.token || '');
        localStorage.setItem('bamas_user', JSON.stringify(res.data));
      }
    }
    return res;
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('bamas_token');
      localStorage.removeItem('bamas_user');
    }
    setUser(null);
  };

  useEffect(() => {
    refreshUser();

    const handleAuthChanged = () => {
      if (typeof window === 'undefined') return;
      const token = localStorage.getItem('bamas_token');
      const stored = localStorage.getItem('bamas_user');
      if (!token || !stored) {
        setUser(null);
        setReady(true);
        return;
      }
      try {
        setUser(JSON.parse(stored));
      } catch {}
      refreshUser();
    };

    window.addEventListener('bamas_auth_changed', handleAuthChanged);
    window.addEventListener('storage', handleAuthChanged);
    return () => {
      window.removeEventListener('bamas_auth_changed', handleAuthChanged);
      window.removeEventListener('storage', handleAuthChanged);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <CustomerContext.Provider value={{ user, ready, login, register, logout, refreshUser }}>
        {children}
        <Toaster position="top-right" richColors />
      </CustomerContext.Provider>
    </QueryClientProvider>
  );
}
