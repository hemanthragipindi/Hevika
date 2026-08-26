import '../styles/dashboard.css';

export const NotificationPreview = () => {
  return (
    <div className="dashboard-card notifications-card">
      <div className="card-title">
        <span>Notifications</span>
        <span>🔔</span>
      </div>
      
      <div className="empty-state" style={{ padding: '1.5rem 0' }}>
        <div className="empty-state-icon" style={{ fontSize: '1.5rem' }}>📭</div>
        <h3 style={{ fontSize: '1rem' }}>No new notifications</h3>
        <p style={{ fontSize: '0.875rem' }}>You're all caught up!</p>
      </div>
    </div>
  );
};
