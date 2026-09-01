import React, { useState } from 'react';
import { LoanOfferResponse } from '../../offers/types';
import { PublicLender } from '../../lenders/types';

interface LoanOfferCardProps {
  offer: LoanOfferResponse;
  lender?: PublicLender;
  onAccept: (offerId: string) => Promise<void>;
  isAccepting: boolean;
}

export const LoanOfferCard: React.FC<LoanOfferCardProps> = ({ offer, lender, onAccept, isAccepting }) => {
  const [showConfirm, setShowConfirm] = useState(false);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'OFFERED': return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: 'rgba(59, 130, 246, 0.2)' };
      case 'ACCEPTED': return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: 'rgba(16, 185, 129, 0.2)' };
      case 'REJECTED': return { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'rgba(239, 68, 68, 0.2)' };
      case 'EXPIRED': return { bg: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'var(--border)' };
      default: return { bg: 'var(--bg-secondary)', color: 'var(--text-primary)', border: 'var(--border)' };
    }
  };

  const statusStyle = getStatusStyle(offer.status);

  const handleAcceptClick = () => {
    if (offer.status !== 'OFFERED') return;
    setShowConfirm(true);
  };

  const handleConfirmAccept = async () => {
    await onAccept(offer.id);
    setShowConfirm(false);
  };

  return (
    <div className="card" style={{
      border: `1px solid ${offer.status === 'ACCEPTED' ? 'var(--success)' : 'var(--border)'}`,
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden',
      transition: 'transform 0.2s, box-shadow 0.2s',
      boxShadow: offer.status === 'OFFERED' ? '0 10px 25px -5px rgba(0,0,0,0.1)' : 'none'
    }}>
      {offer.status === 'ACCEPTED' && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '4px', height: '100%',
          background: 'var(--success)'
        }} />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {lender?.name || 'Loading Lender...'}
          </h3>
          {offer.valid_until && (
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Valid until {new Date(offer.valid_until).toLocaleDateString()}
            </span>
          )}
        </div>
        <div style={{ 
          background: statusStyle.bg,
          padding: '0.4rem 0.8rem', 
          borderRadius: '8px',
          border: `1px solid ${statusStyle.border}`,
          color: statusStyle.color,
          fontSize: '0.85rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {offer.status}
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Loan Amount</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            ₹{offer.loan_amount.toLocaleString()}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tenure</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {offer.tenure} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-secondary)' }}>months</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Interest Rate</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>
            {offer.interest_rate}% <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>({offer.interest_rate_type})</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Monthly EMI</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {offer.emi ? `₹${offer.emi.toLocaleString()}` : 'TBD'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Fees:</span>
          <span>₹{offer.processing_fee.toLocaleString()} processing</span>
          <span>+</span>
          <span>₹{offer.other_charges.toLocaleString()} other</span>
        </div>
      </div>

      {offer.status === 'OFFERED' && !showConfirm && (
        <button 
          className="btn btn-primary"
          onClick={handleAcceptClick}
          disabled={isAccepting}
          style={{
            width: '100%',
            marginTop: '1.5rem',
            padding: '1rem',
            fontSize: '1.1rem',
            opacity: isAccepting ? 0.7 : 1
          }}
        >
          {isAccepting ? 'Processing...' : 'Accept This Offer'}
        </button>
      )}

      {showConfirm && (
        <div style={{ 
          background: 'rgba(16, 185, 129, 0.05)', padding: '1.5rem', borderRadius: '12px', 
          border: '1px solid var(--success)', marginTop: '1.5rem'
        }}>
          <p style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 500 }}>
            Confirm Acceptance
          </p>
          <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Are you sure you want to accept this offer from <strong style={{ color: 'var(--text-primary)' }}>{lender?.name}</strong>? All other offers will be automatically declined.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-secondary"
              onClick={() => setShowConfirm(false)}
              disabled={isAccepting}
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button 
              className="btn btn-primary"
              onClick={handleConfirmAccept}
              disabled={isAccepting}
              style={{
                flex: 1, 
                background: 'var(--success)', 
                color: 'white', 
                border: 'none',
              }}
            >
              {isAccepting ? 'Accepting...' : 'Yes, Accept Offer'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
