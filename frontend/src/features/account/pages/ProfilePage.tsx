import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { userApi, UserProfileUpdate } from '../../../services/userApi';
import { InputField } from '../../../components/ui/InputField';
import { User } from 'lucide-react';
import '../styles/account.css';

export const ProfilePage: React.FC = () => {
  const { user } = useAuthStore();
  
  const [profileData, setProfileData] = useState<UserProfileUpdate>({
    first_name: '',
    middle_name: '',
    last_name: '',
    dob: '',
    gender: ''
  });
  
  const [originalData, setOriginalData] = useState<UserProfileUpdate | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await userApi.getProfile();
      const profile = {
        first_name: data.first_name || '',
        middle_name: data.middle_name || '',
        last_name: data.last_name || '',
        dob: data.dob || '',
        gender: data.gender || ''
      };
      setProfileData(profile);
      setOriginalData(profile);
    } catch (err) {
      console.error('Failed to fetch profile', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (originalData) {
      setProfileData(originalData);
    }
    setIsEditing(false);
    setError(null);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) {
      setIsEditing(true);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const payload = { ...profileData };
      if (!payload.dob) delete payload.dob;
      if (!payload.middle_name) delete payload.middle_name;

      await userApi.updateProfile(payload);
      setOriginalData({ ...profileData });
      setSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="account-page">
      <div className="account-header">
        <h1 className="account-title">My Profile</h1>
        <p className="account-subtitle">View and manage your personal information</p>
      </div>

      <div className="account-grid">
        <div className="account-section glass" style={{ border: 'none', boxShadow: 'var(--shadow-outset)', borderRadius: 'var(--radius-lg)', padding: '2rem' }}>
          <div className="profile-info" style={{ marginBottom: '2rem' }}>
            <div className="profile-avatar" style={{ width: '80px', height: '80px', fontSize: '2.5rem', background: 'var(--bg-secondary)', border: 'none', boxShadow: 'var(--shadow-outset)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
              <User className="avatar-icon" size={40} aria-hidden="true" />
            </div>
            <div className="profile-details" style={{ marginLeft: '1.5rem' }}>
              <h2 className="profile-email" style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>{user.email}</h2>
              <p className="profile-id" style={{ color: 'var(--text-secondary)' }}>User ID: {user.id}</p>
              <span className="overview-value badge" style={{ marginTop: '0.5rem', display: 'inline-block', padding: '0.25rem 0.75rem', borderRadius: '1rem', background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-outset)', fontSize: '0.75rem', fontWeight: 600 }}>
                {user.user_type}
              </span>
            </div>
          </div>

          <div className="top-row-divider" style={{ margin: '2rem 0', height: '1px', background: 'var(--border)' }}></div>

          <h3 className="section-title" style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Personal Details</h3>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>Loading profile data...</div>
          ) : (
            <form onSubmit={handleProfileUpdate} className="profile-form" style={{ display: 'grid', gap: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                <InputField 
                  label="First Name"
                  value={profileData.first_name}
                  onChange={(e) => setProfileData({...profileData, first_name: e.target.value})}
                  required
                  disabled={!isEditing}
                />
                <InputField 
                  label="Last Name"
                  value={profileData.last_name}
                  onChange={(e) => setProfileData({...profileData, last_name: e.target.value})}
                  required
                  disabled={!isEditing}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                <InputField 
                  label="Middle Name (Optional)"
                  value={profileData.middle_name}
                  onChange={(e) => setProfileData({...profileData, middle_name: e.target.value})}
                  disabled={!isEditing}
                />
                
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    Gender
                  </label>
                  <select
                    value={profileData.gender}
                    onChange={(e) => setProfileData({...profileData, gender: e.target.value})}
                    disabled={!isEditing}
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
                      appearance: 'none',
                      opacity: isEditing ? 1 : 0.7,
                      cursor: isEditing ? 'auto' : 'not-allowed'
                    }}
                  >
                    <option value="">Select Gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                <InputField 
                  label="Date of Birth"
                  type="date"
                  value={profileData.dob}
                  onChange={(e) => setProfileData({...profileData, dob: e.target.value})}
                  disabled={!isEditing}
                />
                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Email Address (Read-only)</label>
                  <input 
                    type="email" 
                    value={user.email} 
                    disabled 
                    style={{ 
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: 'var(--bg-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-secondary)',
                      boxShadow: 'var(--shadow-inset)',
                      opacity: 0.7
                    }}
                  />
                </div>
              </div>

              {error && (
                <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                  {error}
                </div>
              )}

              {success && (
                <div style={{ padding: '1rem', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                  Profile updated successfully!
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                {isEditing && (
                  <button 
                    type="button"
                    onClick={handleCancel}
                    disabled={saving}
                    style={{ 
                      padding: '0.75rem 1.5rem', 
                      background: 'transparent', 
                      color: 'var(--text-secondary)', 
                      border: 'none', 
                      borderRadius: 'var(--radius-md)', 
                      cursor: saving ? 'not-allowed' : 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Cancel
                  </button>
                )}
                
                <button 
                  type="submit"
                  disabled={saving}
                  style={{ 
                    padding: '0.75rem 1.5rem', 
                    background: 'var(--bg-secondary)', 
                    color: 'var(--primary)', 
                    border: 'none', 
                    borderRadius: 'var(--radius-md)', 
                    boxShadow: saving ? 'var(--shadow-inset)' : 'var(--shadow-outset)',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    transition: 'all 0.2s ease'
                  }}
                  onMouseDown={(e) => { if (!saving) e.currentTarget.style.boxShadow = 'var(--shadow-inset)'; }}
                  onMouseUp={(e) => { if (!saving) e.currentTarget.style.boxShadow = 'var(--shadow-outset)'; }}
                  onMouseLeave={(e) => { if (!saving) e.currentTarget.style.boxShadow = 'var(--shadow-outset)'; }}
                >
                  {saving ? 'Saving...' : (isEditing ? 'Save Changes' : 'Edit Profile')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

