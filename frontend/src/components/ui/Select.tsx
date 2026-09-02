import React, { SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: { label: string; value: string | number }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className = '', style, ...props }, ref) => {
    return (
      <div className={`form-group ${className}`} style={{ marginBottom: '1rem', ...style }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          {label}
        </label>
        <div style={{ position: 'relative' }}>
          <select
            ref={ref}
            style={{
              width: '100%',
              padding: '0.75rem 2.5rem 0.75rem 1rem',
              background: 'var(--bg-card)',
              border: `1px solid ${error ? 'var(--error)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              outline: 'none',
              appearance: 'none',
              transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.02)',
              cursor: 'pointer',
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
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div style={{ 
            position: 'absolute', 
            right: '0.75rem', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: 'var(--text-secondary)', 
            pointerEvents: 'none' 
          }}>
            <ChevronDown size={18} />
          </div>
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

Select.displayName = 'Select';
