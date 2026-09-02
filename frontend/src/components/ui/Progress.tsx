import React, { HTMLAttributes } from 'react';

interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number; // 0 to 100
  max?: number;
  height?: string | number;
  color?: string;
}

export const Progress: React.FC<ProgressProps> = ({ 
  value, 
  max = 100, 
  height = '8px', 
  color = 'var(--primary)',
  className = '', 
  style, 
  ...props 
}) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div
      className={`progress-bg ${className}`}
      style={{
        width: '100%',
        height,
        backgroundColor: 'var(--bg-hover)',
        borderRadius: 'var(--radius-full)',
        overflow: 'hidden',
        ...style,
      }}
      {...props}
    >
      <div
        className="progress-fill"
        style={{
          width: `${percentage}%`,
          height: '100%',
          backgroundColor: color,
          transition: 'width 0.3s ease-in-out',
        }}
      />
    </div>
  );
};
