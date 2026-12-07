import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/common/Header';
import BackButton from '../components/common/BackButton';

const MainLayout = () => {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Header />
      <main className="flex-1">
        {!isHome && (
          <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
            <BackButton label="Back" fallback="/" />
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
