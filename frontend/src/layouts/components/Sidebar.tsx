import { NavLink } from 'react-router-dom';
import { NotificationBell } from '../../components/notifications/NotificationBell';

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
          <div className="desktop-notification-bell">
            <NotificationBell />
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <NavLink 
            to="/dashboard" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
            end
          >
            📊 Dashboard
          </NavLink>
          <NavLink 
            to="/account" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            💳 My Account
          </NavLink>
          <NavLink 
            to="/loans" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            📄 Loans
          </NavLink>
          <NavLink 
            to="/wallet" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
            end
          >
            💰 Wallet
          </NavLink>
          <NavLink 
            to="/wallet/transactions" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            🔁 Transactions
          </NavLink>
          <NavLink 
            to="/documents" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            📁 Documents
          </NavLink>
          <NavLink 
            to="/support" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            🎧 Support
          </NavLink>
          <NavLink 
            to="/settings" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            ⚙️ Settings
          </NavLink>
        </nav>
      </aside>
    </>
  );
};
