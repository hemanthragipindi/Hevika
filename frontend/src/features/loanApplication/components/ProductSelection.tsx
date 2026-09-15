import { LoanProductAvailable } from '../types';
import { Inbox } from 'lucide-react';

interface ProductSelectionProps {
  products: LoanProductAvailable[];
  onSelect: (product: LoanProductAvailable) => void;
}

export const ProductSelection = ({ products, onSelect }: ProductSelectionProps) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h2 style={{ fontSize: '2rem', fontWeight: 700, margin: '0 0 0.5rem 0' }}>Select a Loan Product</h2>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.1rem' }}>Choose the credit line or loan that best fits your needs.</p>
      </div>
      
      {products.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <Inbox size={48} aria-hidden="true" />
          <h3 style={{ marginTop: '1rem', fontSize: '1.25rem' }}>No products available</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Check back later or contact support.</p>
        </div>
      ) : (
        <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {products.map((product) => {
            const isPersonalLoan = product.name.toLowerCase().includes('personal');
            return (
              <div 
                key={product.id} 
                className="card" 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '1.5rem', 
                  cursor: 'pointer', 
                  transition: 'all 0.3s ease',
                  border: '1px solid var(--border)',
                  position: 'relative',
                  overflow: 'hidden'
                }} 
                onClick={() => onSelect(product)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.borderColor = 'var(--primary)';
                  e.currentTarget.style.boxShadow = '0 12px 24px -10px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: isPersonalLoan ? 'linear-gradient(90deg, #3b82f6, #2563eb)' : 'linear-gradient(90deg, #10b981, #059669)' }} />
                
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>{product.name}</h3>
                    <span style={{ 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '4px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600, 
                      backgroundColor: isPersonalLoan ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      color: isPersonalLoan ? '#3b82f6' : '#10b981',
                      textTransform: 'uppercase'
                    }}>
                      {isPersonalLoan ? 'Fixed Term' : 'Flexible'}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    {isPersonalLoan ? 'Get a lump sum with fixed monthly repayments.' : 'Borrow what you need, when you need it.'}
                  </p>
                </div>

                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Amount limit</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                      Up to ₹{product.max_amount.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Tenure</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                      {product.min_tenure} - {product.max_tenure} months
                    </span>
                  </div>
                </div>

                <button 
                  className="btn btn-primary"
                  style={{ 
                    marginTop: 'auto', 
                    width: '100%',
                    padding: '0.75rem',
                    fontSize: '1rem'
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(product);
                  }}
                >
                  Apply Now
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
