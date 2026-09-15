import React from 'react';
import { fcmService } from '../../../services/fcm';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { authService, Session } from '../../../services/auth';
import { InputField } from '../../../components/ui/InputField';
import { AlertTriangle, CheckCircle, ClipboardList, Clock, FileText, Laptop, Monitor, Search, Smartphone, User, XCircle } from 'lucide-react';
import '../styles/account.css';

export const MyAccountPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  
  // Password State
  const [showPasswordForm, setShowPasswordForm] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [passwordLoading, setPasswordLoading] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = React.useState(false);

  // 2FA State
  const [show2FAForm, setShow2FAForm] = React.useState(false);
  const [twoFAUri, setTwoFAUri] = React.useState<string | null>(null);
  const [twoFACode, setTwoFACode] = React.useState('');
  const [twoFAError, setTwoFAError] = React.useState<string | null>(null);
  const [twoFALoading, setTwoFALoading] = React.useState(false);
  const [twoFASuccess, setTwoFASuccess] = React.useState(false);

  // Sessions State
  const [sessions, setSessions] = React.useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = React.useState(false);
  const [sessionsError, setSessionsError] = React.useState<string | null>(null);
  const [showSessions, setShowSessions] = React.useState(false);
  const [revokingJti, setRevokingJti] = React.useState<string | null>(null);

  // Push Notification State
  const [pushEnabled, setPushEnabled] = React.useState(Notification.permission === 'granted');
  const [pushLoading, setPushLoading] = React.useState(false);

  const handleEnablePush = async () => {
    setPushLoading(true);
    try {
      const token = await fcmService.registerToken();
      if (token) {
        setPushEnabled(true);
      }
    } catch (err) {
      console.error("Failed to enable push", err);
    } finally {
      setPushLoading(false);
    }
  };

  const loadSessions = async () => {
    if (showSessions) { setShowSessions(false); return; }
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const data = await authService.getSessions();
      setSessions(data);
      setShowSessions(true);
    } catch (err: any) {
      setSessionsError(err.response?.data?.detail || 'Failed to load sessions');
      setShowSessions(true);
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleRevokeSession = async (jti: string) => {
    setRevokingJti(jti);
    try {
      await authService.revokeSession(jti);
      setSessions(prev => prev.filter(s => s.jti !== jti));
    } catch (err: any) {
      setSessionsError(err.response?.data?.detail || 'Failed to revoke session');
    } finally {
      setRevokingJti(null);
    }
  };

  const getDeviceIcon = (userAgent: string | null) => {
    if (!userAgent) return Monitor;
    if (/mobile|android|iphone/i.test(userAgent)) return Smartphone;
    if (/ipad|tablet/i.test(userAgent)) return Smartphone;
    return Laptop;
  };

  const getDeviceText = (userAgent: string | null): string => {
    if (!userAgent) return 'Desktop Browser';
    if (/mobile|android|iphone/i.test(userAgent)) return 'Mobile Device';
    if (/ipad|tablet/i.test(userAgent)) return 'Tablet';
    return 'Desktop Browser';
  };

  const getBrowserLabel = (userAgent: string | null): string => {
    if (!userAgent) return 'Unknown Browser';
    if (/chrome/i.test(userAgent) && !/edg/i.test(userAgent)) return 'Chrome';
    if (/firefox/i.test(userAgent)) return 'Firefox';
    if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) return 'Safari';
    if (/edg/i.test(userAgent)) return 'Edge';
    if (/opera|opr/i.test(userAgent)) return 'Opera';
    return 'Unknown Browser';
  };

  const handleSetup2FA = async () => {
    if (show2FAForm) {
      setShow2FAForm(false);
      return;
    }
    setTwoFALoading(true);
    setTwoFAError(null);
    try {
      const res = await authService.setup2FA();
      setTwoFAUri(res.provisioning_uri);
      setShow2FAForm(true);
    } catch (err: any) {
      setTwoFAError(err.response?.data?.detail || 'Failed to setup 2FA. Maybe it is already enabled?');
      setShow2FAForm(true); // show form to display error
    } finally {
      setTwoFALoading(false);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFAError(null);
    setTwoFALoading(true);
    try {
      await authService.enable2FA({ code: twoFACode });
      setTwoFASuccess(true);
      setTimeout(() => {
        setTwoFASuccess(false);
        setShow2FAForm(false);
      }, 3000);
    } catch (err: any) {
      setTwoFAError(err.response?.data?.detail || 'Invalid authenticator code');
    } finally {
      setTwoFALoading(false);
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
        setShowPasswordForm(false); // hide form
      }, 3000);
    } catch (err: any) {
      setPasswordError(err.response?.data?.detail || 'Failed to change password');
    } finally {
      setPasswordLoading(false);
    }
  };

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
                  <User size={32} aria-hidden="true" />
                </div>
                <div className="stack-v" style={{ gap: '6px' }}>
                  <div className="stack-v" style={{ gap: '2px' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                      {(user.first_name || user.last_name)
                        ? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim()
                        : user.email}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>{user.email}</p>
                  </div>
                  <Link to="/kyc" className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem', width: 'fit-content' }}>
                    {user.kyc_status === 'APPROVED' ? <><CheckCircle size={15} aria-hidden="true" /> KYC Verified</> : user.kyc_status === 'PENDING' ? <><Clock size={15} aria-hidden="true" /> KYC Pending</> : <><ClipboardList size={15} aria-hidden="true" /> Complete KYC</>}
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
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>KYC Status</span>
                  <span
                    className={`status-badge ${
                      user.kyc_status === 'APPROVED' ? 'badge-success'
                      : user.kyc_status === 'PENDING' ? 'badge-warning'
                      : user.kyc_status === 'REJECTED' ? 'badge-error'
                      : 'badge-neutral'
                    }`}
                    style={{ width: 'fit-content' }}
                  >
                    {user.kyc_status === 'APPROVED' ? <><CheckCircle size={14} aria-hidden="true" /> Verified</>
                      : user.kyc_status === 'PENDING' ? <><Clock size={14} aria-hidden="true" /> Pending</>
                      : user.kyc_status === 'REJECTED' ? <><XCircle size={14} aria-hidden="true" /> Rejected</>
                      : user.kyc_status === 'SUBMITTED' ? <><Search size={14} aria-hidden="true" /> Under Review</>
                      : <><AlertTriangle size={14} aria-hidden="true" /> Not Started</>}
                  </span>
                </div>
                <div className="stack-v" style={{ gap: '0.25rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Roles</span>
                  <span className="stack-h" style={{ gap: '4px', flexWrap: 'wrap' }}>
                    {user.roles && user.roles.length > 0 ? (
                      user.roles.map(role => (
                        <span key={role} className="status-badge badge-info">{role}</span>
                      ))
                    ) : (
                      <span className="status-badge badge-neutral">None</span>
                    )}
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
              <div className="stack-v" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Change Password</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Update your login password</p>
                  </div>
                  <div>
                    <button 
                      className={`btn ${showPasswordForm ? 'btn-secondary' : 'btn-primary'}`} 
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                      onClick={() => setShowPasswordForm(!showPasswordForm)}
                    >
                      {showPasswordForm ? 'Cancel' : 'Update'}
                    </button>
                  </div>
                </div>

                {showPasswordForm && (
                  <form onSubmit={handlePasswordSubmit} className="stack-v" style={{ marginTop: '1rem', gap: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-inset)' }}>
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

              <div className="stack-v" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Two-Factor Authentication</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Add an additional layer of security</p>
                  </div>
                  <div>
                    <button 
                      className={`btn ${show2FAForm ? 'btn-secondary' : 'btn-primary'}`} 
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                      onClick={handleSetup2FA}
                      disabled={twoFALoading && !show2FAForm}
                    >
                      {show2FAForm ? 'Cancel' : (twoFALoading ? 'Loading...' : 'Setup')}
                    </button>
                  </div>
                </div>

                {show2FAForm && (
                  <div className="stack-v" style={{ marginTop: '1rem', gap: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-inset)' }}>
                    {twoFAError && (
                      <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                        {twoFAError}
                      </div>
                    )}
                    
                    {!twoFASuccess && twoFAUri && (
                      <div className="stack-v" style={{ gap: '1rem', alignItems: 'center' }}>
                        <p style={{ margin: 0, textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                          1. Scan this QR code with your authenticator app (e.g. Google Authenticator, Authy).
                        </p>
                        <div style={{ padding: '1rem', background: 'white', borderRadius: '8px' }}>
                          <QRCodeSVG value={twoFAUri} size={150} />
                        </div>
                        <p style={{ margin: 0, textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                          2. Enter the 6-digit code from the app below.
                        </p>
                        <form onSubmit={handleEnable2FA} className="stack-h" style={{ width: '100%', gap: '0.5rem' }}>
                          <div style={{ flex: 1 }}>
                            <InputField
                              label=""
                              placeholder="Enter 6-digit code"
                              value={twoFACode}
                              onChange={(e) => setTwoFACode(e.target.value)}
                              required
                            />
                          </div>
                          <button type="submit" className="btn btn-primary" disabled={twoFALoading || twoFACode.length !== 6}>
                            {twoFALoading ? 'Verifying...' : 'Verify'}
                          </button>
                        </form>
                      </div>
                    )}

                    {twoFASuccess && (
                      <div style={{ padding: '0.75rem', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', textAlign: 'center' }}>
                        Two-Factor Authentication enabled successfully!
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="stack-v" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Active Sessions</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Manage devices currently logged in</p>
                  </div>
                  <button
                    className={`btn ${showSessions ? 'btn-secondary' : 'btn-primary'}`}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                    onClick={loadSessions}
                    disabled={sessionsLoading}
                  >
                    {sessionsLoading ? 'Loading...' : showSessions ? 'Hide' : 'View'}
                  </button>
                </div>

                {showSessions && (
                  <div className="stack-v" style={{ marginTop: '1rem', gap: '0.75rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-inset)' }}>
                    {sessionsError && (
                      <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                        {sessionsError}
                      </div>
                    )}
                    {sessions.length === 0 && !sessionsError && (
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center' }}>No active sessions found.</p>
                    )}
                    {sessions.map(session => (
                      <div key={session.jti} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.875rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-outset)', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '180px' }}>
                          {(() => {
                            const DeviceIcon = getDeviceIcon(session.user_agent);
                            return <DeviceIcon size={24} aria-hidden="true" />;
                          })()}
                          <div className="stack-v" style={{ gap: '2px' }}>
                            <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              {getDeviceText(session.user_agent)} · {getBrowserLabel(session.user_agent)}
                              {session.is_current && (
                                <span style={{ background: 'rgba(34,197,94,0.15)', color: 'var(--success)', fontSize: '0.7rem', fontWeight: 600, padding: '1px 8px', borderRadius: '999px', border: '1px solid rgba(34,197,94,0.3)' }}>Current</span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              {session.ip_address ? `IP: ${session.ip_address}` : 'IP: Unknown'} · {new Date(session.created_at).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        {!session.is_current && (
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', color: 'var(--error)', borderColor: 'rgba(239,68,68,0.3)', flexShrink: 0 }}
                            onClick={() => handleRevokeSession(session.jti)}
                            disabled={revokingJti === session.jti}
                          >
                            {revokingJti === session.jti ? 'Revoking...' : 'Revoke'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Preferences Column */}
          <div className="card stack-v grid-col-6">
            <h2 className="section-subtitle">Preferences</h2>
            
            <div className="stack-v">
              {/* Push Notifications */}
              <div className="stack-h" style={{ justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="stack-v" style={{ gap: '2px', minWidth: '150px' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>Push Notifications</h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Receive real-time alerts on this device</p>
                </div>
                <div>
                  <button 
                    className={`btn ${pushEnabled ? 'btn-secondary' : 'btn-primary'}`} 
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                    onClick={handleEnablePush}
                    disabled={pushEnabled || pushLoading}
                  >
                    {pushLoading ? 'Enabling...' : pushEnabled ? 'Enabled' : 'Enable'}
                  </button>
                </div>
              </div>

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
