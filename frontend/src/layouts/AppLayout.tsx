import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import './styles/layout.css';

export const AppLayout: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="app-layout">
      {/* Desktop Sidebar (hidden on mobile, or acts as drawer when mobile menu is open) */}
      <Sidebar 
        isOpen={isMobileMenuOpen} 
        setIsOpen={setIsMobileMenuOpen} 
      />
      
      <main className="app-main">
        {/* Top Header */}
        <Header onMenuClick={() => setIsMobileMenuOpen(true)} />
        
        {/* Page Content */}
        <div className="app-content-scrollable">
          <div className="app-page-container">
            <Outlet />
          </div>
        </div>

        {/* Mobile Bottom Navigation (visible only on mobile) */}
        <MobileBottomNav />
      </main>
    </div>
  );
};
