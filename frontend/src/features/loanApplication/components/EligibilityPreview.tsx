import { useEffect, useState } from 'react';
import { loanApplicationService } from '../../../services/loanApplications';
import { EligibilityResponse } from '../types';
import { CheckCircle, XCircle } from 'lucide-react';

interface EligibilityPreviewProps {
  productId: string;
  onSuccess: () => void;
  onBack: () => void;
}

export const EligibilityPreview = ({ productId, onSuccess, onBack }: EligibilityPreviewProps) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EligibilityResponse | null>(null);

  useEffect(() => {
    const checkEligibility = async () => {
      try {
        const res = await loanApplicationService.previewEligibility(productId);
        setResult(res);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to check eligibility');
      } finally {
        setLoading(false);
      }
    };
    checkEligibility();
  }, [productId]);

  if (loading) {
    return (
      <div className="dashboard-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h3 style={{ color: 'var(--text-secondary)' }}>Checking Eligibility...</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Please wait while we run our checks.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ color: 'var(--error-color)', marginBottom: '1rem' }}>{error}</div>
        <button onClick={onBack} style={{ padding: '0.75rem 1.5rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer' }}>Go Back</button>
      </div>
    );
  }

  return (
    <div className="dashboard-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>Eligibility Check</h2>
      
      {result?.eligible ? (
        <div style={{ textAlign: 'center', padding: '2rem 0' }}>
          <CheckCircle size={48} color="var(--success-color)" style={{ marginBottom: '1rem' }} aria-hidden="true" />
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>You are Eligible!</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>You meet all the requirements for this loan product.</p>
          <button 
            onClick={onSuccess}
            style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
          >
            Continue to Review
          </button>
        </div>
      ) : (
        <div>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <XCircle size={48} color="var(--error-color)" style={{ marginBottom: '1rem' }} aria-hidden="true" />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Eligibility Check Failed</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Unfortunately, you do not meet the criteria for this loan product.</p>
          </div>
          
          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ fontSize: '1rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Reasons:</h4>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: 0, listStyle: 'none' }}>
              {result?.failed_rules.map((rule, idx) => (
                <li key={idx} style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px', borderLeft: '4px solid var(--error-color)' }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{rule.rule}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{rule.reason}</div>
                </li>
              ))}
            </ul>
          </div>

          <button 
            onClick={onBack}
            style={{ width: '100%', padding: '0.75rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
          >
            Go Back
          </button>
        </div>
      )}
    </div>
  );
};
