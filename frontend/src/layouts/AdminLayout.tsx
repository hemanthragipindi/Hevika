import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminHeader } from './components/AdminHeader';
import './styles/layout.css';

export const AdminLayout: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="app-layout admin-layout">
      {/* Desktop Sidebar (hidden on mobile, or acts as drawer when mobile menu is open) */}
      <AdminSidebar 
        isOpen={isMobileMenuOpen} 
        setIsOpen={setIsMobileMenuOpen} 
      />
      
      <main className="app-main">
        {/* Top Header */}
        <AdminHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
        
        {/* Page Content */}
        <div className="app-content-scrollable">
          <div className="app-page-container">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};
