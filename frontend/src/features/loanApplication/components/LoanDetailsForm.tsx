import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoanProductAvailable, LoanApplicationCreate } from '../types';
import { createLoanApplicationSchema, LoanApplicationFormData } from '../schemas';

interface LoanDetailsFormProps {
  product: LoanProductAvailable;
  onSubmit: (data: LoanApplicationCreate) => void;
  onBack: () => void;
}

export const LoanDetailsForm = ({ product, onSubmit, onBack }: LoanDetailsFormProps) => {
  const schema = createLoanApplicationSchema(product);
  const { register, handleSubmit, formState: { errors } } = useForm<LoanApplicationFormData>({
    resolver: zodResolver(schema),
  });

  const submitForm = (data: LoanApplicationFormData) => {
    onSubmit({
      loan_product_id: product.id,
      ...data
    });
  };

  return (
    <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 400px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>Loan Details</h2>
        <form onSubmit={handleSubmit(submitForm)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Requested Amount (₹)</label>
            <input 
              type="number" 
              {...register('requested_amount')}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
              placeholder={`₹${product.min_amount} - ₹${product.max_amount}`}
            />
            {errors.requested_amount && <span style={{ color: 'var(--error-color)', fontSize: '0.875rem' }}>{errors.requested_amount.message}</span>}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Requested Tenure (months)</label>
            <input 
              type="number" 
              {...register('requested_tenure')}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
              placeholder={`${product.min_tenure} - ${product.max_tenure} months`}
            />
            {errors.requested_tenure && <span style={{ color: 'var(--error-color)', fontSize: '0.875rem' }}>{errors.requested_tenure.message}</span>}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Loan Purpose</label>
            <input 
              type="text" 
              {...register('purpose')}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
              placeholder="e.g. Home Renovation, Medical Emergency"
            />
            {errors.purpose && <span style={{ color: 'var(--error-color)', fontSize: '0.875rem' }}>{errors.purpose.message}</span>}
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button 
              type="button" 
              onClick={onBack}
              style={{ flex: 1, padding: '0.75rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
            >
              Back
            </button>
            <button 
              type="submit"
              style={{ flex: 1, padding: '0.75rem', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
            >
              Continue to Documents
            </button>
          </div>
        </form>
      </div>

      <div style={{ flex: '1 1 300px' }}>
        <div className="dashboard-card">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Selected Product</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Product</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{product.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Category</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{product.category}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Amount Limit</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>₹{product.min_amount} - ₹{product.max_amount}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tenure Limit</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{product.min_tenure} - {product.max_tenure} mo</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
