import React, { useState, useRef } from 'react';
import { DocumentType } from '../types';
import { FileText, Upload, X } from 'lucide-react';
import '../styles/documents.css';

interface DocumentUploaderProps {
  documentTypes: DocumentType[];
  onUpload: (documentTypeCode: string, file: File) => Promise<void>;
  isUploading: boolean;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({ 
  documentTypes, 
  onUpload, 
  isUploading 
}) => {
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const validateFile = (file: File): boolean => {
    setError(null);
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setError('Invalid file type. Only PDF, JPG, and PNG are allowed.');
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large. Maximum size is 10MB.');
      return false;
    }
    return true;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedType) {
      setError('Please select a document type.');
      return;
    }
    if (!selectedFile) {
      setError('Please select a file to upload.');
      return;
    }
    try {
      await onUpload(selectedType, selectedFile);
      // Reset on success
      setSelectedFile(null);
      setSelectedType('');
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.');
    }
  };

  return (
    <div className="card stack-v">
      <h2 className="section-subtitle" style={{ margin: 0 }}>Upload Document</h2>
      
      <div className="stack-v" style={{ gap: '0.5rem' }}>
        <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Document Type</label>
        <select 
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          disabled={isUploading}
          style={{
            padding: '0.75rem 1rem', background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: '1rem', outline: 'none'
          }}
        >
          <option value="" disabled>Select document type</option>
          {documentTypes.map(type => (
            <option key={type.code} value={type.code}>{type.name}</option>
          ))}
        </select>
      </div>

      {!selectedFile ? (
        <div 
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={onButtonClick}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleChange}
            style={{ display: 'none' }}
          />
          <Upload className="dropzone-icon" size={32} aria-hidden="true" />
          <div className="dropzone-text">
            <span className="dropzone-main">Drag & Drop your document</span>
            <span className="dropzone-sub">or click to browse</span>
          </div>
          <span className="dropzone-sub" style={{ marginTop: '0.5rem' }}>PDF, JPG, PNG (Max 10MB)</span>
        </div>
      ) : (
        <div className="file-selected" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
          <div className="file-info">
            <FileText className="document-icon" size={24} aria-hidden="true" />
            <div>
              <div className="file-name">{selectedFile.name}</div>
              <div className="file-size">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</div>
            </div>
          </div>
          <button className="remove-file" onClick={removeFile} disabled={isUploading}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {error && <div className="upload-error" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)' }}>{error}</div>}

      <button 
        className="btn btn-primary btn-full-width"
        onClick={handleUploadSubmit}
        disabled={!selectedFile || !selectedType || isUploading}
      >
        {isUploading ? 'Uploading...' : 'Upload Document'}
      </button>
    </div>
  );
};
