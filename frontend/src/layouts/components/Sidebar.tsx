import { NavLink } from 'react-router-dom';
import { Home, CreditCard, ArrowDownCircle, List, User, MessageCircle } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const Sidebar = ({ isOpen, setIsOpen }: SidebarProps) => {
  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      <div 
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`} 
        onClick={closeSidebar}
      />
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/fevicon1.png" alt="Logo" style={{ height: '32px', width: '32px', borderRadius: '8px' }} />
            <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>Hevika</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <NavLink 
            to="/dashboard" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
            end
          >
            <Home size={18} /> Home
          </NavLink>
          <NavLink 
            to="/credit" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <CreditCard size={18} /> Credit
          </NavLink>
          <NavLink 
            to="/wallet/withdraw" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ArrowDownCircle size={18} /> Withdraw
          </NavLink>
          <NavLink 
            to="/wallet/transactions" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <List size={18} /> Transactions
          </NavLink>
          <NavLink 
            to="/account" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <User size={18} /> Profile
          </NavLink>
          <NavLink 
            to="/support" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <MessageCircle size={18} /> Contact Us
          </NavLink>
        </nav>
      </aside>
    </>
  );
};
