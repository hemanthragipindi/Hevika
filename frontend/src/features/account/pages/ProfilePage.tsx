import React from 'react';
import { useAuthStore } from '../../../store/authStore';
import '../styles/account.css';

export const ProfilePage: React.FC = () => {
  const { user } = useAuthStore();

  if (!user) return null;

  return (
    <div className="account-page">
      <div className="account-header">
        <h1 className="account-title">My Profile</h1>
        <p className="account-subtitle">View and manage your personal information</p>
      </div>

      <div className="account-grid">
        <div className="account-section glass">
          <div className="profile-info" style={{ marginBottom: '2rem' }}>
            <div className="profile-avatar" style={{ width: '80px', height: '80px', fontSize: '2.5rem' }}>
              <span className="avatar-icon">👤</span>
            </div>
            <div className="profile-details" style={{ marginLeft: '1.5rem' }}>
              <h2 className="profile-email" style={{ fontSize: '1.5rem' }}>{user.email}</h2>
              <p className="profile-id">User ID: {user.id}</p>
              <span className="overview-value badge" style={{ marginTop: '0.5rem', display: 'inline-block' }}>
                {user.user_type}
              </span>
            </div>
          </div>

          <div className="top-row-divider" style={{ margin: '2rem 0' }}></div>

          <h3 className="section-title">Personal Details</h3>
          <form className="profile-form" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))' }}>
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>First Name</label>
              <input 
                type="text" 
                className="form-input" 
                defaultValue="Fintech" 
                disabled 
                style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
              />
            </div>
            
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Last Name</label>
              <input 
                type="text" 
                className="form-input" 
                defaultValue="User" 
                disabled 
                style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Email Address</label>
              <input 
                type="email" 
                className="form-input" 
                defaultValue={user.email} 
                disabled 
                style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Phone Number</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="+1 (555) 000-0000" 
                disabled 
                style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
              />
            </div>
          </form>

          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button 
              className="btn-primary" 
              disabled 
              style={{ padding: '0.75rem 1.5rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', opacity: '0.7', cursor: 'not-allowed' }}
            >
              Update Profile (Coming Soon)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
