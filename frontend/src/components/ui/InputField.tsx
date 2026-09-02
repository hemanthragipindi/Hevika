import React, { InputHTMLAttributes, forwardRef } from 'react';

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, error, icon, className = '', style, ...props }, ref) => {
    return (
      <div className={`form-group ${className}`} style={{ marginBottom: '1rem', ...style }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          {label}
        </label>
        <div style={{ position: 'relative' }}>
          <input
            ref={ref}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              paddingRight: icon ? '2.5rem' : '1rem',
              background: 'var(--bg-card)',
              border: `1px solid ${error ? 'var(--error)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              outline: 'none',
              transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.02)'
            }}
            onFocus={(e) => {
              if (!error) {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(0, 102, 255, 0.1)';
              }
            }}
            onBlur={(e) => {
              if (!error) {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.02)';
              }
            }}
            {...props}
          />
          {icon && (
            <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}>
              {icon}
            </div>
          )}
        </div>
        {error && (
          <div style={{ color: 'var(--error)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
            {error}
          </div>
        )}
      </div>
    );
  }
);

InputField.displayName = 'InputField';
