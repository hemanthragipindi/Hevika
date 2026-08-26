import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';

export const App = () => {
  const { initAuth, isLoading } = useAuth();
  useNotifications();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        Loading application...
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Outlet />
    </div>
  );
};
