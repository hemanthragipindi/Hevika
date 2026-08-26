import { useState } from 'react';
import { loanApplicationService } from '../../../services/loanApplications';
import { LoanApplicationResponse, LoanProductAvailable } from '../types';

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
    <div className="dashboard-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>Review & Submit</h2>
      
      {error && (
        <div style={{ padding: '1rem', backgroundColor: 'var(--error-color)', color: 'white', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Application Summary</h3>
        
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Product Name</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{product.name}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Interest Rate</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Varies by Lender</span>
        </div>
        
        <div style={{ padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)', marginTop: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            By submitting this application, you agree to our Terms and Conditions and consent to the use of your provided information and documents for the purpose of loan processing and lender matching.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          type="button" 
          onClick={onBack}
          disabled={submitting}
          style={{ flex: 1, padding: '0.75rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
        >
          Back
        </button>
        <button 
          onClick={handleSubmit}
          disabled={submitting}
          style={{ flex: 2, padding: '0.75rem', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
        >
          {submitting ? 'Submitting...' : 'Submit Application'}
        </button>
      </div>
    </div>
  );
};
