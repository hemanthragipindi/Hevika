import { LoanProductAvailable } from '../types';

interface ProductSelectionProps {
  products: LoanProductAvailable[];
  onSelect: (product: LoanProductAvailable) => void;
}

export const ProductSelection = ({ products, onSelect }: ProductSelectionProps) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Select a Loan Product</h2>
      
      {products.length === 0 ? (
        <div className="dashboard-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No loan products available at this time.</p>
        </div>
      ) : (
        <div className="quick-actions-grid">
          {products.map((product) => (
            <div key={product.id} className="dashboard-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', cursor: 'pointer', transition: 'transform 0.2s' }} onClick={() => onSelect(product)}>
              <div className="card-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
                <span>{product.name}</span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span>Amount Range:</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                    ₹{product.min_amount} - ₹{product.max_amount}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tenure Range:</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                    {product.min_tenure} - {product.max_tenure} months
                  </span>
                </div>
              </div>
              <button 
                style={{ 
                  marginTop: 'auto', 
                  padding: '0.75rem', 
                  backgroundColor: 'var(--accent-primary)', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '6px', 
                  fontWeight: 600,
                  cursor: 'pointer' 
                }}
              >
                Select Product
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
