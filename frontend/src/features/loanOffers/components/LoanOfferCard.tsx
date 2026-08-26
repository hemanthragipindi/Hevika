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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OFFERED': return 'var(--accent-color, #0ea5e9)';
      case 'ACCEPTED': return 'var(--success-color, #22c55e)';
      case 'REJECTED': return 'var(--error-color, #ef4444)';
      case 'EXPIRED': return 'var(--text-muted, #94a3b8)';
      default: return 'var(--text-primary, #f8fafc)';
    }
  };

  const handleAcceptClick = () => {
    if (offer.status !== 'OFFERED') return;
    setShowConfirm(true);
  };

  const handleConfirmAccept = async () => {
    await onAccept(offer.id);
    setShowConfirm(false);
  };

  return (
    <div style={{
      background: offer.status === 'ACCEPTED' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(30, 41, 59, 0.7)',
      border: `1px solid ${offer.status === 'ACCEPTED' ? 'rgba(34, 197, 94, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
      borderRadius: '12px',
      padding: '24px',
      marginBottom: '16px',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {offer.status === 'ACCEPTED' && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '4px', height: '100%',
          background: '#22c55e'
        }} />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem', color: '#f8fafc' }}>
            {lender?.name || 'Loading Lender...'}
          </h3>
          {offer.valid_until && (
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              Valid until {new Date(offer.valid_until).toLocaleDateString()}
            </span>
          )}
        </div>
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.6)', 
          padding: '6px 12px', 
          borderRadius: '16px',
          border: `1px solid ${getStatusColor(offer.status)}`,
          color: getStatusColor(offer.status),
          fontSize: '0.8rem',
          fontWeight: 600,
          letterSpacing: '0.05em'
        }}>
          {offer.status}
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', background: 'rgba(15, 23, 42, 0.4)', padding: '16px', borderRadius: '8px' }}>
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Loan Amount</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#f8fafc' }}>
            ${offer.loan_amount.toLocaleString()}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Tenure</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 500, color: '#f8fafc' }}>
            {offer.tenure} months
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Interest Rate</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0ea5e9' }}>
            {offer.interest_rate}% <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>({offer.interest_rate_type})</span>
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Monthly EMI</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#f8fafc' }}>
            {offer.emi ? `$${offer.emi.toLocaleString()}` : 'TBD'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '16px' }}>
        <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Fees: ${offer.processing_fee.toLocaleString()} processing + ${offer.other_charges.toLocaleString()} other
        </div>
      </div>

      {offer.status === 'OFFERED' && !showConfirm && (
        <button 
          onClick={handleAcceptClick}
          disabled={isAccepting}
          style={{
            background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
            color: 'white', border: 'none', padding: '12px', borderRadius: '8px',
            fontWeight: 600, cursor: isAccepting ? 'not-allowed' : 'pointer', 
            marginTop: '8px',
            opacity: isAccepting ? 0.7 : 1
          }}
        >
          {isAccepting ? 'Processing...' : 'Accept This Offer'}
        </button>
      )}

      {showConfirm && (
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: '8px', 
          border: '1px solid #3b82f6', marginTop: '8px'
        }}>
          <p style={{ margin: '0 0 16px 0', color: '#f8fafc', fontSize: '0.95rem' }}>
            Are you sure you want to accept this offer from {lender?.name}? Other offers will be declined.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => setShowConfirm(false)}
              disabled={isAccepting}
              style={{
                flex: 1, background: 'transparent', color: '#f8fafc', 
                border: '1px solid rgba(255,255,255,0.2)', padding: '10px', borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button 
              onClick={handleConfirmAccept}
              disabled={isAccepting}
              style={{
                flex: 1, background: '#22c55e', color: 'white', 
                border: 'none', padding: '10px', borderRadius: '6px',
                fontWeight: 600, cursor: 'pointer'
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
