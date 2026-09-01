import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductSelection } from '../components/ProductSelection';
import { LoanDetailsForm } from '../components/LoanDetailsForm';
import { DocumentUploadStep } from '../components/DocumentUploadStep';
import { EligibilityPreview } from '../components/EligibilityPreview';
import { ReviewSubmit } from '../components/ReviewSubmit';
import { api } from '../../../services/api';
import { loanApplicationService } from '../../../services/loanApplications';
import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';
import { LoanProductAvailable, LoanApplicationCreate } from '../types';

export const LoanApplicationPage = () => {
  const navigate = useNavigate();
  const { journeyData } = useBorrowerJourney();
  const availableCredit = journeyData?.credit ? Number(journeyData.credit.available_credit) : undefined;
  
  const [step, setStep] = useState(1);
  const [products, setProducts] = useState<LoanProductAvailable[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<LoanProductAvailable | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const availableProducts = await loanApplicationService.getAvailableProducts();
        setProducts(availableProducts);
        
        const draftId = localStorage.getItem('draft_application_id');
        if (draftId) {
          try {
            const draft = await loanApplicationService.getApplication(draftId);
            if (draft.status === 'DRAFT') {
              setApplicationId(draft.id);
              const prod = availableProducts.find(p => p.id === draft.loan_product_id);
              if (prod) {
                setSelectedProduct(prod);
                setStep(3); // Go to Document Upload since DRAFT is already created
              }
            } else {
              localStorage.removeItem('draft_application_id');
            }
          } catch (e) {
            localStorage.removeItem('draft_application_id');
          }
        }
      } catch (err) {
        setError('Failed to load loan products');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleProductSelect = (product: LoanProductAvailable) => {
    setSelectedProduct(product);
    setStep(2);
  };

  const handleLoanDetailsSubmit = async (data: LoanApplicationCreate) => {
    try {
      setLoading(true);
      const app = await loanApplicationService.createApplication(data);
      setApplicationId(app.id);
      localStorage.setItem('draft_application_id', app.id);
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create application');
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentSuccess = () => {
    setStep(4);
  };

  const handleEligibilitySuccess = () => {
    setStep(5);
  };

  const handleSubmitSuccess = () => {
    localStorage.removeItem('draft_application_id');
    navigate(`/loan-application/${applicationId}`);
  };

  if (loading && step === 1) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ padding: '0.5rem', backgroundColor: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <span>←</span> Back to Dashboard
        </button>
      </div>

      <div style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
        {/* Simple Progress Bar */}
        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '2px', backgroundColor: 'var(--border-color)', zIndex: -1 }}></div>
        <div style={{ position: 'absolute', top: '50%', left: 0, right: `${100 - ((step - 1) / 4) * 100}%`, height: '2px', backgroundColor: 'var(--accent-primary)', zIndex: -1, transition: 'right 0.3s' }}></div>
        
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} style={{ 
            width: '32px', height: '32px', borderRadius: '50%', 
            backgroundColor: step >= s ? 'var(--accent-primary)' : 'var(--bg-secondary)', 
            color: step >= s ? 'white' : 'var(--text-secondary)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 600, border: `2px solid ${step >= s ? 'var(--accent-primary)' : 'var(--border-color)'}`
          }}>
            {s}
          </div>
        ))}
      </div>

      {error && step === 2 && (
        <div style={{ padding: '1rem', backgroundColor: 'var(--error-color)', color: 'white', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {step === 1 && (
        <ProductSelection products={products} onSelect={handleProductSelect} />
      )}
      {step === 2 && selectedProduct && (
        <LoanDetailsForm 
          product={selectedProduct} 
          availableCredit={availableCredit}
          onSubmit={handleLoanDetailsSubmit} 
          onBack={() => setStep(1)} 
        />
      )}
      {step === 3 && applicationId && (
        <DocumentUploadStep 
          applicationId={applicationId} 
          onSuccess={handleDocumentSuccess} 
          onBack={() => setStep(2)} 
        />
      )}
      {step === 4 && applicationId && selectedProduct && (
        <EligibilityPreview 
          productId={selectedProduct.id} 
          onSuccess={handleEligibilitySuccess} 
          onBack={() => setStep(3)} 
        />
      )}
      {step === 5 && applicationId && selectedProduct && (
        <ReviewSubmit 
          applicationId={applicationId} 
          product={selectedProduct} 
          onSuccess={handleSubmitSuccess} 
          onBack={() => setStep(4)} 
        />
      )}
    </div>
  );
};
