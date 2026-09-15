import { PartyPopper } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LoanOfferResponse } from '../../offers/types';
import { PublicLender } from '../../lenders/types';
import { loanOffersService } from '../../offers/services';
import { lendersService } from '../../lenders/services';

export const OfferConfirmationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [offer, setOffer] = useState<LoanOfferResponse | null>(null);
  const [lender, setLender] = useState<PublicLender | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!id) return;
    
    const fetchData = async () => {
      try {
        const [offersData, lendersData] = await Promise.all([
          loanOffersService.getLoanOffers(id),
          lendersService.getPublicLenders()
        ]);
        
        if (!mounted) return;
        
        const acceptedOffer = offersData.find(o => o.status === 'ACCEPTED');
        if (!acceptedOffer) {
          setError('No accepted offer found for this application.');
          setLoading(false);
          return;
        }
        
        setOffer(acceptedOffer);
        const matchedLender = lendersData.find(l => l.id === acceptedOffer.lender_id);
        if (matchedLender) setLender(matchedLender);
        
        setLoading(false);
      } catch (err: any) {
        if (!mounted) return;
        setError(err.message || 'Failed to load offer details');
        setLoading(false);
      }
    };
    
    fetchData();
    return () => { mounted = false; };
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Confirming offer details...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error || 'Offer not found'}</p>
        <button 
          onClick={() => navigate(`/loan-applications/${id}`)}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to Application
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
      <PartyPopper size={64} style={{ marginBottom: '16px' }} aria-hidden="true" />
      <h1 style={{ margin: '0 0 8px 0', color: '#f8fafc', fontSize: '2rem', fontWeight: 700 }}>
        Offer Accepted!
      </h1>
      <p style={{ margin: '0 0 32px 0', color: '#94a3b8', fontSize: '1.1rem' }}>
        Your loan offer from {lender?.name || 'the lender'} has been successfully confirmed.
      </p>

      <div style={{
        background: 'rgba(30, 41, 59, 0.7)',
        border: '1px solid rgba(34, 197, 94, 0.3)',
        borderRadius: '12px',
        padding: '32px',
        marginBottom: '32px',
        backdropFilter: 'blur(10px)',
        textAlign: 'left'
      }}>
        <h3 style={{ margin: '0 0 24px 0', color: '#f8fafc', fontSize: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
          Loan Summary
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
          <div>
            <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '4px' }}>Approved Amount</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#22c55e' }}>
              ${offer.loan_amount.toLocaleString()}
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '4px' }}>Monthly EMI</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#f8fafc' }}>
              {offer.emi ? `$${offer.emi.toLocaleString()}` : 'TBD'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '4px' }}>Tenure</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 500, color: '#f8fafc' }}>
              {offer.tenure} months
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '4px' }}>Interest Rate</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 500, color: '#0ea5e9' }}>
              {offer.interest_rate}% <span style={{ fontSize: '0.85rem', fontWeight: 400 }}>({offer.interest_rate_type})</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px dashed rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '2px' }}>Processing Fee</div>
            <div style={{ fontSize: '1rem', color: '#f8fafc' }}>${offer.processing_fee.toLocaleString()}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '2px' }}>Offer Reference</div>
            <div style={{ fontSize: '0.85rem', color: '#e2e8f0', fontFamily: 'monospace' }}>{offer.id}</div>
          </div>
        </div>
      </div>

      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.2)', padding: '16px', borderRadius: '8px', marginBottom: '32px' }}>
        <p style={{ margin: 0, color: '#e0f2fe', fontSize: '0.95rem' }}>
          Your loan is currently processing. You can track the disbursement status to see when the funds will be credited to your wallet.
        </p>
      </div>

      <button 
        onClick={() => navigate(`/disbursements/offer/${offer.id}`)}
        style={{
          background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
          color: 'white', border: 'none', padding: '16px 32px', borderRadius: '8px',
          fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer', 
          boxShadow: '0 4px 12px rgba(14, 165, 233, 0.3)',
          width: '100%', maxWidth: '300px'
        }}
      >
        Track Disbursement →
      </button>
    </div>
  );
};
