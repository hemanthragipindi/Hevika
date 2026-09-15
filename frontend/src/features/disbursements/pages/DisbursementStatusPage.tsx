import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DisbursementResponse } from '../types';
import { disbursementsService } from '../services';
import { loanOffersService } from '../../offers/services';
import { LoanOfferResponse } from '../../offers/types';
import { ArrowDownCircle, Check, X } from 'lucide-react';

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
      const disbData = await disbursementsService.getDisbursementByOffer(offerId);
      setDisbursement(disbData);
      setError(null);
    } catch (err: any) {
      if (err.response?.status === 404) {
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
    const interval = setInterval(() => {
      if (disbursement?.status !== 'COMPLETED' && disbursement?.status !== 'FAILED') {
        fetchStatus();
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [offerId, disbursement?.status]);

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

  if (loading && !disbursement) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto 2rem auto' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '4px solid var(--border)', borderRadius: '50%' }}></div>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '4px solid transparent', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          <ArrowDownCircle size={24} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} aria-hidden="true" />
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Loading Status</h2>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error && !disbursement) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="card" style={{ padding: '3rem', display: 'inline-block' }}>
          <p style={{ color: 'var(--error)', fontWeight: 500, marginBottom: '1.5rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={fetchStatus}>Try Again</button>
        </div>
      </div>
    );
  }

  const status = disbursement?.status || 'PROCESSING';
  let activeStep = 1;
  if (status === 'COMPLETED' || status === 'FAILED') activeStep = 2;

  const steps = [
    {
      title: 'Offer Accepted',
      desc: 'Your acceptance was received.',
      icon: <Check size={20} aria-hidden="true" />,
      done: activeStep >= 0,
      active: activeStep === 0,
      color: 'var(--success)'
    },
    {
      title: 'Processing',
      desc: 'Disbursement initiated with the lender.',
      icon: activeStep > 1 ? <Check size={20} aria-hidden="true" /> : (activeStep === 1 ? '...' : '2'),
      done: activeStep >= 1,
      active: activeStep === 1,
      color: activeStep > 1 ? 'var(--success)' : (activeStep === 1 ? 'var(--primary)' : 'var(--bg-secondary)')
    },
    {
      title: status === 'FAILED' ? 'Failed' : 'Completed',
      desc: activeStep === 2 ? (status === 'COMPLETED' ? 'Funds transferred.' : 'Disbursement failed.') : 'Pending completion.',
      icon: activeStep === 2 ? (status === 'COMPLETED' ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />) : '3',
      done: activeStep >= 2,
      active: activeStep === 2,
      color: activeStep === 2 && status === 'COMPLETED' ? 'var(--success)' : (activeStep === 2 && status === 'FAILED' ? 'var(--error)' : 'var(--bg-secondary)')
    }
  ];

  return (
    <div className="page-container" style={{ maxWidth: '600px', margin: '0 auto', paddingTop: '2rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <ArrowDownCircle size={48} style={{ marginBottom: '1rem' }} aria-hidden="true" />
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: 700 }}>
          Disbursement Status
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.1rem' }}>
          Track the progress of your loan transfer.
        </p>
      </div>

      <div className="card" style={{ padding: '2.5rem', marginBottom: '2rem', position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', position: 'relative' }}>
          
          <div style={{
            position: 'absolute', top: '24px', bottom: '24px', left: '24px', width: '2px',
            background: 'var(--border)', zIndex: 0
          }} />

          {steps.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', position: 'relative', zIndex: 1, opacity: s.done ? 1 : 0.5, transition: 'all 0.3s' }}>
              <div style={{ 
                width: '48px', height: '48px', borderRadius: '50%', 
                background: s.color, 
                border: s.active || s.done ? 'none' : '2px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', 
                color: s.done && !s.active || s.active && s.color !== 'var(--bg-secondary)' ? 'white' : 'var(--text-secondary)', 
                fontWeight: 700, fontSize: '1.2rem',
                boxShadow: s.active ? `0 0 0 4px rgba(${s.color === 'var(--primary)' ? '59,130,246' : '34,197,94'}, 0.2)` : 'none'
              }}>
                {s.icon}
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1.15rem' }}>{s.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {disbursement && status === 'COMPLETED' && (
        <div className="card" style={{ 
          background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.05) 0%, rgba(16, 185, 129, 0.02) 100%)', 
          border: '1px solid rgba(16, 185, 129, 0.2)', 
          padding: '2rem', 
          marginBottom: '2rem',
          textAlign: 'center'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', fontWeight: 600 }}>Amount Disbursed</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--success)', marginBottom: '1rem' }}>
            ₹{disbursement.amount.toLocaleString()}
          </div>
          <div style={{ display: 'inline-block', padding: '0.4rem 1rem', background: 'var(--bg-primary)', color: 'var(--success)', borderRadius: '9999px', fontWeight: 600, fontSize: '0.9rem', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
            Credited to Bank Account
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Transaction Ref</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontFamily: 'monospace', fontWeight: 500 }}>{disbursement.transaction_reference}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Date</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 500 }}>{new Date(disbursement.actual_date || disbursement.expected_date || Date.now()).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      )}

      {status === 'COMPLETED' && (
        <button 
          className="btn btn-primary"
          onClick={() => navigate('/loans')}
          style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
        >
          View My Loan →
        </button>
      )}

      {status === 'FAILED' && (
        <button 
          className="btn btn-secondary"
          onClick={() => alert("Contacting support...")}
          style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', color: 'var(--error)', borderColor: 'var(--error)' }}
        >
          Contact Support
        </button>
      )}

      {status === 'PROCESSING' && (
        <div className="card" style={{ marginTop: '3rem', padding: '1.5rem', border: '1px dashed var(--border)', background: 'transparent' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 1rem 0' }}>[DEV ONLY] Simulate backend payment provider response:</p>
          <button 
            className="btn btn-secondary"
            onClick={handleSimulateDisbursement}
            disabled={isRetrying}
            style={{ width: '100%', padding: '0.75rem' }}
          >
            {isRetrying ? 'Triggering...' : 'Trigger Mock Disbursement'}
          </button>
        </div>
      )}
    </div>
  );
};
