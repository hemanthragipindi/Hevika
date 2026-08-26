import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DisbursementResponse } from '../types';
import { disbursementsService } from '../services';
import { loanOffersService } from '../../loanOffers/services';
import { LoanOfferResponse } from '../../loanOffers/types';

export const DisbursementStatusPage: React.FC = () => {
  const { offerId } = useParams<{ offerId: string }>();
  const navigate = useNavigate();
  
  const [offer, setOffer] = useState<LoanOfferResponse | null>(null);
  const [disbursement, setDisbursement] = useState<DisbursementResponse | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const fetchStatus = async () => {
    if (!offerId) return;
    try {
      // We first need the offer to know which application it belongs to
      // However, we only have getLoanOffers by application ID in our service.
      // Since we don't have getOfferById, we'll just try to fetch the disbursement.
      // If it fails with 404, we assume it's still processing/pending.
      const disbData = await disbursementsService.getDisbursementByOffer(offerId);
      setDisbursement(disbData);
      setError(null);
    } catch (err: any) {
      if (err.response?.status === 404) {
        // Disbursement not initiated yet
        setDisbursement(null);
      } else {
        setError(err.message || 'Failed to load disbursement status');
      }
    } finally {
      setLoading(false);
      setIsRetrying(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // In a real app, we might poll this endpoint every 10 seconds if it's still pending
    // const interval = setInterval(fetchStatus, 10000);
    // return () => clearInterval(interval);
  }, [offerId]);

  const handleSimulateDisbursement = async () => {
    if (!offerId) return;
    setIsRetrying(true);
    try {
      await disbursementsService.processDisbursement(offerId);
      await fetchStatus();
    } catch (err: any) {
      alert(err.message || 'Failed to simulate disbursement');
      setIsRetrying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Checking disbursement status...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
        <button 
          onClick={fetchStatus}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Try Again
        </button>
      </div>
    );
  }

  // Determine active step
  const status = disbursement?.status || 'PROCESSING'; // If no record yet, it's processing backend-side
  let activeStep = 1; // 0 = Accepted, 1 = Processing, 2 = Completed/Failed
  if (status === 'COMPLETED' || status === 'FAILED') activeStep = 2;

  return (
    <div style={{ padding: '24px', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <h1 style={{ margin: '0 0 32px 0', color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>
        Disbursement Status
      </h1>

      <div style={{
        background: 'rgba(30, 41, 59, 0.7)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '32px',
        marginBottom: '32px',
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: 'relative' }}>
          {/* Vertical line connecting steps */}
          <div style={{
            position: 'absolute', top: '20px', bottom: '20px', left: '20px', width: '2px',
            background: 'rgba(255, 255, 255, 0.1)', zIndex: 0
          }} />

          {/* Step 1: Offer Accepted */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 1, opacity: activeStep >= 0 ? 1 : 0.5 }}>
            <div style={{ 
              width: '40px', height: '40px', borderRadius: '50%', background: '#22c55e', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' 
            }}>
              ✓
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '1.1rem' }}>Offer Accepted</div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Your acceptance was received.</div>
            </div>
          </div>

          {/* Step 2: Processing */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 1, opacity: activeStep >= 1 ? 1 : 0.5 }}>
            <div style={{ 
              width: '40px', height: '40px', borderRadius: '50%', 
              background: activeStep > 1 ? '#22c55e' : (activeStep === 1 ? '#3b82f6' : 'rgba(15, 23, 42, 0.8)'), 
              border: activeStep < 1 ? '2px solid rgba(255,255,255,0.2)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' 
            }}>
              {activeStep > 1 ? '✓' : (activeStep === 1 ? '...' : '2')}
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '1.1rem' }}>Processing</div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Disbursement initiated with the lender.</div>
            </div>
          </div>

          {/* Step 3: Completed / Failed */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative', zIndex: 1, opacity: activeStep >= 2 ? 1 : 0.5 }}>
            <div style={{ 
              width: '40px', height: '40px', borderRadius: '50%', 
              background: activeStep === 2 && status === 'COMPLETED' ? '#22c55e' : (activeStep === 2 && status === 'FAILED' ? '#ef4444' : 'rgba(15, 23, 42, 0.8)'), 
              border: activeStep < 2 ? '2px solid rgba(255,255,255,0.2)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' 
            }}>
              {activeStep === 2 ? (status === 'COMPLETED' ? '✓' : '✕') : '3'}
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '1.1rem' }}>
                {activeStep === 2 ? (status === 'COMPLETED' ? 'Completed' : 'Failed') : 'Completed'}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                {activeStep === 2 ? (status === 'COMPLETED' ? 'Funds transferred.' : 'Disbursement failed.') : 'Pending completion.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {disbursement && status === 'COMPLETED' && (
        <div style={{ 
          background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', 
          padding: '24px', borderRadius: '12px', marginBottom: '32px' 
        }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#22c55e', marginBottom: '8px' }}>
            ₹{disbursement.amount.toLocaleString()}
          </div>
          <div style={{ color: '#4ade80', fontWeight: 600, marginBottom: '16px' }}>Credited to Account</div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(34,197,94,0.2)', paddingTop: '16px' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '4px' }}>Transaction Ref</div>
              <div style={{ color: '#f8fafc', fontSize: '0.9rem', fontFamily: 'monospace' }}>{disbursement.transaction_reference}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '4px' }}>Date</div>
              <div style={{ color: '#f8fafc', fontSize: '0.9rem' }}>{new Date(disbursement.actual_date || disbursement.expected_date || Date.now()).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      )}

      {status === 'COMPLETED' && (
        <button 
          onClick={() => navigate('/loans')}
          style={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            color: 'white', border: 'none', padding: '16px 32px', borderRadius: '8px',
            fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer', 
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            width: '100%'
          }}
        >
          View My Loan →
        </button>
      )}

      {status === 'FAILED' && (
        <button 
          onClick={() => alert("Contacting support...")}
          style={{
            background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', 
            padding: '16px 32px', borderRadius: '8px',
            fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer', 
            width: '100%'
          }}
        >
          Contact Support
        </button>
      )}

      {/* Development tool to simulate the webhook/backend trigger */}
      {status === 'PROCESSING' && (
        <div style={{ marginTop: '48px', padding: '16px', border: '1px dashed rgba(255,255,255,0.2)', borderRadius: '8px' }}>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', margin: '0 0 12px 0' }}>[DEV ONLY] Simulate backend payment provider response:</p>
          <button 
            onClick={handleSimulateDisbursement}
            disabled={isRetrying}
            style={{
              background: 'transparent', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.2)', 
              padding: '8px 16px', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer'
            }}
          >
            {isRetrying ? 'Triggering...' : 'Trigger Mock Disbursement'}
          </button>
        </div>
      )}
    </div>
  );
};
