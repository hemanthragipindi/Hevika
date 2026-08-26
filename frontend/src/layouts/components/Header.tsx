import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { NotificationBell } from '../../components/notifications/NotificationBell';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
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

  const displayName = user?.email?.split('@')[0] || 'User';

  return (
    <header className="app-header">
      <div className="header-left">
        <button className="hamburger-btn" onClick={onMenuClick}>
          ☰
        </button>
        <span className="mobile-header-title">Hevika</span>
      </div>

      <div className="header-right">
        <div className="mobile-notification-bell">
          <NotificationBell />
        </div>

        <div className="profile-menu" ref={profileRef}>
          <button 
            className="profile-trigger"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
          >
            <div className="avatar">
              {getInitials(displayName)}
            </div>
            <span className="profile-name">{displayName}</span>
            <span className="profile-arrow">▼</span>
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
