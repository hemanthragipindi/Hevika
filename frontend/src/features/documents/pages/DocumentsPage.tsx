import React, { useState, useEffect } from 'react';
import { Document, DocumentType } from '../types';
import { documentsService } from '../services';
import { VerificationSummary } from '../components/VerificationSummary';
import { DocumentUploader } from '../components/DocumentUploader';
import { DocumentCard } from '../components/DocumentCard';
import '../styles/documents.css';

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [typesData, docsData] = await Promise.all([
        documentsService.getTypes(),
        documentsService.getDocuments()
      ]);
      setDocumentTypes(typesData);
      setDocuments(docsData);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load documents data. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpload = async (documentTypeCode: string, file: File) => {
    setIsUploading(true);
    try {
      await documentsService.uploadDocument(documentTypeCode, file);
      // Refresh documents after upload
      const docsData = await documentsService.getDocuments();
      setDocuments(docsData);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="documents-page-container">
        <div className="documents-header">
          <h1>Documents</h1>
          <p>Loading documents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="documents-page-container">
        <div className="documents-header">
          <h1>Documents</h1>
          <p style={{ color: '#ef4444' }}>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Documents</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Manage your identity and financial documents</p>
      </div>

      <VerificationSummary documents={documents} documentTypes={documentTypes} />

      <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))' }}>
        <div>
          <DocumentUploader 
            documentTypes={documentTypes} 
            onUpload={handleUpload} 
            isUploading={isUploading}
          />
        </div>

        <div className="stack-v">
          <div className="section">
            <h2 className="section-subtitle" style={{ margin: 0 }}>My Documents</h2>
          </div>
          
          {documents.length === 0 ? (
            <div className="card stack-v" style={{ alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', textAlign: 'center', border: '1px dashed var(--border)', background: 'transparent' }}>
              <div style={{ fontSize: '3rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>📂</div>
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>No Documents Yet</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0, maxWidth: '300px' }}>Upload your first document using the form to get verified.</p>
            </div>
          ) : (
            <div className="stack-v" style={{ gap: '16px' }}>
              {documents.map(doc => (
                <DocumentCard 
                  key={doc.id} 
                  document={doc} 
                  documentTypes={documentTypes} 
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
