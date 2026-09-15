import { Bell, Inbox } from 'lucide-react';

export const NotificationPreview = () => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Notifications</span>
        <Bell size={18} aria-hidden="true" />
      </div>
      
      <div className="stack-v" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <Inbox size={28} style={{ marginBottom: '1rem', opacity: 0.5 }} aria-hidden="true" />
        <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>No new notifications</h3>
        <p style={{ fontSize: '0.875rem', margin: 0 }}>You're all caught up!</p>
      </div>
    </div>
  );
};
