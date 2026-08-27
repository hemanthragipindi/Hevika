import React, { useState } from 'react';
import '../styles/settings.css';

import { usePushNotifications } from '../../../hooks/usePushNotifications';

type TabType = 'general' | 'notifications' | 'security' | 'appearance';

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(false);
  
  const { isSupported, permissionStatus, isRegistered, requestPermissionAndRegister, disablePushNotifications } = usePushNotifications();
  
  const handlePushToggle = () => {
    if (isRegistered) {
      disablePushNotifications();
    } else {
      requestPermissionAndRegister();
    }
  };

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Manage your application preferences and configurations.</p>
      </div>

      <div className="grid-responsive" style={{ gridTemplateColumns: '1fr', gap: '2rem', alignItems: 'start' }}>
        {/* Sidebar Navigation */}
        <div className="stack-v settings-sidebar-wrapper" style={{ gap: '0.5rem', width: '100%', maxWidth: '250px' }}>
          <button 
            className={`settings-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'general' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'general' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <span style={{ fontSize: '1.25rem' }}>⚙️</span>
            General
          </button>
          <button 
            className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'notifications' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'notifications' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <span style={{ fontSize: '1.25rem' }}>🔔</span>
            Notifications
          </button>
          <button 
            className={`settings-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'security' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'security' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <span style={{ fontSize: '1.25rem' }}>🛡️</span>
            Security
          </button>
          <button 
            className={`settings-tab ${activeTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setActiveTab('appearance')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'appearance' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'appearance' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <span style={{ fontSize: '1.25rem' }}>✨</span>
            Appearance
          </button>
        </div>

        {/* Content Area */}
        <div style={{ flexGrow: 1, minWidth: 0 }}>
          
          {activeTab === 'general' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', margin: 0 }}>General Settings</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Language</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Select your preferred language for the dashboard.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="en" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
                      <option value="en">English (US)</option>
                      <option value="es">Español</option>
                      <option value="fr">Français</option>
                    </select>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Timezone</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Set your local timezone for transaction timestamps.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="est" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
                      <option value="est">Eastern Time (EST)</option>
                      <option value="pst">Pacific Time (PST)</option>
                      <option value="utc">UTC</option>
                    </select>
                  </div>
                </div>

                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Primary Currency</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Select the default currency for your wallet and loans.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="usd" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
                      <option value="usd">USD ($)</option>
                      <option value="eur">EUR (€)</option>
                      <option value="gbp">GBP (£)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', margin: 0 }}>Notification Preferences</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>Alert Channels</h3>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Email Notifications</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Receive loan updates and account summaries via email.</p>
                  </div>
                  <div>
                    <div 
                      className={`toggle-switch ${emailNotifs ? 'active' : ''}`}
                      onClick={() => setEmailNotifs(!emailNotifs)}
                    >
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Push Notifications</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Receive real-time alerts in your browser.</p>
                    {!isSupported && <p style={{color: 'orange', fontSize: '0.8rem', marginTop: '4px'}}>Not supported in this browser.</p>}
                    {isSupported && permissionStatus === 'denied' && <p style={{color: 'red', fontSize: '0.8rem', marginTop: '4px'}}>Permission denied. Please enable in browser settings.</p>}
                  </div>
                  <div>
                    <div 
                      className={`toggle-switch ${isRegistered ? 'active' : ''} ${!isSupported || permissionStatus === 'denied' ? 'disabled' : ''}`}
                      onClick={() => {
                        if (isSupported && permissionStatus !== 'denied') {
                          handlePushToggle();
                        }
                      }}
                      style={{ opacity: (!isSupported || permissionStatus === 'denied') ? 0.5 : 1, cursor: (!isSupported || permissionStatus === 'denied') ? 'not-allowed' : 'pointer' }}
                    >
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>

                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>SMS Alerts</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Get text messages for critical security events.</p>
                  </div>
                  <div>
                    <div 
                      className={`toggle-switch ${smsNotifs ? 'active' : ''}`}
                      onClick={() => setSmsNotifs(!smsNotifs)}
                    >
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', margin: 0 }}>Security & Privacy</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Change Password</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Update your password to keep your account secure.</p>
                  </div>
                  <div>
                    <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>Update</button>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Two-Factor Authentication (2FA)</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Protect your account with an extra layer of security.</p>
                  </div>
                  <div>
                    <button className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Enable</button>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Active Sessions</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Review and revoke access from unrecognized devices.</p>
                  </div>
                  <div>
                    <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>Manage</button>
                  </div>
                </div>
              </div>

              <div className="card stack-v" style={{ borderColor: 'rgba(239, 68, 68, 0.2)', gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--error)', fontSize: '1rem', fontWeight: 500 }}>Delete Account</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Permanently delete your account and all associated data.</p>
                  </div>
                  <div>
                    <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', color: 'var(--error)', borderColor: 'rgba(239, 68, 68, 0.3)' }}>Delete</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', margin: 0 }}>Appearance</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Theme</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Choose the visual style of your dashboard.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="dark" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
                      <option value="system">System Default</option>
                      <option value="dark">Dark Mode</option>
                      <option value="light">Light Mode</option>
                    </select>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Compact Mode</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Reduce padding and spacing to see more content on screen.</p>
                  </div>
                  <div>
                    <div className="toggle-switch">
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
      <style>{`
        @media (min-width: 768px) {
          .grid-responsive {
            grid-template-columns: 250px 1fr !important;
          }
          .settings-sidebar-wrapper {
            position: sticky;
            top: 2rem;
          }
        }
        @media (max-width: 767px) {
          .settings-sidebar-wrapper {
            flex-direction: row;
            overflow-x: auto;
            max-width: 100% !important;
          }
          .settings-sidebar-wrapper::-webkit-scrollbar {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};
