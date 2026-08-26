export const NotificationPreview = () => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Notifications</span>
        <span>🔔</span>
      </div>
      
      <div className="stack-v" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <div style={{ fontSize: '1.5rem', marginBottom: '1rem', opacity: 0.5 }}>📭</div>
        <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>No new notifications</h3>
        <p style={{ fontSize: '0.875rem', margin: 0 }}>You're all caught up!</p>
      </div>
    </div>
  );
};
