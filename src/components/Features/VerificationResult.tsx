import React from 'react';
import { ShieldCheck, ShieldAlert, Copy, CheckCircle, AlertTriangle } from 'lucide-react';

interface VerificationResultProps {
  isValid: boolean;
  certificateId: string;
  dataHash: string;
  metadata?: {
    name: string;
    course: string;
    issuer: string;
    issueDate: string;
  };
  integrityMatch?: boolean;
  isIssuance?: boolean;
  onReset: () => void;
}

export const VerificationResult: React.FC<VerificationResultProps> = ({
  isValid,
  certificateId,
  dataHash,
  metadata,
  integrityMatch,
  isIssuance = false,
  onReset
}) => {
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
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

      <h2>
        {isIssuance
          ? 'Certificate Issued Successfully'
          : isValid
            ? 'Certificate Verified'
            : 'Verification Failed'}
      </h2>

      <p className="description">
        {isIssuance
          ? 'Your certificate has been permanently secured on the blockchain.'
          : isValid
            ? 'This certificate is authentic and matches the blockchain record.'
            : 'No certificate found with this ID on the blockchain.'}
      </p>

      {/* Certificate ID (always show) */}
      <div className="cert-id-box" onClick={() => copyToClipboard(certificateId, 'Certificate ID')} title="Click to copy">
        <div className="cert-id-label">Certificate ID</div>
        <div className="cert-id-value">
          {certificateId}
          <Copy size={14} style={{ marginLeft: '8px', flexShrink: 0 }} />
        </div>
      </div>

      {/* Data Hash */}
      {dataHash && (
        <div className="hash-box" onClick={() => copyToClipboard(dataHash, 'Data Hash')} title="Click to copy">
          <div className="hash-label">Data Hash (SHA-256)</div>
          <div className="hash-value">
            {dataHash.substring(0, 16)}...{dataHash.substring(dataHash.length - 16)}
            <Copy size={14} style={{ marginLeft: '8px', flexShrink: 0 }} />
          </div>
        </div>
      )}

      {/* Integrity verification badge */}
      {!isIssuance && isValid && integrityMatch !== undefined && (
        <div className={`integrity-badge ${integrityMatch ? 'pass' : 'fail'}`}>
          {integrityMatch ? (
            <>
              <CheckCircle size={16} />
              <span>Integrity Verified — Recomputed hash matches blockchain</span>
            </>
          ) : (
            <>
              <AlertTriangle size={16} />
              <span>Integrity Warning — Hash mismatch detected (data may be tampered)</span>
            </>
          )}
        </div>
      )}

      {/* Metadata */}
      {isValid && metadata && (
        <div className="metadata-preview">
          <div className="meta-row">
            <span>Name</span> <strong>{metadata.name}</strong>
          </div>
          <div className="meta-row">
            <span>Course</span> <strong>{metadata.course}</strong>
          </div>
          <div className="meta-row">
            <span>Issuer</span> <strong>{metadata.issuer}</strong>
          </div>
          <div className="meta-row">
            <span>Issue Date</span> <strong>{metadata.issueDate}</strong>
          </div>
        </div>
      )}

      {isIssuance && isValid && (
        <div className="issuance-note">
          Save this Certificate ID. Share it with the recipient for future verification.
        </div>
      )}

      <button className="btn-primary" onClick={onReset} style={{ marginTop: '2rem' }}>
        {isIssuance ? 'Issue Another' : 'Verify Another'}
      </button>

      <style>{`
        .result-container {
          max-width: 550px;
          margin: 0 auto;
          text-align: center;
        }
        .icon-wrapper {
          margin-bottom: 1.5rem;
          animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .description {
          color: var(--text-muted);
          margin-bottom: 1.5rem;
        }
        .cert-id-box {
          background: rgba(0, 0, 0, 0.3);
          padding: 1rem;
          border-radius: 10px;
          cursor: pointer;
          transition: background 0.2s;
          margin-bottom: 1rem;
          border: 1px solid var(--accent-color);
        }
        .cert-id-box:hover {
          background: rgba(0, 0, 0, 0.5);
        }
        .cert-id-label {
          font-size: 0.7rem;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 0.4rem;
        }
        .cert-id-value {
          font-family: monospace;
          color: var(--accent-color);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
          font-weight: 700;
          letter-spacing: 1px;
        }
        .hash-box {
          background: rgba(0, 0, 0, 0.3);
          padding: 0.8rem;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
          margin-bottom: 1rem;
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
          font-size: 0.85rem;
        }
        .integrity-badge {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.6rem 1rem;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 500;
          margin-bottom: 1.5rem;
        }
        .integrity-badge.pass {
          background: rgba(82, 196, 26, 0.15);
          color: var(--success-color);
          border: 1px solid rgba(82, 196, 26, 0.3);
        }
        .integrity-badge.fail {
          background: rgba(255, 77, 79, 0.15);
          color: var(--error-color);
          border: 1px solid rgba(255, 77, 79, 0.3);
        }
        .metadata-preview {
          text-align: left;
          background: rgba(255, 255, 255, 0.05);
          padding: 1rem;
          border-radius: 8px;
          margin-bottom: 1rem;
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
        .issuance-note {
          background: rgba(82, 196, 26, 0.1);
          border: 1px solid rgba(82, 196, 26, 0.2);
          border-radius: 8px;
          padding: 0.8rem;
          color: var(--success-color);
          font-size: 0.85rem;
          font-weight: 500;
        }
        @keyframes popIn {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
