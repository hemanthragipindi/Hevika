import React, { useState, useEffect } from 'react';
import '../styles/settings.css';

import { usePushNotifications } from '../../../hooks/usePushNotifications';
import { userApi, UserProfileUpdate } from '../../../services/userApi';
import { authService } from '../../../services/auth';
import { InputField } from '../../../components/ui/InputField';
import { Bell, Palette, Settings, Shield, User } from 'lucide-react';

type TabType = 'profile' | 'general' | 'notifications' | 'security' | 'appearance';

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(false);
  
  // Profile State
  const [profileData, setProfileData] = useState<UserProfileUpdate>({
    first_name: '',
    middle_name: '',
    last_name: '',
    dob: '',
    gender: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const { isSupported, permissionStatus, isRegistered, requestPermissionAndRegister, disablePushNotifications } = usePushNotifications();

  useEffect(() => {
    if (activeTab === 'profile') {
      fetchProfile();
    }
  }, [activeTab]);

  const fetchProfile = async () => {
    try {
      setProfileLoading(true);
      const data = await userApi.getProfile();
      setProfileData({
        first_name: data.first_name || '',
        middle_name: data.middle_name || '',
        last_name: data.last_name || '',
        dob: data.dob || '',
        gender: data.gender || ''
      });
    } catch (err) {
      console.error('Failed to fetch profile', err);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileError(null);
    setProfileSuccess(false);
    try {
      // Ensure dob is formatted correctly or null if empty
      const payload = { ...profileData };
      if (!payload.dob) delete payload.dob;
      if (!payload.middle_name) delete payload.middle_name;

      await userApi.updateProfile(payload);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }

    setPasswordLoading(true);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword
      });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordSuccess(false);
        setShowPasswordForm(false);
      }, 3000);
    } catch (err: any) {
      setPasswordError(err.response?.data?.detail || 'Failed to change password');
    } finally {
      setPasswordLoading(false);
    }
  };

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
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Manage your application preferences and profile.</p>
      </div>

      <div className="grid-responsive" style={{ gridTemplateColumns: '1fr', gap: '2rem', alignItems: 'start' }}>
        {/* Sidebar Navigation */}
        <div className="stack-v settings-sidebar-wrapper" style={{ gap: '0.5rem', width: '100%', maxWidth: '250px' }}>
          <button 
            className={`settings-tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'profile' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'profile' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <User size={19} aria-hidden="true" />
            Profile
          </button>
          <button 
            className={`settings-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'general' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'general' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <Settings size={19} aria-hidden="true" />
            General
          </button>
          <button 
            className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'notifications' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'notifications' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <Bell size={19} aria-hidden="true" />
            Notifications
          </button>
          <button 
            className={`settings-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'security' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'security' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <Shield size={19} aria-hidden="true" />
            Security
          </button>
          <button 
            className={`settings-tab ${activeTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setActiveTab('appearance')}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '12px', background: activeTab === 'appearance' ? 'var(--bg-secondary)' : 'transparent', color: activeTab === 'appearance' ? 'var(--primary)' : 'var(--text-secondary)', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 500 }}
          >
            <Palette size={19} aria-hidden="true" />
            Appearance
          </button>
        </div>

        {/* Content Area */}
        <div style={{ flexGrow: 1, minWidth: 0 }}>

          {activeTab === 'profile' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ paddingBottom: '0.5rem', margin: 0 }}>My Profile</h2>
              
              <div className="card">
                {profileLoading ? (
                  <div style={{ textAlign: 'center', padding: '2rem' }}>Loading profile...</div>
                ) : (
                  <form onSubmit={handleProfileUpdate} className="stack-v" style={{ gap: '1.25rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <InputField
                        label="First Name"
                        value={profileData.first_name}
                        onChange={(e) => setProfileData({...profileData, first_name: e.target.value})}
                        required
                      />
                      <InputField
                        label="Last Name"
                        value={profileData.last_name}
                        onChange={(e) => setProfileData({...profileData, last_name: e.target.value})}
                        required
                      />
                    </div>
                    
                    <InputField
                      label="Middle Name (Optional)"
                      value={profileData.middle_name}
                      onChange={(e) => setProfileData({...profileData, middle_name: e.target.value})}
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <InputField
                        label="Date of Birth"
                        type="date"
                        value={profileData.dob}
                        onChange={(e) => setProfileData({...profileData, dob: e.target.value})}
                      />
                      
                      <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                          Gender
                        </label>
                        <select
                          value={profileData.gender}
                          onChange={(e) => setProfileData({...profileData, gender: e.target.value})}
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            background: 'var(--bg-secondary)',
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            color: 'var(--text-primary)',
                            outline: 'none',
                            transition: 'box-shadow var(--transition-fast)',
                            boxShadow: 'var(--shadow-inset)',
                            appearance: 'none'
                          }}
                        >
                          <option value="">Select Gender</option>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                    </div>

                    {profileError && (
                      <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                        {profileError}
                      </div>
                    )}

                    {profileSuccess && (
                      <div style={{ padding: '0.75rem', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                        Profile updated successfully!
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                      <button type="submit" className="btn btn-primary" disabled={profileSaving} style={{ minWidth: '120px' }}>
                        {profileSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
          
          {activeTab === 'general' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ paddingBottom: '0.5rem', margin: 0 }}>General Settings</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Language</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Select your preferred language for the dashboard.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="en" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: 'none', boxShadow: 'var(--shadow-inset)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
                      <option value="en">English (US)</option>
                      <option value="es">Español</option>
                      <option value="fr">Français</option>
                    </select>
                  </div>
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Timezone</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Set your local timezone for transaction timestamps.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="est" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: 'none', boxShadow: 'var(--shadow-inset)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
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
                    <select className="settings-select" defaultValue="usd" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: 'none', boxShadow: 'var(--shadow-inset)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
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
              <h2 className="section-subtitle" style={{ paddingBottom: '0.5rem', margin: 0 }}>Notification Preferences</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>Alert Channels</h3>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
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
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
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
              <h2 className="section-subtitle" style={{ paddingBottom: '0.5rem', margin: 0 }}>Security & Privacy</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-v" style={{ padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                      <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Change Password</h4>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Update your password to keep your account secure.</p>
                    </div>
                    <div>
                      <button 
                        className={`btn ${showPasswordForm ? 'btn-secondary' : 'btn-primary'}`} 
                        style={{ padding: '0.5rem 1rem' }}
                        onClick={() => setShowPasswordForm(!showPasswordForm)}
                      >
                        {showPasswordForm ? 'Cancel' : 'Update'}
                      </button>
                    </div>
                  </div>

                  {showPasswordForm && (
                    <form onSubmit={handlePasswordSubmit} className="stack-v" style={{ marginTop: '1.5rem', gap: '1rem', padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-inset)' }}>
                      <InputField
                        label="Current Password"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                      />
                      <InputField
                        label="New Password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                      <InputField
                        label="Confirm New Password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />

                      {passwordError && (
                        <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                          {passwordError}
                        </div>
                      )}

                      {passwordSuccess && (
                        <div style={{ padding: '0.75rem', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                          Password changed successfully!
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                        <button type="submit" className="btn btn-primary" disabled={passwordLoading} style={{ minWidth: '120px' }}>
                          {passwordLoading ? 'Saving...' : 'Save Password'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
                
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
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

              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--error)', fontSize: '1rem', fontWeight: 500 }}>Delete Account</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Permanently delete your account and all associated data.</p>
                  </div>
                  <div>
                    <button className="btn" style={{ padding: '0.5rem 1rem', color: 'var(--error)' }}>Delete</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="stack-v" style={{ gap: '1.5rem' }}>
              <h2 className="section-subtitle" style={{ paddingBottom: '0.5rem', margin: 0 }}>Appearance</h2>
              
              <div className="card stack-v" style={{ gap: '0' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                  <div className="stack-v" style={{ gap: '0.25rem', flexGrow: 1, paddingRight: '2rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 500 }}>Theme</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Choose the visual style of your dashboard.</p>
                  </div>
                  <div>
                    <select className="settings-select" defaultValue="dark" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: 'none', boxShadow: 'var(--shadow-inset)', padding: '0.5rem 1rem', borderRadius: '6px', outline: 'none' }}>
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
