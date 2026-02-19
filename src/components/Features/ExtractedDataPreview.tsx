import React from 'react';
import type { ExtractedData } from '../../utils/ocr';
import { CheckCircle } from 'lucide-react';

interface ExtractedDataPreviewProps {
    data: ExtractedData;
    onConfirm: () => void;
    onRetry: () => void;
    isLoading: boolean;
}

export const ExtractedDataPreview: React.FC<ExtractedDataPreviewProps> = ({
    data,
    onConfirm,
    onRetry,
    isLoading
}) => {
    return (
        <div className="glass-panel extracted-data-container">
            <div className="header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <CheckCircle size={24} color="var(--success-color)" />
                    <h3 style={{ margin: 0 }}>AI Extraction Complete</h3>
                </div>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                    Please verify the details below before hashing.
                </p>
            </div>

            <div className="data-grid">
                <div className="data-item">
                    <label>Student Name</label>
                    <div className="value">{data.studentName}</div>
                </div>
                <div className="data-item">
                    <label>Course / Degree</label>
                    <div className="value">{data.courseName}</div>
                </div>
                <div className="data-item">
                    <label>Issue Date</label>
                    <div className="value">{data.issueDate}</div>
                </div>
            </div>

            <div className="actions">
                <button className="btn-secondary" onClick={onRetry} disabled={isLoading}>
                    Retry Upload
                </button>
                <button className="btn-primary" onClick={onConfirm} disabled={isLoading}>
                    {isLoading ? 'Processing...' : 'Confirm & Hash'}
                </button>
            </div>

            <style>{`
        .extracted-data-container {
          text-align: left;
          max-width: 600px;
          margin: 0 auto;
        }
        .data-grid {
          display: grid;
          gap: 1rem;
          margin: 2rem 0;
        }
        .data-item {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .data-item label {
          font-size: 0.85rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .data-item .value {
          background: rgba(0, 0, 0, 0.2);
          padding: 1rem;
          border-radius: 8px;
          border: 1px solid var(--glass-border);
          font-size: 1.1rem;
          font-weight: 500;
        }
        .actions {
          display: flex;
          gap: 1rem;
          justify-content: flex-end;
          margin-top: 2rem;
        }
      `}</style>
        </div>
    );
};
