import { useState } from 'react';
import { loanApplicationService } from '../../../services/loanApplications';
import { LoanApplicationResponse, LoanProductAvailable } from '../types';
import { ClipboardPen } from 'lucide-react';

interface ReviewSubmitProps {
  applicationId: string;
  product: LoanProductAvailable;
  onSuccess: () => void;
  onBack: () => void;
}

export const ReviewSubmit = ({ applicationId, product, onSuccess, onBack }: ReviewSubmitProps) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await loanApplicationService.submitApplication(applicationId);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit application');
      setSubmitting(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '600px', margin: '2rem auto', padding: '3rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <ClipboardPen size={48} aria-hidden="true" />
        <h2 style={{ fontSize: '2rem', fontWeight: 700, margin: '1rem 0 0.5rem 0' }}>Review & Submit</h2>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>You're almost there! Review your application details.</p>
      </div>
      
      {error && (
        <div style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', borderRadius: '8px', marginBottom: '2rem', fontWeight: 500 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2.5rem' }}>
        <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', margin: '0 0 1rem 0' }}>Application Summary</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Product Name</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Max Amount</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{product.max_amount.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Interest Rate</span>
              <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Varies by Lender</span>
            </div>
          </div>
        </div>
        
        <div style={{ padding: '1.5rem', backgroundColor: 'rgba(59, 130, 246, 0.05)', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>ℹ️</span>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5 }}>
              By submitting this application, you agree to our Terms and Conditions and consent to the use of your provided information and documents for the purpose of loan processing and lender matching.
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          type="button" 
          className="btn btn-secondary"
          onClick={onBack}
          disabled={submitting}
          style={{ flex: 1, padding: '1rem', fontSize: '1.1rem', opacity: submitting ? 0.7 : 1 }}
        >
          Back
        </button>
        <button 
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={submitting}
          style={{ flex: 2, padding: '1rem', fontSize: '1.1rem', opacity: submitting ? 0.7 : 1 }}
        >
          {submitting ? 'Submitting to Network...' : 'Submit Application'}
        </button>
      </div>
    </div>
  );
};
