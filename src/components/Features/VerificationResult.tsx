import React from 'react';
import { ShieldCheck, ShieldAlert, Copy } from 'lucide-react';

interface VerificationResultProps {
  isValid: boolean;
  hash: string;
  metadata?: {
    studentName: string;
    courseName: string;
    issueDate: string;
  };
  onReset: () => void;
}

export const VerificationResult: React.FC<VerificationResultProps> = ({
  isValid,
  hash,
  metadata,
  onReset
}) => {
  const copyHash = () => {
    navigator.clipboard.writeText(hash);
    alert('Hash copied to clipboard!');
  };

  return (
    <div className={`glass-panel result-container ${isValid ? 'valid' : 'invalid'}`}>
      <div className="icon-wrapper">
        {isValid ? (
          <ShieldCheck size={64} color="var(--success-color)" />
        ) : (
          <ShieldAlert size={64} color="var(--error-color)" />
        )}
      </div>

      <h2>{isValid ? 'Certificate Verified' : 'Verification Failed'}</h2>

      <p className="description">
        {isValid
          ? 'This certificate is authentic and matches the blockchain record.'
          : 'This certificate hash does not match any record on the blockchain.'}
      </p>

      <div className="hash-box" onClick={copyHash} title="Click to copy">
        <div className="hash-label">SHA-256 Hash</div>
        <div className="hash-value">
          {hash.substring(0, 20)}...{hash.substring(hash.length - 20)}
          <Copy size={14} style={{ marginLeft: '8px' }} />
        </div>
      </div>

      {isValid && metadata && (
        <div className="metadata-preview">
          <div className="meta-row">
            <span>Student:</span> <strong>{metadata.studentName}</strong>
          </div>
          <div className="meta-row">
            <span>Certificate Type:</span> <strong>{metadata.courseName}</strong>
          </div>
          <div className="meta-row">
            <span>Date:</span> <strong>{metadata.issueDate}</strong>
          </div>
        </div>
      )}

      <button className="btn-primary" onClick={onReset} style={{ marginTop: '2rem' }}>
        Verify Another
      </button>

      <style>{`
        .result-container {
          max-width: 500px;
          margin: 0 auto;
          text-align: center;
        }
        .icon-wrapper {
          margin-bottom: 1.5rem;
          animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .description {
          color: var(--text-muted);
          margin-bottom: 2rem;
        }
        .hash-box {
          background: rgba(0, 0, 0, 0.3);
          padding: 0.8rem;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
          margin-bottom: 2rem;
        }
        .hash-box:hover {
          background: rgba(0, 0, 0, 0.5);
        }
        .hash-label {
          font-size: 0.7rem;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 0.4rem;
        }
        .hash-value {
          font-family: monospace;
          color: var(--accent-color);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.9rem;
        }
        .metadata-preview {
          text-align: left;
          background: rgba(255, 255, 255, 0.05);
          padding: 1rem;
          border-radius: 8px;
        }
        .meta-row {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid var(--glass-border);
        }
        .meta-row:last-child {
          border-bottom: none;
        }
        .meta-row span {
          color: var(--text-muted);
        }
        
        @keyframes popIn {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
