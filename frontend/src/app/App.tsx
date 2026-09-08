import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { fcmService } from '../services/fcm';
import { Toast } from '../components/ui/Toast';

export const App = () => {
  const { initAuth, isLoading } = useAuth();
  useNotifications();
  const [pushToast, setPushToast] = useState<{ message: string, title?: string } | null>(null);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    const unsubscribe = fcmService.onForegroundMessage((payload) => {
      console.log('Received foreground message:', payload);
      const title = payload.notification?.title;
      const body = payload.notification?.body || 'New notification received';
      setPushToast({ title, message: body });
    });
    return () => unsubscribe();
  }, []);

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
      {pushToast && (
        <Toast 
          message={pushToast.title ? `${pushToast.title}: ${pushToast.message}` : pushToast.message} 
          type="info" 
          duration={5000} 
          onClose={() => setPushToast(null)} 
        />
      )}
    </div>
  );
};
