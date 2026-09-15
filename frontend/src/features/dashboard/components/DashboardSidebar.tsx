import { NavLink } from 'react-router-dom';
import { ArrowLeftRight, BarChart3, CreditCard, FileText, Folder, Headphones, Settings } from 'lucide-react';
import '../styles/dashboard.css';

interface DashboardSidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const DashboardSidebar = ({ isOpen, setIsOpen }: DashboardSidebarProps) => {
  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      <div 
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`} 
        onClick={closeSidebar}
      />
      <aside className={`dashboard-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/fevicon1.png" alt="Logo" style={{ height: '32px', width: '32px', borderRadius: '8px' }} />
            <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>FinDash</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <NavLink 
            to="/dashboard" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
            end
          >
            <BarChart3 size={17} aria-hidden="true" /> Dashboard
          </NavLink>
          <NavLink 
            to="/account" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <CreditCard size={17} aria-hidden="true" /> My Account
          </NavLink>
          <NavLink 
            to="/loans" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <FileText size={17} aria-hidden="true" /> Loans
          </NavLink>
          <NavLink 
            to="/wallet/transactions" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ArrowLeftRight size={17} aria-hidden="true" /> Transactions
          </NavLink>
          <NavLink 
            to="/documents" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Folder size={17} aria-hidden="true" /> Documents
          </NavLink>
          <NavLink 
            to="/support" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Headphones size={17} aria-hidden="true" /> Support
          </NavLink>
          <NavLink 
            to="/settings" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Settings size={17} aria-hidden="true" /> Settings
          </NavLink>
        </nav>
      </aside>
    </>
  );
};
