import React from 'react';
import { Mail } from 'lucide-react';

export const SupportPage: React.FC = () => {
  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Contact Us</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>We're here to help. Reach out to us via email.</p>
      </div>

      <div className="card" style={{ maxWidth: '500px', margin: '2rem auto', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--bg-secondary)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', boxShadow: 'var(--shadow-outset)' }}>
          <Mail size={32} />
        </div>
        <h2 style={{ fontSize: '1.25rem', margin: '0 0 1rem', color: 'var(--text-primary)' }}>Email Support</h2>
        <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)' }}>
          For any inquiries, support requests, or assistance, please email us at:
        </p>
        <a 
          href="mailto:hevikafunds@gmail.com" 
          style={{ 
            display: 'inline-block', 
            padding: '1rem 2rem', 
            background: 'var(--bg-secondary)', 
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-inset)',
            color: 'var(--primary)',
            fontWeight: 600,
            fontSize: '1.1rem',
            textDecoration: 'none'
          }}
        >
          hevikafunds@gmail.com
        </a>
      </div>
    </div>
  );
};
