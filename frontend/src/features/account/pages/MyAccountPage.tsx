import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import '../styles/account.css';

export const MyAccountPage: React.FC = () => {
  const { user, logout } = useAuthStore();

  if (!user) return null;

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>My Account</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Manage your profile, security and preferences</p>
      </div>

      <div className="grid-responsive" style={{ gridTemplateColumns: '1fr' }}>
        {/* Top Row: Profile & Overview */}
        <div className="card">
          <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '2rem' }}>
            <div className="stack-v">
              <h2 className="section-subtitle">Profile</h2>
              <div className="stack-h" style={{ alignItems: 'center' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(59, 130, 246, 0.4)', fontSize: '2rem' }}>
                  <span>👤</span>
                </div>
                <div className="stack-v" style={{ gap: '6px' }}>
                  <div className="stack-v" style={{ gap: '2px' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>{user.email}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontFamily: 'monospace', margin: 0 }}>ID: {user.id.substring(0, 8)}...</p>
                  </div>
                  <Link to="/kyc" className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem', width: 'fit-content' }}>
                    Complete KYC
                  </Link>
                </div>
              </div>
            </div>

            <div className="stack-v">
              <h2 className="section-subtitle">Account Overview</h2>
              <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem' }}>
                <div className="stack-v" style={{ gap: '0.25rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>User Type</span>
                  <span className="status-badge badge-neutral" style={{ width: 'fit-content' }}>{user.user_type}</span>
                </div>
                <div className="stack-v" style={{ gap: '0.25rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Status</span>
                  <span className="status-badge badge-success" style={{ width: 'fit-content' }}>Active</span>
                </div>
                <div className="stack-v" style={{ gap: '0.25rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Roles</span>
                  <span className="stack-h" style={{ gap: '4px', flexWrap: 'wrap' }}>
                    {user.roles.map(role => (
                      <span key={role} className="status-badge badge-info">{role}</span>
                    ))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-responsive">
          {/* Security Column */}
          <div className="card stack-v grid-col-6">
            <h2 className="section-subtitle">Security</h2>
            
            <div className="stack-v">
              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', opacity: 0.7, flexWrap: 'wrap' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Change Password</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Update your login password</p>
                </div>
                <div className="status-badge badge-neutral">Coming Soon</div>
              </div>

              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', opacity: 0.7, flexWrap: 'wrap' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Two-Factor Authentication</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Add an additional layer of security</p>
                </div>
                <div className="status-badge badge-neutral">Coming Soon</div>
              </div>

              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', opacity: 0.7, flexWrap: 'wrap' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Active Sessions</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Manage devices currently logged in</p>
                </div>
                <div className="status-badge badge-neutral">Coming Soon</div>
              </div>
            </div>
          </div>

          {/* Preferences Column */}
          <div className="card stack-v grid-col-6">
            <h2 className="section-subtitle">Preferences</h2>
            
            <div className="stack-v">
              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Transaction Notifications</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Receive alerts for account activity</p>
                </div>
                <div className="toggle-switch active">
                  <div className="toggle-knob"></div>
                </div>
              </div>

              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Email Notifications</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Receive marketing and product updates</p>
                </div>
                <div className="toggle-switch active">
                  <div className="toggle-knob"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card stack-v" style={{ borderColor: 'rgba(239, 68, 68, 0.2)' }}>
          <h2 className="section-subtitle" style={{ color: 'var(--error)' }}>Account Actions</h2>
          
          <div className="stack-h stack-responsive">
            <button className="btn btn-secondary" onClick={logout}>
              Log Out
            </button>
            <button className="btn btn-secondary" style={{ color: 'var(--error)', borderColor: 'rgba(239, 68, 68, 0.3)', opacity: 0.7, cursor: 'not-allowed' }} disabled>
              Close Account <span className="status-badge badge-neutral" style={{ padding: '2px 6px', fontSize: '0.75rem', marginLeft: '8px' }}>Coming Soon</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
