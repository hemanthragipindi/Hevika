import { NavLink } from 'react-router-dom';

export const MobileBottomNav = () => {
  return (
    <nav className="mobile-bottom-nav">
      <NavLink 
        to="/dashboard" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        end
      >
        <span className="bottom-nav-icon">🏠</span>
        <span className="bottom-nav-label">Home</span>
      </NavLink>
      <NavLink 
        to="/wallet" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon">💳</span>
        <span className="bottom-nav-label">Wallet</span>
      </NavLink>
      <NavLink 
        to="/loans" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon">📋</span>
        <span className="bottom-nav-label">Loans</span>
      </NavLink>
      <NavLink 
        to="/account" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon">👤</span>
        <span className="bottom-nav-label">Account</span>
      </NavLink>
    </nav>
  );
};
