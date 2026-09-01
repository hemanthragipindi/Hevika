import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyKyc, useSubmitDocument, useSubmitKycPackage } from '../hooks/useKyc';
import { documentsService } from '../../documents/services';
import { Document } from '../../documents/types';
import { userApi, UserProfileUpdate } from '../../../services/userApi';
import { useAuthStore } from '../../../store/authStore';
import '../../documents/styles/documents.css';

const KYC_IDENTITY_DOCS = [
  { id: 'PAN', title: 'PAN Card', icon: '🪪' },
  { id: 'AADHAAR', title: 'Aadhaar / ID', icon: '🆔' },
];

const KYC_ADDITIONAL_DOCS = [
  { id: 'ADDRESS_PROOF', title: 'Address Proof', icon: '🏠' },
  { id: 'INCOME_PROOF', title: 'Income Proof', icon: '📄' },
];

export const KycDocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 State
  const [personalDetails, setPersonalDetails] = useState<UserProfileUpdate>({
    first_name: '',
    last_name: '',
    dob: '',
    gender: 'MALE',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const { data: kycRecords, isLoading: isLoadingKyc, refetch: refetchKyc } = useMyKyc();
  const submitDocMutation = useSubmitDocument();
  const submitPackageMutation = useSubmitKycPackage();

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await documentsService.getDocuments();
        setDocuments(docs);
      } catch (err) {
        console.error('Failed to load documents', err);
      } finally {
        setIsLoadingDocs(false);
      }
    };
    fetchDocs();
  }, []);

  const getDocumentStatus = (docId: string) => {
    const kycRecord = kycRecords?.find(k => k.kyc_type === docId);
    if (kycRecord) {
      if (kycRecord.status === 'VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: 'var(--success)', provider: (kycRecord as any).attempts?.[0]?.provider_id };
      if (kycRecord.status === 'MOCK_VERIFIED') return { state: 'MOCK_VERIFIED', label: 'Mock Verified', color: 'var(--success)' };
      if (kycRecord.status === 'REJECTED') return { state: 'REJECTED', label: 'Rejected', color: 'var(--error)' };
      if (kycRecord.status === 'UNDER_REVIEW') return { state: 'UNDER_REVIEW', label: 'Under review', color: 'var(--warning)' };
      return { state: kycRecord.status, label: kycRecord.status, color: 'var(--primary)' };
    }
    
    const doc = documents?.find(d => d.document_type_id === docId);
    if (doc) {
      return { state: 'UPLOADED', label: 'Uploaded', color: 'var(--primary)', documentId: doc.id };
    }
    
    return { state: 'NOT_UPLOADED', label: 'Not verified', color: 'var(--text-tertiary)' };
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await userApi.updateProfile(personalDetails);
      setCurrentStep(2);
    } catch (err: any) {
      alert(err?.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, docId: string, useMockProvider: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingDocId(docId);
      const doc = await documentsService.uploadDocument(docId, file);
      
      // Trigger Verification Provider automatically after upload
      await submitDocMutation.mutateAsync({
        kyc_type: docId,
        document_id: doc.id,
        provider: useMockProvider ? 'MOCK' : 'MANUAL'
      });

      const docs = await documentsService.getDocuments();
      setDocuments(docs);
      await refetchKyc();
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Failed to upload/verify document.');
    } finally {
      setUploadingDocId(null);
      e.target.value = '';
    }
  };

  const handleSubmitKyc = async () => {
    try {
      await submitPackageMutation.mutateAsync();
      alert('Your KYC documents have been submitted for review.');
      navigate('/dashboard');
    } catch (error: any) {
      console.error(error);
      alert(error?.message || 'Failed to submit KYC.');
    }
  };

  if (isLoadingDocs || isLoadingKyc) {
    return <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><p>Loading KYC data...</p></div>;
  }

  // If they are already under review, don't let them edit
  if (user?.kyc_status === 'UNDER_REVIEW' || user?.kyc_status === 'APPROVED') {
    return (
      <div className="page-container" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: '3rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{user?.kyc_status === 'APPROVED' ? '✅' : '⏳'}</div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>
            {user?.kyc_status === 'APPROVED' ? 'KYC Approved' : 'KYC Under Review'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            {user?.kyc_status === 'APPROVED' 
              ? 'Your identity has been verified. You can now explore your credit options.' 
              : 'We are currently verifying your documents. We will notify you once the review is complete.'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ padding: '0.75rem 2rem' }}>Go to Dashboard</button>
        </div>
      </div>
    );
  }

  const renderDocumentList = (docs: typeof KYC_IDENTITY_DOCS) => {
    return docs.map((req, index) => {
      const status = getDocumentStatus(req.id);
      const isUploading = uploadingDocId === req.id;

      return (
        <React.Fragment key={req.id}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{ fontSize: '1.75rem', width: '48px', height: '48px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{req.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '1.1rem' }}>{req.title}</div>
                  <div style={{ fontSize: '0.85rem', color: status.color, marginTop: '0.25rem', fontWeight: 500 }}>
                    Status: {status.label}
                  </div>
                </div>
              </div>
            </div>

            {(status.state === 'NOT_UPLOADED' || status.state === 'REJECTED') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                <label 
                  className="btn btn-secondary" 
                  style={{ 
                    cursor: isUploading ? 'wait' : 'pointer', 
                    width: '100%', 
                    textAlign: 'center', 
                    padding: '1rem', 
                    border: '2px dashed var(--border)',
                    backgroundColor: 'var(--bg-secondary)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {isUploading ? (
                    <span style={{ color: 'var(--primary)' }}>Uploading...</span>
                  ) : (
                    <span style={{ color: 'var(--text-primary)' }}>Click to Upload Document</span>
                  )}
                  <input type="file" style={{ display: 'none' }} onChange={(e) => handleFileChange(e, req.id, false)} disabled={isUploading} />
                </label>
              </div>
            )}
            
            {status.state === 'REJECTED' && (
              <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <span style={{ color: 'var(--error)', fontSize: '0.9rem', fontWeight: 500 }}>Verification failed. Please ensure the document is clear and matches your details.</span>
              </div>
            )}
          </div>
          {index < docs.length - 1 && <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />}
        </React.Fragment>
      );
    });
  }

  const progressPercent = (currentStep / 4) * 100;

  return (
    <div className="page-container" style={{ maxWidth: '700px', margin: '0 auto', paddingTop: '2rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Complete your KYC</h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          <span>Step {currentStep} of 4</span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', backgroundColor: 'var(--primary)', transition: 'width 0.3s ease' }} />
        </div>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        
        {currentStep === 1 && (
          <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} onSubmit={handleProfileSubmit}>
            <h3 style={{ fontSize: '1.5rem', margin: 0 }}>Personal Details</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Ensure these match your official identity documents.</p>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>First Name</label>
                <input type="text" className="input-field" required value={personalDetails.first_name} onChange={e => setPersonalDetails({...personalDetails, first_name: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Last Name</label>
                <input type="text" className="input-field" required value={personalDetails.last_name} onChange={e => setPersonalDetails({...personalDetails, last_name: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
            </div>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Date of Birth</label>
                <input type="date" className="input-field" required value={personalDetails.dob} onChange={e => setPersonalDetails({...personalDetails, dob: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Gender</label>
                <select className="input-field" value={personalDetails.gender} onChange={e => setPersonalDetails({...personalDetails, gender: e.target.value})} style={{ padding: '0.75rem' }}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={isSavingProfile} style={{ padding: '0.75rem 2rem' }}>
                {isSavingProfile ? 'Saving...' : 'Continue'}
              </button>
            </div>
          </form>
        )}

        {currentStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0' }}>Identity Documents</h3>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem 0' }}>Upload clear photos of your official ID.</p>
            
            {renderDocumentList(KYC_IDENTITY_DOCS)}
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(1)} style={{ padding: '0.75rem 2rem' }}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1, padding: '0.75rem 2rem' }} onClick={() => setCurrentStep(3)}>Continue</button>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0' }}>Address & Income Proof</h3>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem 0' }}>Required to calculate your eligible credit limit.</p>

            {renderDocumentList(KYC_ADDITIONAL_DOCS)}
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(2)} style={{ padding: '0.75rem 2rem' }}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1, padding: '0.75rem 2rem' }} onClick={() => setCurrentStep(4)}>Continue</button>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h3 style={{ fontSize: '1.5rem', margin: 0 }}>Review & Submit</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Please review your verification statuses below before submitting to our team.</p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 500 }}>Personal Details</span>
                <span style={{ color: 'var(--success)', fontWeight: 600 }}>✓ Complete</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 500 }}>PAN Verification</span>
                <span style={{ fontWeight: 600, color: ['VERIFIED', 'MOCK_VERIFIED', 'UNDER_REVIEW', 'UPLOADED'].includes(getDocumentStatus('PAN').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('PAN').label}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 500 }}>Identity / Aadhaar</span>
                <span style={{ fontWeight: 600, color: ['VERIFIED', 'MOCK_VERIFIED', 'UNDER_REVIEW', 'UPLOADED'].includes(getDocumentStatus('AADHAAR').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('AADHAAR').label}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 500 }}>Address Proof</span>
                <span style={{ fontWeight: 600, color: ['VERIFIED', 'MOCK_VERIFIED', 'UNDER_REVIEW', 'UPLOADED'].includes(getDocumentStatus('ADDRESS_PROOF').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('ADDRESS_PROOF').label}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 500 }}>Income Proof</span>
                <span style={{ fontWeight: 600, color: ['VERIFIED', 'MOCK_VERIFIED', 'UNDER_REVIEW', 'UPLOADED'].includes(getDocumentStatus('INCOME_PROOF').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('INCOME_PROOF').label}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(3)} style={{ padding: '0.75rem 2rem' }}>Back</button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1, padding: '0.75rem 2rem' }} 
                onClick={handleSubmitKyc}
                disabled={submitPackageMutation.isPending}
              >
                {submitPackageMutation.isPending ? 'Submitting to Review...' : 'Submit KYC'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
