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
      if (kycRecord.status === 'VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: 'var(--success)', provider: kycRecord.attempts?.[0]?.provider_id };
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
  if (user?.kyc_status === 'UNDER_REVIEW') {
    return (
      <div className="page-container">
        <div className="card stack-v" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem' }}>
          <span style={{ fontSize: '3rem' }}>⏳</span>
          <h2 style={{ marginTop: '1rem' }}>KYC Under Review</h2>
          <p style={{ color: 'var(--text-secondary)' }}>We are currently verifying your details. We will notify you once complete.</p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ marginTop: '2rem' }}>Go to Dashboard</button>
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
          <div className="stack-v" style={{ gap: '0.5rem', marginBottom: '1rem' }}>
            <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="stack-h" style={{ gap: '1rem', alignItems: 'center' }}>
                <div style={{ fontSize: '1.5rem' }}>{req.icon}</div>
                <div className="stack-v">
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{req.title}</span>
                  <span className="status-badge" style={{ backgroundColor: 'transparent', padding: 0, color: status.color }}>
                    Status: {status.label}
                  </span>
                </div>
              </div>
            </div>

            {(status.state === 'NOT_UPLOADED' || status.state === 'REJECTED') && (
              <div className="stack-v" style={{ gap: '0.5rem', marginTop: '0.5rem' }}>
                <button className="btn btn-secondary" style={{ opacity: 0.5, cursor: 'not-allowed' }} disabled>
                  Verify using DigiLocker (Coming Soon)
                </button>
                <div className="stack-h" style={{ gap: '0.5rem' }}>
                  <label className="btn btn-secondary" style={{ cursor: 'pointer', flex: 1, textAlign: 'center' }}>
                    {isUploading ? 'Uploading...' : 'Manual Upload'}
                    <input type="file" style={{ display: 'none' }} onChange={(e) => handleFileChange(e, req.id, false)} disabled={isUploading} />
                  </label>
                  {/* Development ONLY Mock Verification trigger */}
                  <label className="btn btn-secondary" style={{ cursor: 'pointer', flex: 1, textAlign: 'center', border: '1px dashed var(--accent-primary)', color: 'var(--accent-primary)' }}>
                    {isUploading ? '...' : 'Dev: Mock Verify'}
                    <input type="file" style={{ display: 'none' }} onChange={(e) => handleFileChange(e, req.id, true)} disabled={isUploading} />
                  </label>
                </div>
              </div>
            )}
            
            {status.state === 'REJECTED' && (
              <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem', borderRadius: '4px' }}>
                <span style={{ color: 'var(--error)', fontSize: '0.875rem' }}>Verification failed. Please ensure the document is clear and matches your details.</span>
              </div>
            )}
          </div>
          {index < docs.length - 1 && <div style={{ height: '1px', backgroundColor: 'var(--border)', margin: '1rem 0' }} />}
        </React.Fragment>
      );
    });
  }

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Complete your KYC</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Step {currentStep} of 4</p>
      </div>

      <div className="card stack-v" style={{ gap: '1.5rem' }}>
        
        {currentStep === 1 && (
          <form className="stack-v" style={{ gap: '1rem' }} onSubmit={handleProfileSubmit}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0 }}>Personal Details</h3>
            <div className="form-group">
              <label>First Name</label>
              <input type="text" className="input-field" required value={personalDetails.first_name} onChange={e => setPersonalDetails({...personalDetails, first_name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input type="text" className="input-field" required value={personalDetails.last_name} onChange={e => setPersonalDetails({...personalDetails, last_name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Date of Birth</label>
              <input type="date" className="input-field" required value={personalDetails.dob} onChange={e => setPersonalDetails({...personalDetails, dob: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select className="input-field" value={personalDetails.gender} onChange={e => setPersonalDetails({...personalDetails, gender: e.target.value})}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={isSavingProfile}>{isSavingProfile ? 'Saving...' : 'Continue'}</button>
          </form>
        )}

        {currentStep === 2 && (
          <div className="stack-v">
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: '0 0 1.5rem 0' }}>Identity Documents</h3>
            {renderDocumentList(KYC_IDENTITY_DOCS)}
            <div className="stack-h" style={{ gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(1)}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setCurrentStep(3)}>Continue</button>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="stack-v">
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: '0 0 1.5rem 0' }}>Address & Income Proof</h3>
            {renderDocumentList(KYC_ADDITIONAL_DOCS)}
            <div className="stack-h" style={{ gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(2)}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setCurrentStep(4)}>Continue</button>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="stack-v" style={{ gap: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0 }}>Review & Submit</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Please review your verification statuses below.</p>
            
            <div className="stack-v" style={{ gap: '0.5rem', backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px' }}>
              <div className="stack-h" style={{ justifyContent: 'space-between' }}>
                <span>Personal Details</span>
                <span style={{ color: 'var(--success)' }}>✓ Complete</span>
              </div>
              <div className="stack-h" style={{ justifyContent: 'space-between' }}>
                <span>PAN Verification</span>
                <span style={{ color: ['VERIFIED', 'MOCK_VERIFIED'].includes(getDocumentStatus('PAN').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('PAN').label}
                </span>
              </div>
              <div className="stack-h" style={{ justifyContent: 'space-between' }}>
                <span>Identity / Aadhaar</span>
                <span style={{ color: ['VERIFIED', 'MOCK_VERIFIED'].includes(getDocumentStatus('AADHAAR').state) ? 'var(--success)' : 'var(--warning)' }}>
                  {getDocumentStatus('AADHAAR').label}
                </span>
              </div>
            </div>

            <div className="stack-h" style={{ gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(3)}>Back</button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }} 
                onClick={handleSubmitKyc}
                disabled={submitPackageMutation.isPending}
              >
                {submitPackageMutation.isPending ? 'Submitting...' : 'Submit KYC'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
