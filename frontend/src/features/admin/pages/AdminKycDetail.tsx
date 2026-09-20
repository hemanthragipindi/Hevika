import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApplicationDetails } from '../hooks/useAdminKyc';
import { adminApi } from '../../../services/adminApi';
import { api } from '../../../services/api';
import { CreditTerm } from '@hevika/shared';
import { useQuery } from '@tanstack/react-query';
import { InputField } from '../../../components/ui/InputField';

const AdminUserRepayments: React.FC<{ userId: string }> = ({ userId }) => {
  const { data: repayments, isLoading } = useQuery({
    queryKey: ['admin_user_repayments', userId],
    queryFn: () => adminApi.getUserRepayments(userId),
    enabled: !!userId,
  });

  if (isLoading) return <p>Loading repayments...</p>;
  if (!repayments || repayments.length === 0) return <p style={{ color: 'var(--text-secondary)' }}>No repayments found.</p>;

  return (
    <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ borderBottom: '1px solid var(--border)' }}>
          <th style={{ padding: '0.5rem 0' }}>Due Date</th>
          <th style={{ padding: '0.5rem 0' }}>Total Due</th>
          <th style={{ padding: '0.5rem 0' }}>Remaining</th>
          <th style={{ padding: '0.5rem 0' }}>Status</th>
        </tr>
      </thead>
      <tbody>
        {repayments.map(r => (
          <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
            <td style={{ padding: '0.5rem 0' }}>{new Date(r.due_date).toLocaleDateString()}</td>
            <td style={{ padding: '0.5rem 0' }}>₹{r.total_due}</td>
            <td style={{ padding: '0.5rem 0' }}>₹{r.remaining_amount}</td>
            <td style={{ padding: '0.5rem 0' }}>
              <span className="status-badge" style={{ 
                backgroundColor: r.status === 'PAID' ? 'var(--success)' : 
                                 r.status === 'PARTIAL' ? 'var(--warning)' : 'var(--primary)',
                color: 'white'
              }}>
                {r.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};


export const AdminKycDetail: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { data: application, isLoading, error, refetch } = useApplicationDetails(userId || '');
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [creditLimit, setCreditLimit] = useState<number | ''>('');
  const [availableTerms, setAvailableTerms] = useState<CreditTerm[]>([]);
  const [selectedTermIds, setSelectedTermIds] = useState<Set<string>>(new Set());

  React.useEffect(() => {
    // Fetch active credit terms
    api.get('/admin/kyc/settings/credit-terms').then(res => {
      setAvailableTerms(res.data.filter((t: CreditTerm) => t.status === 'ACTIVE'));
    }).catch(err => console.error(err));
  }, []);

  if (isLoading) return <div className="page-container"><p>Loading details...</p></div>;
  if (error || !application) return <div className="page-container"><p className="error">{error || 'Not found'}</p></div>;

  const handleViewDocument = async (documentId: string) => {
    try {
      const { url } = await adminApi.viewDocument(documentId);
      setViewingDocUrl(url);
    } catch (err: any) {
      alert(err.message || 'Failed to open document');
    }
  };

  const handleDocumentDecision = async (documentId: string, decision: 'VERIFIED' | 'REJECTED') => {
    const reason = decision === 'REJECTED' ? prompt('Please enter a rejection reason:') : 'Verified by admin';
    if (decision === 'REJECTED' && !reason) return;

    try {
      setIsSubmitting(true);
      await adminApi.decideDocument(application.user_id, documentId, decision, reason || undefined);
      await refetch();
    } catch (err: any) {
      alert(err.message || 'Failed to submit decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplicationDecision = async (decision: 'APPROVED' | 'REJECTED') => {
    if (decision === 'APPROVED') {
      if (!creditLimit || creditLimit <= 0) {
        alert("Please enter a valid credit limit.");
        return;
      }
      if (selectedTermIds.size === 0) {
        alert("Please select at least one credit term.");
        return;
      }
    }
    const reason = decision === 'REJECTED' ? prompt('Please enter a rejection reason for the entire application:') : 'Application approved';
    if (decision === 'REJECTED' && !reason) return;

    try {
      setIsSubmitting(true);
      await adminApi.decideApplication(
        application.user_id, 
        decision, 
        reason || undefined, 
        decision === 'APPROVED' ? Number(creditLimit) : undefined,
        decision === 'APPROVED' ? Array.from(selectedTermIds) : undefined
      );
      alert(`Application ${decision}`);
      navigate('/admin/kyc');
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to submit decision';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container responsive-flex">
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Header */}
        <div className="card" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <h1 style={{ margin: '0 0 0.5rem 0' }}>{application.first_name} {application.last_name}</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>DOB: {application.dob ? new Date(application.dob).toLocaleDateString() : 'N/A'}</p>
          <div style={{ marginTop: '1rem' }}>
            <span className="status-badge" style={{ 
              backgroundColor: application.kyc_status === 'APPROVED' ? 'var(--success)' : 
                               application.kyc_status === 'REJECTED' ? 'var(--error)' : 'var(--warning)',
              color: 'white'
            }}>
              {application.kyc_status}
            </span>
          </div>
        </div>

        {/* Personal Details */}
        <div className="card">
          <h3 style={{ margin: '0 0 1rem 0' }}>Personal Details</h3>
          <table style={{ width: '100%', textAlign: 'left' }}>
            <tbody>
              <tr><th style={{ width: '150px', padding: '0.5rem 0' }}>Name</th><td>{application.first_name} {application.last_name}</td></tr>
              <tr><th style={{ padding: '0.5rem 0' }}>DOB</th><td>{application.dob ? new Date(application.dob).toLocaleDateString() : 'N/A'}</td></tr>
              <tr><th style={{ padding: '0.5rem 0' }}>Gender</th><td>{application.gender || 'N/A'}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Documents */}
        <div className="card">
          <h3 style={{ margin: '0 0 1rem 0' }}>Uploaded Documents</h3>
          <div className="stack-v" style={{ gap: '1.5rem' }}>
            {application.documents.map(doc => (
              <div key={doc.id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem' }}>
                <div className="stack-h" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div className="stack-h" style={{ gap: '1rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>{doc.kyc_type}</span>
                    <span className="status-badge">{doc.status}</span>
                  </div>
                  {doc.document_id && (
                    <button className="btn btn-secondary" onClick={() => handleViewDocument(doc.document_id!)}>
                      View Document
                    </button>
                  )}
                </div>

                {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
                  <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '4px', marginBottom: '1rem' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem' }}>Extracted Data</h4>
                    <pre style={{ margin: 0, fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                      {JSON.stringify(doc.extracted_data, null, 2)}
                    </pre>
                    {doc.match_result && (
                      <>
                        <h4 style={{ margin: '1rem 0 0.5rem 0', fontSize: '0.875rem' }}>Matching Result</h4>
                        <pre style={{ margin: 0, fontSize: '0.875rem', color: doc.match_result.name_match === false || doc.match_result.dob_match === false ? 'var(--error)' : 'var(--success)' }}>
                          {JSON.stringify(doc.match_result, null, 2)}
                        </pre>
                      </>
                    )}
                  </div>
                )}

                {doc.status === 'UNDER_REVIEW' && (
                  <div className="stack-h" style={{ gap: '1rem' }}>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => handleDocumentDecision(doc.id, 'VERIFIED')}
                      disabled={isSubmitting}
                    >Verify</button>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => handleDocumentDecision(doc.id, 'REJECTED')}
                      style={{ color: 'var(--error)', borderColor: 'var(--error)' }}
                      disabled={isSubmitting}
                    >Reject</button>
                  </div>
                )}
              </div>
            ))}
            
            {application.documents.length === 0 && (
              <p style={{ color: 'var(--text-secondary)' }}>No documents uploaded.</p>
            )}
          </div>
        </div>

        {/* Overall Decision */}
        {application.kyc_status === 'UNDER_REVIEW' && (
          <div className="card stack-v" style={{ gap: '1rem', border: '2px solid var(--primary)', backgroundColor: 'var(--bg-secondary)' }}>
            <h3 style={{ margin: 0 }}>Credit Decision</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Verify all documents before making a final decision. Assign a maximum credit limit upon approval.
            </p>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                Maximum Credit Limit (₹)
              </label>
              <InputField 
                type="number" 
                value={creditLimit}
                onChange={(e) => setCreditLimit(Number(e.target.value))}
                style={{ fontSize: '1.25rem', padding: '0.75rem', maxWidth: '300px' }}
                placeholder="e.g. 50000"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                Assign Credit Terms
              </label>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                Select which loan products (terms) this borrower is eligible for.
              </p>
              
              <div className="stack-v" style={{ gap: '0.5rem' }}>
                {availableTerms.map(term => (
                  <label key={term.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <InputField 
                      type="checkbox" 
                      checked={selectedTermIds.has(term.id)}
                      onChange={(e) => {
                        const newSet = new Set(selectedTermIds);
                        if (e.target.checked) newSet.add(term.id);
                        else newSet.delete(term.id);
                        setSelectedTermIds(newSet);
                      }}
                    />
                    {term.tenure_months} Months @ {term.interest_rate}% Interest
                  </label>
                ))}
                {availableTerms.length === 0 && (
                  <p style={{ color: 'var(--error)' }}>No active credit terms found in Settings.</p>
                )}
              </div>
            </div>

            <div className="stack-h" style={{ gap: '1rem' }}>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1, padding: '1rem' }}
                onClick={() => handleApplicationDecision('APPROVED')}
                disabled={isSubmitting}
              >Approve KYC & Assign Limit</button>
              <button 
                className="btn btn-secondary" 
                style={{ flex: 1, color: 'var(--error)', borderColor: 'var(--error)', padding: '1rem' }}
                onClick={() => handleApplicationDecision('REJECTED')}
                disabled={isSubmitting}
              >Reject Application</button>
            </div>
          </div>
        )}

        {/* Repayments Section */}
        {application.kyc_status === 'APPROVED' && (
          <div className="card">
            <h3 style={{ margin: '0 0 1rem 0' }}>Borrower Repayments</h3>
            <AdminUserRepayments userId={application.user_id} />
          </div>
        )}
      </div>

      {/* Document Viewer Sidebar */}
      {viewingDocUrl && (
        <div style={{ flex: 1, width: '100%', maxWidth: '600px', backgroundColor: 'black', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
          <div style={{ position: 'absolute', top: '1rem', right: '1rem', zIndex: 10 }}>
            <button className="btn btn-secondary" onClick={() => setViewingDocUrl(null)}>Close</button>
          </div>
          {/* Attempting to render as image first, fallback to object if PDF */}
          <object data={viewingDocUrl} style={{ width: '100%', height: '100%', minHeight: '600px' }}>
            <img src={viewingDocUrl} alt="Document" style={{ width: '100%', objectFit: 'contain' }} />
          </object>
        </div>
      )}
    </div>
  );
};
