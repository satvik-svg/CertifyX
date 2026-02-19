import React, { useCallback, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';

interface CertificateUploaderProps {
    onFileSelect: (file: File) => void;
}

export const CertificateUploader: React.FC<CertificateUploaderProps> = ({ onFileSelect }) => {
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];
            setSelectedFile(file);
            onFileSelect(file);
        }
    }, [onFileSelect]);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSelectedFile(file);
            onFileSelect(file);
        }
    }, [onFileSelect]);

    const removeFile = useCallback(() => {
        setSelectedFile(null);
    }, []);

    return (
        <div className="uploader-container">
            {!selectedFile ? (
                <label
                    className={`glass-panel upload-zone ${dragActive ? 'active' : ''}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="file-input"
                        accept="image/*,.pdf"
                        onChange={handleChange}
                        style={{ display: 'none' }}
                    />
                    <div className="upload-content">
                        <Upload size={48} color="var(--accent-color)" style={{ marginBottom: '1rem' }} />
                        <h3 style={{ margin: '0 0 0.5rem 0' }}>Upload Certificate</h3>
                        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                            Drag & drop or click to browse
                        </p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                            Supports JPG, PNG, PDF
                        </p>
                    </div>
                </label>
            ) : (
                <div className="glass-panel file-preview">
                    <FileText size={40} color="var(--accent-color)" />
                    <div className="file-info">
                        <span className="file-name">{selectedFile.name}</span>
                        <span className="file-size">{(selectedFile.size / 1024).toFixed(2)} KB</span>
                    </div>
                    <button className="remove-btn" onClick={removeFile}>
                        <X size={20} />
                    </button>
                </div>
            )}

            <style>{`
        .upload-zone {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 250px;
          border: 2px dashed var(--glass-border);
          transition: all 0.2s ease;
          cursor: pointer;
        }
        .upload-zone:hover, .upload-zone.active {
          border-color: var(--accent-color);
          background: rgba(var(--primary-hue), 20%, 20%, 0.8);
        }
        .file-preview {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 2rem;
          justify-content: space-between;
        }
        .file-info {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          flex: 1;
        }
        .file-name {
          font-weight: 600;
          color: var(--text-color);
        }
        .file-size {
          font-size: 0.8rem;
          color: var(--text-muted);
        }
        .remove-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          padding: 0.5rem;
          border-radius: 50%;
        }
        .remove-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: var(--error-color);
        }
      `}</style>
        </div>
    );
};
