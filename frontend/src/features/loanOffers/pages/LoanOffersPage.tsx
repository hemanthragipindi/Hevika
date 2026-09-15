import { BriefcaseBusiness } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LoanOfferResponse } from '../../offers/types';
import { PublicLender } from '../../lenders/types';
import { loanOffersService } from '../../offers/services';
import { lendersService } from '../../lenders/services';
import { LoanOfferCard } from '../components/LoanOfferCard';

export const LoanOffersPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [offers, setOffers] = useState<LoanOfferResponse[]>([]);
  const [lenders, setLenders] = useState<PublicLender[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingOfferId, setAcceptingOfferId] = useState<string | null>(null);

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [offersData, lendersData] = await Promise.all([
        loanOffersService.getLoanOffers(id),
        lendersService.getPublicLenders()
      ]);
      setOffers(offersData);
      setLenders(lendersData);
    } catch (err: any) {
      setError(err.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleAcceptOffer = async (offerId: string) => {
    try {
      setAcceptingOfferId(offerId);
      await loanOffersService.acceptOffer(offerId);
      navigate(`/loan-applications/${id}/offer-accepted`);
    } catch (err: any) {
      alert(err.message || 'Failed to accept offer. Please try again.');
    } finally {
      setAcceptingOfferId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading loan offers...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
        <button 
          onClick={() => navigate(`/loan-applications/${id}`)}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to Details
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <button 
        onClick={() => navigate(`/loan-applications/${id}`)}
        style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}
      >
        ← Back to Application
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: '0 0 8px 0', color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>Loan Offers</h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>
            Review and compare offers from lenders. Accepting one will decline the rest.
          </p>
        </div>
      </div>

      {offers.length === 0 ? (
        <div style={{ 
          background: 'rgba(30, 41, 59, 0.5)', 
          borderRadius: '12px', 
          padding: '48px 24px', 
          textAlign: 'center',
          border: '1px dashed rgba(255,255,255,0.1)'
        }}>
          <BriefcaseBusiness size={48} style={{ marginBottom: '16px', opacity: 0.5 }} aria-hidden="true" />
          <h3 style={{ color: '#f8fafc', margin: '0 0 8px 0' }}>No offers yet</h3>
          <p style={{ color: '#94a3b8', margin: 0 }}>
            We're still waiting for lenders to respond to your application.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {offers.map(offer => {
            const lender = lenders.find(l => l.id === offer.lender_id);
            return (
              <LoanOfferCard 
                key={offer.id} 
                offer={offer} 
                lender={lender} 
                onAccept={handleAcceptOffer}
                isAccepting={acceptingOfferId === offer.id}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
