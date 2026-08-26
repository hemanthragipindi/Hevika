import React, { useState } from 'react';
import '../styles/settings.css';

type TabType = 'general' | 'notifications' | 'security' | 'appearance';

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(false);

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1 className="settings-title">Settings</h1>
        <p className="settings-subtitle">Manage your application preferences and configurations.</p>
      </div>

      <div className="settings-container">
        {/* Sidebar Navigation */}
        <div className="settings-sidebar">
          <button 
            className={`settings-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <span className="settings-tab-icon">⚙️</span>
            General
          </button>
          <button 
            className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <span className="settings-tab-icon">🔔</span>
            Notifications
          </button>
          <button 
            className={`settings-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <span className="settings-tab-icon">🛡️</span>
            Security
          </button>
          <button 
            className={`settings-tab ${activeTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setActiveTab('appearance')}
          >
            <span className="settings-tab-icon">✨</span>
            Appearance
          </button>
        </div>

        {/* Content Area */}
        <div className="settings-content">
          
          {activeTab === 'general' && (
            <div className="settings-section">
              <h2 className="settings-section-title">General Settings</h2>
              
              <div className="settings-card glass">
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Language</h4>
                    <p>Select your preferred language for the dashboard.</p>
                  </div>
                  <div className="settings-action">
                    <select className="settings-select" defaultValue="en">
                      <option value="en">English (US)</option>
                      <option value="es">Español</option>
                      <option value="fr">Français</option>
                    </select>
                  </div>
                </div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Timezone</h4>
                    <p>Set your local timezone for transaction timestamps.</p>
                  </div>
                  <div className="settings-action">
                    <select className="settings-select" defaultValue="est">
                      <option value="est">Eastern Time (EST)</option>
                      <option value="pst">Pacific Time (PST)</option>
                      <option value="utc">UTC</option>
                    </select>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Primary Currency</h4>
                    <p>Select the default currency for your wallet and loans.</p>
                  </div>
                  <div className="settings-action">
                    <select className="settings-select" defaultValue="usd">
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
            <div className="settings-section">
              <h2 className="settings-section-title">Notification Preferences</h2>
              
              <div className="settings-card glass">
                <div className="settings-group-title">Alert Channels</div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Email Notifications</h4>
                    <p>Receive loan updates and account summaries via email.</p>
                  </div>
                  <div className="settings-action">
                    <div 
                      className={`toggle-switch ${emailNotifs ? 'active' : ''}`}
                      onClick={() => setEmailNotifs(!emailNotifs)}
                    >
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Push Notifications</h4>
                    <p>Receive real-time alerts in your browser.</p>
                  </div>
                  <div className="settings-action">
                    <div 
                      className={`toggle-switch ${pushNotifs ? 'active' : ''}`}
                      onClick={() => setPushNotifs(!pushNotifs)}
                    >
                      <div className="toggle-knob"></div>
                    </div>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-info">
                    <h4>SMS Alerts</h4>
                    <p>Get text messages for critical security events.</p>
                  </div>
                  <div className="settings-action">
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
            <div className="settings-section">
              <h2 className="settings-section-title">Security & Privacy</h2>
              
              <div className="settings-card glass">
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Change Password</h4>
                    <p>Update your password to keep your account secure.</p>
                  </div>
                  <div className="settings-action">
                    <button className="settings-btn">Update</button>
                  </div>
                </div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Two-Factor Authentication (2FA)</h4>
                    <p>Protect your account with an extra layer of security.</p>
                  </div>
                  <div className="settings-action">
                    <button className="settings-btn primary">Enable</button>
                  </div>
                </div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Active Sessions</h4>
                    <p>Review and revoke access from unrecognized devices.</p>
                  </div>
                  <div className="settings-action">
                    <button className="settings-btn">Manage</button>
                  </div>
                </div>
              </div>

              <div className="settings-card glass" style={{ borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                <div className="settings-row">
                  <div className="settings-info">
                    <h4 style={{ color: '#ef4444' }}>Delete Account</h4>
                    <p>Permanently delete your account and all associated data.</p>
                  </div>
                  <div className="settings-action">
                    <button className="settings-btn danger">Delete</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="settings-section">
              <h2 className="settings-section-title">Appearance</h2>
              
              <div className="settings-card glass">
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Theme</h4>
                    <p>Choose the visual style of your dashboard.</p>
                  </div>
                  <div className="settings-action">
                    <select className="settings-select" defaultValue="dark">
                      <option value="system">System Default</option>
                      <option value="dark">Dark Mode</option>
                      <option value="light">Light Mode</option>
                    </select>
                  </div>
                </div>
                
                <div className="settings-row">
                  <div className="settings-info">
                    <h4>Compact Mode</h4>
                    <p>Reduce padding and spacing to see more content on screen.</p>
                  </div>
                  <div className="settings-action">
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
    </div>
  );
};
