import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { NotificationBell } from '../../components/notifications/NotificationBell';

interface AdminHeaderProps {
  onMenuClick: () => void;
}

export const AdminHeader = ({ onMenuClick }: AdminHeaderProps) => {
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
    navigate('/admin/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'A';
    return name.charAt(0).toUpperCase();
  };

  const displayName = user?.email?.split('@')[0] || 'Admin';

  return (
    <header className="app-header" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="header-left">
        <button className="hamburger-btn" onClick={onMenuClick}>
          ☰
        </button>
        <span className="mobile-header-title">Hevika Admin</span>
      </div>

      <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        
        <div className="mobile-notification-bell">
          <NotificationBell />
        </div>

        <div className="profile-menu" ref={profileRef}>
          <button 
            className="profile-trigger"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '20px', padding: '0.25rem 0.75rem' }}
          >
            <div className="avatar" style={{ background: 'var(--primary)' }}>
              {getInitials(displayName)}
            </div>
            <span className="profile-name">{displayName}</span>
            <span className="profile-arrow">▼</span>
          </button>

          {isProfileOpen && (
            <div className="profile-dropdown">
              <button className="dropdown-item" onClick={() => { setIsProfileOpen(false); navigate('/admin/settings'); }}>Settings</button>
              <button className="dropdown-item logout" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
