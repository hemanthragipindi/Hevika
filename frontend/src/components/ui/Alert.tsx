import React, { HTMLAttributes } from 'react';

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  icon?: React.ReactNode;
}

export const Alert: React.FC<AlertProps> = ({ 
  variant = 'info', 
  title, 
  icon,
  children,
  className = '', 
  style, 
  ...props 
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return { backgroundColor: 'rgba(34, 197, 94, 0.05)', border: '1px solid rgba(34, 197, 94, 0.2)', color: 'var(--success)' };
      case 'warning':
        return { backgroundColor: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)', color: 'var(--warning)' };
      case 'error':
        return { backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--error)' };
      case 'info':
      default:
        return { backgroundColor: 'rgba(0, 102, 255, 0.05)', border: '1px solid rgba(0, 102, 255, 0.2)', color: 'var(--primary)' };
    }
  };

  return (
    <div
      className={`alert alert-${variant} ${className}`}
      style={{
        display: 'flex',
        padding: '1rem',
        borderRadius: 'var(--radius-md)',
        ...getVariantStyles(),
        ...style,
      }}
      {...props}
    >
      {icon && <div style={{ marginRight: '0.75rem', flexShrink: 0 }}>{icon}</div>}
      <div style={{ flex: 1 }}>
        {title && <h5 style={{ margin: '0 0 0.25rem 0', fontWeight: 600, fontSize: '0.95rem' }}>{title}</h5>}
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          {children}
        </div>
      </div>
    </div>
  );
};
