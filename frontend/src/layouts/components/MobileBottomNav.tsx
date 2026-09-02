import { NavLink } from 'react-router-dom';
import { Home, CreditCard, ArrowDownCircle, List, User } from 'lucide-react';

export const MobileBottomNav = () => {
  return (
    <nav className="mobile-bottom-nav">
      <NavLink 
        to="/dashboard" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        end
      >
        <span className="bottom-nav-icon"><Home size={20} /></span>
        <span className="bottom-nav-label">Home</span>
      </NavLink>
      <NavLink 
        to="/credit" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon"><CreditCard size={20} /></span>
        <span className="bottom-nav-label">Credit</span>
      </NavLink>
      <NavLink 
        to="/wallet/withdraw" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon"><ArrowDownCircle size={20} /></span>
        <span className="bottom-nav-label">Withdraw</span>
      </NavLink>
      <NavLink 
        to="/wallet/transactions" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon"><List size={20} /></span>
        <span className="bottom-nav-label">Activity</span>
      </NavLink>
      <NavLink 
        to="/account" 
        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
      >
        <span className="bottom-nav-icon"><User size={20} /></span>
        <span className="bottom-nav-label">Profile</span>
      </NavLink>
    </nav>
  );
};
