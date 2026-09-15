import { Check } from 'lucide-react';
import { useState } from 'react';
import { loanApplicationService } from '../../../services/loanApplications';
import { documentsService } from '../../documents/services';

interface DocumentUploadStepProps {
  applicationId: string;
  onSuccess: () => void;
  onBack: () => void;
}

export const DocumentUploadStep = ({ applicationId, onSuccess, onBack }: DocumentUploadStepProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState('IDENTITY');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<{ id: string, name: string }[]>([]);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const doc = await documentsService.uploadDocument(docType, file);
      setUploadedDocs([...uploadedDocs, { id: doc.id, name: file.name }]);
      setFile(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleContinue = async () => {
    if (uploadedDocs.length === 0) {
      setError('Please upload at least one document to proceed.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await loanApplicationService.attachDocuments(applicationId, uploadedDocs.map(d => d.id));
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to attach documents');
      setUploading(false);
    }
  };

  return (
    <div className="dashboard-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>Upload Documents</h2>
      
      {error && (
        <div style={{ padding: '1rem', backgroundColor: 'var(--error-color)', color: 'white', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Document Type</label>
          <select 
            value={docType} 
            onChange={(e) => setDocType(e.target.value)}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
          >
            <option value="IDENTITY">Identity Proof (Aadhaar, PAN, etc.)</option>
            <option value="ADDRESS">Address Proof</option>
            <option value="INCOME">Income Proof (Payslips, Bank Statement)</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>File</label>
          <input 
            type="file" 
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
          />
        </div>

        <button 
          onClick={handleUpload}
          disabled={!file || uploading}
          style={{ 
            padding: '0.75rem', 
            backgroundColor: 'var(--accent-secondary)', 
            color: 'white', 
            border: 'none', 
            borderRadius: '6px', 
            fontWeight: 600,
            cursor: (!file || uploading) ? 'not-allowed' : 'pointer',
            opacity: (!file || uploading) ? 0.7 : 1
          }}
        >
          {uploading && file ? 'Uploading...' : 'Upload Document'}
        </button>
      </div>

      {uploadedDocs.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Uploaded Documents</h3>
          <ul style={{ listStyleType: 'none', padding: 0 }}>
            {uploadedDocs.map((doc, idx) => (
              <li key={idx} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                <Check size={15} aria-hidden="true" /> {doc.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          type="button" 
          onClick={onBack}
          style={{ flex: 1, padding: '0.75rem', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
        >
          Back
        </button>
        <button 
          onClick={handleContinue}
          disabled={uploading}
          style={{ flex: 1, padding: '0.75rem', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.7 : 1 }}
        >
          Continue
        </button>
      </div>
    </div>
  );
};
