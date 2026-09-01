import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoanProductAvailable, LoanApplicationCreate } from '../types';
import { createLoanApplicationSchema, LoanApplicationFormData } from '../schemas';

interface LoanDetailsFormProps {
  product: LoanProductAvailable;
  availableCredit?: number;
  onSubmit: (data: LoanApplicationCreate) => void;
  onBack: () => void;
}

export const LoanDetailsForm = ({ product, availableCredit, onSubmit, onBack }: LoanDetailsFormProps) => {
  const schema = createLoanApplicationSchema(product, availableCredit);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<LoanApplicationFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      requested_amount: 0,
      requested_tenure: product.min_tenure,
      purpose: ''
    }
  });

  const requestedAmount = watch('requested_amount') || 0;
  
  // Calculate max allowed logically:
  const maxAllowed = availableCredit !== undefined ? Math.min(product.max_amount, availableCredit) : product.max_amount;
  const isOverLimit = requestedAmount > maxAllowed;

  const submitForm = (data: LoanApplicationFormData) => {
    onSubmit({
      loan_product_id: product.id,
      ...data
    });
  };

  return (
    <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 400px' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0 0 1.5rem 0' }}>Loan Details</h2>
        <form onSubmit={handleSubmit(submitForm)} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ padding: '1.5rem', backgroundColor: isOverLimit ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-primary)', border: isOverLimit ? '1px solid var(--error)' : '1px solid var(--border)', transition: 'all 0.3s ease' }}>
            <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 600, fontSize: '1.1rem' }}>How much do you need?</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', fontSize: '1.25rem', color: 'var(--text-secondary)' }}>₹</span>
              <input 
                type="number" 
                {...register('requested_amount', { valueAsNumber: true })}
                style={{ 
                  width: '100%', 
                  padding: '1rem 1rem 1rem 2.5rem', 
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  borderRadius: '8px', 
                  border: isOverLimit ? '2px solid var(--error)' : '2px solid var(--border)', 
                  backgroundColor: 'var(--bg-secondary)', 
                  color: isOverLimit ? 'var(--error)' : 'var(--text-primary)',
                  transition: 'border-color 0.2s'
                }}
                placeholder={`Max ₹${maxAllowed.toLocaleString()}`}
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Min: ₹{product.min_amount.toLocaleString()}</span>
              {availableCredit !== undefined ? (
                <span style={{ color: isOverLimit ? 'var(--error)' : 'var(--success)', fontWeight: 600 }}>
                  Available Limit: ₹{availableCredit.toLocaleString()}
                </span>
              ) : (
                <span style={{ color: 'var(--text-secondary)' }}>Max: ₹{product.max_amount.toLocaleString()}</span>
              )}
            </div>
            {errors.requested_amount && <div style={{ color: 'var(--error)', fontSize: '0.875rem', marginTop: '0.5rem', fontWeight: 500 }}>{errors.requested_amount.message}</div>}
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 600, fontSize: '1.1rem' }}>For how long?</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input 
                type="range"
                min={product.min_tenure}
                max={product.max_tenure}
                {...register('requested_tenure', { valueAsNumber: true })}
                style={{ flex: 1, accentColor: 'var(--primary)' }}
              />
              <div style={{ 
                padding: '0.5rem 1rem', 
                backgroundColor: 'var(--bg-secondary)', 
                borderRadius: '6px', 
                fontWeight: 600, 
                minWidth: '100px', 
                textAlign: 'center',
                border: '1px solid var(--border)'
              }}>
                {watch('requested_tenure')} months
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span>{product.min_tenure}m</span>
              <span>{product.max_tenure}m</span>
            </div>
            {errors.requested_tenure && <div style={{ color: 'var(--error)', fontSize: '0.875rem', marginTop: '0.5rem', fontWeight: 500 }}>{errors.requested_tenure.message}</div>}
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 600, fontSize: '1.1rem' }}>What is the loan purpose?</label>
            <input 
              type="text" 
              {...register('purpose')}
              style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '1rem' }}
              placeholder="e.g. Home Renovation, Medical Emergency, Wedding"
            />
            {errors.purpose && <div style={{ color: 'var(--error)', fontSize: '0.875rem', marginTop: '0.5rem', fontWeight: 500 }}>{errors.purpose.message}</div>}
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={onBack}
              style={{ flex: 1, padding: '1rem', fontSize: '1.1rem' }}
            >
              Back
            </button>
            <button 
              type="submit"
              className="btn btn-primary"
              disabled={isOverLimit}
              style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', opacity: isOverLimit ? 0.5 : 1 }}
            >
              Continue to Documents
            </button>
          </div>
        </form>
      </div>

      <div style={{ flex: '1 1 300px' }}>
        <div className="card" style={{ padding: '2rem', background: 'linear-gradient(180deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.25rem', margin: '0 0 1.5rem 0', color: 'var(--text-primary)' }}>Selected Product</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Product</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Category</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600, padding: '0.2rem 0.5rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: '4px', fontSize: '0.8rem' }}>{product.category}</span>
            </div>
            
            <div style={{ height: '1px', backgroundColor: 'var(--border)', margin: '0.5rem 0' }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Amount Limit</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{product.max_amount.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tenure Limit</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.max_tenure} months</span>
            </div>
            
            {availableCredit !== undefined && (
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                marginTop: '1rem', 
                padding: '1rem', 
                backgroundColor: 'rgba(16, 185, 129, 0.1)', 
                borderRadius: '8px',
                border: '1px solid rgba(16, 185, 129, 0.2)' 
              }}>
                <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.9rem' }}>Your Available Credit</span>
                <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '1.25rem' }}>₹{availableCredit.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
