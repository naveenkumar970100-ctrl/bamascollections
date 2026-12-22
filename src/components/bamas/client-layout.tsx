'use client';

import React, { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SiteHeader, SiteFooter } from '@/components/bamas/shell';
import { MobileBottomBar } from '@/components/bamas/mobile-bottom-bar';
import { useCustomer } from '@/components/bamas/auth-context';

export function ClientLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready } = useCustomer();

  const isAdminRoute = pathname?.startsWith('/admin');
  const isAdminUser = user?.role === 'admin';

  useEffect(() => {
    if (ready && isAdminUser && !isAdminRoute) {
      router.replace('/admin');
    }
  }, [ready, isAdminUser, isAdminRoute, router]);

  if (isAdminUser && !isAdminRoute) {
    return null;
  }

  const isAuthRoute =
    !user &&
    (pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/reset-password');
  const isProfileRoute = pathname === '/profile' || pathname === '/bookings' || pathname === '/address';

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {!isAdminRoute && !isAuthRoute && <SiteHeader />}
      <div className={!isAdminRoute && !isAuthRoute ? 'flex-1 customer-main-content' : 'flex-1'}>
        {children}
      </div>
      {!isAdminRoute && !isAuthRoute && <MobileBottomBar />}
      {!isAdminRoute && !isAuthRoute && !isProfileRoute && <SiteFooter />}
    </div>
  );
}
