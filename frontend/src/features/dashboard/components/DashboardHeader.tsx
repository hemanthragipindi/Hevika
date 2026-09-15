import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { Bell, ChevronDown, Menu } from 'lucide-react';
import '../styles/dashboard.css';

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

export const DashboardHeader = ({ onMenuClick }: DashboardHeaderProps) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  };

  // The email is used as a fallback for name if user does not have firstName in current type
  const displayName = user?.email?.split('@')[0] || 'User';

  return (
    <header className="dashboard-header">
      <div className="header-left" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button className="hamburger-btn" onClick={onMenuClick}>
          <Menu size={20} aria-hidden="true" />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="/fevicon1.png" alt="Logo" style={{ height: '28px', width: '28px', borderRadius: '6px' }} />
          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }} className="mobile-only-logo">FinDash</span>
        </div>
      </div>

      <div className="header-right">
        <button className="notification-btn" aria-label="Notifications">
          <Bell size={20} aria-hidden="true" />
          <span className="notification-badge"></span>
        </button>

        <div className="profile-menu" ref={profileRef}>
          <button 
            className="profile-trigger"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
          >
            <div className="avatar">
              {getInitials(displayName)}
            </div>
            <span className="profile-name">{displayName}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>

          {isProfileOpen && (
            <div className="profile-dropdown">
              <button className="dropdown-item" onClick={() => { setIsProfileOpen(false); navigate('/profile'); }}>My Profile</button>
              <button className="dropdown-item" onClick={() => { setIsProfileOpen(false); navigate('/settings'); }}>Settings</button>
              <button className="dropdown-item logout" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
