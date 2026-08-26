import React from 'react';
import { useAuthStore } from '../../../store/authStore';
import '../styles/account.css';

export const MyAccountPage: React.FC = () => {
  const { user, logout } = useAuthStore();

  if (!user) return null;

  return (
    <div className="account-page">
      <div className="account-header">
        <h1 className="account-title">My Account</h1>
        <p className="account-subtitle">Manage your profile, security and preferences</p>
      </div>

      <div className="account-grid">
        {/* Top Row: Profile & Overview */}
        <div className="account-section glass top-row-section">
          <div className="top-row-grid">
            <div className="top-row-col">
              <h2 className="section-title">Profile</h2>
              <div className="profile-info">
                <div className="profile-avatar">
                  <span className="avatar-icon">👤</span>
                </div>
                <div className="profile-details">
                  <h3 className="profile-email">{user.email}</h3>
                  <p className="profile-id">ID: {user.id.substring(0, 8)}...</p>
                </div>
              </div>
            </div>

            <div className="top-row-divider"></div>

            <div className="top-row-col">
              <h2 className="section-title">Account Overview</h2>
              <div className="overview-list">
                <div className="overview-item">
                  <span className="overview-label">User Type</span>
                  <span className="overview-value badge">{user.user_type}</span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">Status</span>
                  <span className="overview-value badge-success">Active</span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">Roles</span>
                  <span className="overview-value">
                    {user.roles.map(role => (
                      <span key={role} className="role-badge">{role}</span>
                    ))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Security Column */}
        <div className="account-section glass">
          <h2 className="section-title">Security</h2>
          
          <div className="action-list">
            <div className="action-item disabled">
              <div className="action-content">
                <h4 className="action-title">Change Password</h4>
                <p className="action-desc">Update your login password</p>
              </div>
              <div className="action-status badge-neutral">Coming Soon</div>
            </div>

            <div className="action-item disabled">
              <div className="action-content">
                <h4 className="action-title">Two-Factor Authentication</h4>
                <p className="action-desc">Add an additional layer of security</p>
              </div>
              <div className="action-status badge-neutral">Coming Soon</div>
            </div>

            <div className="action-item disabled">
              <div className="action-content">
                <h4 className="action-title">Active Sessions</h4>
                <p className="action-desc">Manage devices currently logged in</p>
              </div>
              <div className="action-status badge-neutral">Coming Soon</div>
            </div>
          </div>
        </div>

        {/* Preferences Column */}
        <div className="account-section glass">
          <h2 className="section-title">Preferences</h2>
          
          <div className="action-list">
            <div className="action-item">
              <div className="action-content">
                <h4 className="action-title">Transaction Notifications</h4>
                <p className="action-desc">Receive alerts for account activity</p>
              </div>
              <div className="toggle-switch active">
                <div className="toggle-knob"></div>
              </div>
            </div>

            <div className="action-item">
              <div className="action-content">
                <h4 className="action-title">Email Notifications</h4>
                <p className="action-desc">Receive marketing and product updates</p>
              </div>
              <div className="toggle-switch active">
                <div className="toggle-knob"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="account-section glass danger-zone">
          <h2 className="section-title text-danger">Account Actions</h2>
          
          <div className="action-list account-actions-list">
            <button className="btn-logout" onClick={logout}>
              Log Out
            </button>
            <button className="btn-close disabled" disabled>
              Close Account <span className="badge-neutral-small">Coming Soon</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
