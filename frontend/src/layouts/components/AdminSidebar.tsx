import { NavLink } from 'react-router-dom';
import { ArrowDownCircle, ArrowLeftRight, BarChart3, ClipboardList, CreditCard, FileText, Landmark, Settings, Users, WalletCards } from 'lucide-react';

interface AdminSidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const AdminSidebar = ({ isOpen, setIsOpen }: AdminSidebarProps) => {
  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      <div 
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`} 
        onClick={closeSidebar}
      />
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`} style={{ borderRight: '1px solid var(--border)' }}>
        <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/fevicon1.png" alt="Logo" style={{ height: '32px', width: '32px', borderRadius: '8px' }} />
            <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>Hevika Admin</span>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          <NavLink 
            to="/admin/dashboard" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
            end
          >
            <BarChart3 size={17} aria-hidden="true" /> Dashboard
          </NavLink>
          <NavLink 
            to="/admin/users" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Users size={17} aria-hidden="true" /> Users
          </NavLink>
          <NavLink 
            to="/admin/kyc" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ClipboardList size={17} aria-hidden="true" /> KYC Reviews
          </NavLink>
          <NavLink 
            to="/admin/credit" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <CreditCard size={17} aria-hidden="true" /> Credit Management
          </NavLink>
          <NavLink 
            to="/admin/transactions" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ArrowLeftRight size={17} aria-hidden="true" /> Transactions
          </NavLink>
          <NavLink 
            to="/admin/withdrawals" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ArrowDownCircle size={17} aria-hidden="true" /> Withdrawals
          </NavLink>
          <NavLink 
            to="/admin/repayments" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <WalletCards size={17} aria-hidden="true" /> Repayments
          </NavLink>
          <NavLink 
            to="/admin/payment-settings" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Landmark size={17} aria-hidden="true" /> Bank Settings
          </NavLink>
          <NavLink 
            to="/admin/audit" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <FileText size={17} aria-hidden="true" /> Audit Logs
          </NavLink>
          <NavLink 
            to="/admin/settings" 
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
