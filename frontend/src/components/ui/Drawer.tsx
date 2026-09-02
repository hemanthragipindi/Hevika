import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  position?: 'right' | 'left' | 'bottom';
  width?: string;
}

export const Drawer: React.FC<DrawerProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  children,
  position = 'right',
  width = '400px'
}) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.body.style.overflow = 'unset';
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getPositionStyles = () => {
    switch(position) {
      case 'left':
        return { left: 0, top: 0, bottom: 0, width, animation: 'drawerSlideRight 0.3s ease-out' };
      case 'bottom':
        return { left: 0, right: 0, bottom: 0, height: width, width: '100%', animation: 'drawerSlideUp 0.3s ease-out' };
      case 'right':
      default:
        return { right: 0, top: 0, bottom: 0, width, animation: 'drawerSlideLeft 0.3s ease-out' };
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(2px)',
      zIndex: 1000,
    }} onClick={onClose}>
      <div 
        style={{
          position: 'absolute',
          backgroundColor: 'var(--bg-secondary)',
          boxShadow: '0 0 20px rgba(0,0,0,0.1)',
          display: 'flex',
          flexDirection: 'column',
          ...getPositionStyles()
        }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
          {title && <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>{title}</h2>}
          <button 
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              padding: '0.25rem'
            }}
          >
            <X size={20} />
          </button>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
          {children}
        </div>
      </div>
      
      {typeof document !== 'undefined' && !document.getElementById('drawer-styles') && (
        <style id="drawer-styles">
          {`
            @keyframes drawerSlideLeft {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
            @keyframes drawerSlideRight {
              from { transform: translateX(-100%); }
              to { transform: translateX(0); }
            }
            @keyframes drawerSlideUp {
              from { transform: translateY(100%); }
              to { transform: translateY(0); }
            }
          `}
        </style>
      )}
    </div>
  );
};
