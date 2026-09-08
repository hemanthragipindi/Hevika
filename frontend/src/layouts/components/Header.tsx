import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { NotificationBell } from '../../components/notifications/NotificationBell';
import { useBorrowerJourney } from '../../hooks/api/useBorrowerJourney';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreditOpen, setIsCreditOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const profileRef = useRef<HTMLDivElement>(null);
  const creditRef = useRef<HTMLDivElement>(null);

  const { journeyData, isLoading } = useBorrowerJourney();
  const { credit } = journeyData || {};

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (creditRef.current && !creditRef.current.contains(event.target as Node)) {
        setIsCreditOpen(false);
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

  const displayName = user?.first_name 
    ? `${user.first_name} ${user.last_name || ''}`.trim() 
    : (user?.email?.split('@')[0] || 'User');
  const isBorrower = user?.user_type === 'BORROWER';

  const renderCreditContent = () => {
    if (!isBorrower || isLoading) return null;

    if (credit?.status === 'SUSPENDED') {
      return (
        <div className="credit-pill" style={{ padding: '0.5rem 1rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Credit</span>
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--error)' }}>Suspended</span>
        </div>
      );
    }

    if (credit?.status === 'ACTIVE') {
      const available = Number(credit.available_credit);
      const limit = Number(credit.approved_limit);
      const used = Number(credit.outstanding_exposure);
      return (
        <div className="credit-pill-container" ref={creditRef} style={{ position: 'relative' }}>
          <button 
            className="credit-pill"
            onClick={() => setIsCreditOpen(!isCreditOpen)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              padding: '0.25rem 0.75rem',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Available Credit</span>
            <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              ₹{available.toLocaleString()}
            </span>
          </button>

          {isCreditOpen && (
            <div 
              className="credit-popover card" 
              style={{
                position: 'absolute',
                top: '110%',
                right: 0,
                width: '240px',
                zIndex: 100,
                padding: '1rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>Credit Overview</h4>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Approved Limit</span>
                <span style={{ fontWeight: 500 }}>₹{limit.toLocaleString()}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Used Credit</span>
                <span style={{ fontWeight: 500 }}>₹{used.toLocaleString()}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '0.85rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Available Credit</span>
                <span style={{ fontWeight: 700, color: 'var(--success)' }}>₹{available.toLocaleString()}</span>
              </div>

              <button 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '0.5rem', fontSize: '0.85rem' }}
                onClick={() => {
                  setIsCreditOpen(false);
                  navigate('/dashboard');
                }}
              >
                View Details
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="credit-pill" style={{ padding: '0.5rem 1rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Credit Limit</span>
        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>Pending</span>
      </div>
    );
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <button className="hamburger-btn" onClick={onMenuClick}>
          ☰
        </button>
        <span className="mobile-header-title">Hevika</span>
      </div>

      <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        
        {renderCreditContent()}

        <div className="header-notification-bell">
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
