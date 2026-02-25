import { useState } from 'react';
import { Navbar } from './components/Layout/Navbar';
import { Footer } from './components/Layout/Footer';
import { CertificateUploader } from './components/Features/CertificateUploader';
import { VerificationResult } from './components/Features/VerificationResult';
import { analyzeCertificate } from './utils/ocr';
import type { ExtractedData } from './utils/ocr';
import { generateDataHash, generateCertificateId } from './utils/crypto';
import type { CertificateData } from './utils/crypto';
import { getContract, getReadOnlyContract } from './utils/blockchain';
import './App.css';

type AppMode = 'issue' | 'verify';
type VerifyMethod = 'id' | 'upload';
type Step = 'input' | 'preview' | 'loading' | 'result';

interface VerificationResultData {
  isValid: boolean;
  certificateId: string;
  dataHash: string;
  name?: string;
  course?: string;
  issuer?: string;
  issueDate?: string;
  integrityMatch?: boolean; // recomputed hash === stored hash
}

function App() {
  const [mode, setMode] = useState<AppMode>('issue');
  const [step, setStep] = useState<Step>('input');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Processing...');

  // Issuance state
  const [issuanceMethod, setIssuanceMethod] = useState<'manual' | 'upload'>('manual');
  const [formData, setFormData] = useState({
    name: '',
    course: '',
    issuer: '',
    issueDate: new Date().toISOString().split('T')[0]
  });
  const [issuedCertId, setIssuedCertId] = useState('');

  // Verification state
  const [verifyMethod, setVerifyMethod] = useState<VerifyMethod>('id');
  const [verifyInput, setVerifyInput] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResultData | null>(null);

  // AI extraction state
  const [aiExtracting, setAiExtracting] = useState(false);
  const [aiExtracted, setAiExtracted] = useState(false);

  // ==================== ISSUANCE FLOW ====================

  const handleAIExtract = async (file: File) => {
    setAiExtracting(true);
    try {
      const extracted: ExtractedData = await analyzeCertificate(file);
      setFormData({
        name: extracted.name || '',
        course: extracted.course || '',
        issuer: extracted.issuer || '',
        issueDate: extracted.issueDate || new Date().toISOString().split('T')[0]
      });
      setAiExtracted(true);
    } catch {
      alert("AI extraction failed. Please enter details manually.");
    } finally {
      setAiExtracting(false);
    }
  };

  const handleIssueCertificate = async () => {
    if (!formData.name || !formData.course || !formData.issuer) {
      alert("Please fill in Name, Course, and Issuer.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Generating certificate ID...');
    setStep('loading');

    try {
      // Step 1: Generate certificateId
      const certId = generateCertificateId();

      // Step 2: Build certificate data object
      const certData: CertificateData = {
        certificateId: certId,
        name: formData.name.trim(),
        course: formData.course.trim(),
        issuer: formData.issuer.trim(),
        issueDate: formData.issueDate.trim()
      };

      // Step 3: Generate deterministic hash
      setLoadingMessage('Computing data hash...');
      const dataHash = await generateDataHash(certData);

      // Step 4: Store on blockchain
      setLoadingMessage('Storing on blockchain (confirm in MetaMask)...');
      const contract = await getContract();
      const tx = await contract.issueCertificate(
        certData.certificateId,
        certData.name,
        certData.course,
        certData.issuer,
        certData.issueDate,
        dataHash
      );

      setLoadingMessage('Waiting for confirmation...');
      await tx.wait();

      // Step 5: Show success
      setIssuedCertId(certId);
      setVerificationResult({
        isValid: true,
        certificateId: certId,
        dataHash: dataHash,
        name: certData.name,
        course: certData.course,
        issuer: certData.issuer,
        issueDate: certData.issueDate
      });
      setStep('result');

    } catch (error: any) {
      const msg = error?.reason || error?.message || "Unknown error";
      alert(`Issuance failed: ${msg}`);
      setStep('input');
    } finally {
      setIsLoading(false);
    }
  };

  // ==================== VERIFICATION FLOW ====================

  const handleVerifyById = async () => {
    const certId = verifyInput.trim();
    if (!certId) {
      alert("Please enter a Certificate ID");
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Looking up certificate on blockchain...');
    setStep('loading');

    try {
      const contract = await getReadOnlyContract();
      const result = await contract.verifyCertificate(certId);

      const [isValid, name, course, issuer, issueDate, storedHash] = result;

      if (!isValid) {
        setVerificationResult({
          isValid: false,
          certificateId: certId,
          dataHash: ''
        });
        setStep('result');
        return;
      }

      // Recompute hash from returned data to check integrity
      setLoadingMessage('Verifying data integrity...');
      const certData: CertificateData = {
        certificateId: certId,
        name,
        course,
        issuer,
        issueDate
      };
      const recomputedHash = await generateDataHash(certData);
      const integrityMatch = recomputedHash === storedHash;

      setVerificationResult({
        isValid: true,
        certificateId: certId,
        dataHash: storedHash,
        name,
        course,
        issuer,
        issueDate,
        integrityMatch
      });
      setStep('result');

    } catch {
      alert("Failed to verify. Check your network connection.");
      setStep('input');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyByUpload = async (file: File) => {
    setIsLoading(true);
    setLoadingMessage('Extracting data with AI...');
    setStep('loading');

    try {
      const extracted = await analyzeCertificate(file);

      if (extracted.certificateId) {
        // Found a certificate ID in the file → verify it
        setVerifyInput(extracted.certificateId);
        setLoadingMessage(`Found ID: ${extracted.certificateId}. Verifying...`);

        const contract = await getReadOnlyContract();
        const result = await contract.verifyCertificate(extracted.certificateId);
        const [isValid, name, course, issuer, issueDate, storedHash] = result;

        if (!isValid) {
          setVerificationResult({
            isValid: false,
            certificateId: extracted.certificateId,
            dataHash: ''
          });
          setStep('result');
          return;
        }

        const certData: CertificateData = {
          certificateId: extracted.certificateId,
          name,
          course,
          issuer,
          issueDate
        };
        const recomputedHash = await generateDataHash(certData);

        setVerificationResult({
          isValid: true,
          certificateId: extracted.certificateId,
          dataHash: storedHash,
          name,
          course,
          issuer,
          issueDate,
          integrityMatch: recomputedHash === storedHash
        });
        setStep('result');

      } else {
        // No ID found — show extracted data and prompt manual ID entry
        alert("No Certificate ID found in the document. Please enter the ID manually.");
        setVerifyMethod('id');
        setStep('input');
      }

    } catch {
      alert("Failed to process the uploaded file.");
      setStep('input');
    } finally {
      setIsLoading(false);
    }
  };

  // ==================== RESET ====================

  const resetFlow = () => {
    setStep('input');
    setIsLoading(false);
    setFormData({ name: '', course: '', issuer: '', issueDate: new Date().toISOString().split('T')[0] });
    setVerifyInput('');
    setVerificationResult(null);
    setIssuedCertId('');
    setAiExtracted(false);
    setAiExtracting(false);
    setIssuanceMethod('manual');
  };

  // ==================== RENDER ====================

  return (
    <>
      <Navbar />

      <main>
        {/* Mode Switcher */}
        <div className="mode-switcher glass-panel">
          <button
            className={`mode-btn ${mode === 'issue' ? 'active' : ''}`}
            onClick={() => { setMode('issue'); resetFlow(); }}
          >
            Issue Certificate
          </button>
          <button
            className={`mode-btn ${mode === 'verify' ? 'active' : ''}`}
            onClick={() => { setMode('verify'); resetFlow(); }}
          >
            Verify Certificate
          </button>
        </div>

        <div className="content-area">
          <h1>
            {mode === 'issue' ? 'Issue New Certificate' : 'Verify Certificate'}
          </h1>
          <p className="subtitle">
            {mode === 'issue'
              ? 'Enter details manually or let AI extract from a certificate file. Secured permanently on blockchain.'
              : 'Verify authenticity using a Certificate ID or upload the certificate file.'}
          </p>

          <div style={{ marginTop: '2rem' }}>

            {/* ==================== ISSUANCE UI ==================== */}
            {mode === 'issue' && step === 'input' && (
              <div className="glass-panel form-container">
                {/* Issuance method tabs */}
                <div className="method-tabs">
                  <button
                    className={`tab-btn ${issuanceMethod === 'manual' ? 'active' : ''}`}
                    onClick={() => { setIssuanceMethod('manual'); setAiExtracted(false); }}
                  >
                    Manual Entry
                  </button>
                  <button
                    className={`tab-btn ${issuanceMethod === 'upload' ? 'active' : ''}`}
                    onClick={() => setIssuanceMethod('upload')}
                  >
                    AI Extract from File
                  </button>
                </div>

                {/* AI Upload section */}
                {issuanceMethod === 'upload' && !aiExtracted && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    {aiExtracting ? (
                      <div className="ai-loading">
                        <div className="spinner" />
                        <p>AI is extracting certificate data...</p>
                      </div>
                    ) : (
                      <CertificateUploader onFileSelect={handleAIExtract} />
                    )}
                  </div>
                )}

                {aiExtracted && (
                  <div className="ai-badge">
                    AI Extraction Complete — Please verify the details below
                  </div>
                )}

                {/* Form fields (always visible in manual, shown after AI extract) */}
                {(issuanceMethod === 'manual' || aiExtracted) && (
                  <>
                    <div className="form-group">
                      <label>Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Satvik Srivastava"
                      />
                    </div>
                    <div className="form-group">
                      <label>Course / Program</label>
                      <input
                        type="text"
                        value={formData.course}
                        onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                        placeholder="e.g. Blockchain Workshop"
                      />
                    </div>
                    <div className="form-group">
                      <label>Issuer</label>
                      <input
                        type="text"
                        value={formData.issuer}
                        onChange={(e) => setFormData({ ...formData, issuer: e.target.value })}
                        placeholder="e.g. COE AI Skills Lab"
                      />
                    </div>
                    <div className="form-group">
                      <label>Issue Date</label>
                      <input
                        type="date"
                        value={formData.issueDate}
                        onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                      />
                    </div>

                    <div className="form-actions">
                      <button className="btn-secondary" onClick={resetFlow}>Clear</button>
                      <button className="btn-primary" onClick={handleIssueCertificate} disabled={isLoading}>
                        Issue to Blockchain
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ==================== VERIFICATION UI ==================== */}
            {mode === 'verify' && step === 'input' && (
              <div className="glass-panel form-container">
                <div className="form-group">
                  <label>Certificate ID</label>
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="e.g. CERTX-2026-123456"
                    onKeyDown={(e) => e.key === 'Enter' && handleVerifyById()}
                  />
                </div>
                <div className="form-actions">
                  <button className="btn-primary" onClick={handleVerifyById} disabled={isLoading}>
                    Verify
                  </button>
                </div>
              </div>
            )}

            {/* ==================== LOADING STATE ==================== */}
            {step === 'loading' && (
              <div className="glass-panel loading-container">
                <div className="spinner large" />
                <p className="loading-text">{loadingMessage}</p>
              </div>
            )}

            {/* ==================== RESULT ==================== */}
            {step === 'result' && verificationResult && (
              <VerificationResult
                isValid={verificationResult.isValid}
                certificateId={verificationResult.certificateId}
                dataHash={verificationResult.dataHash}
                metadata={verificationResult.isValid ? {
                  name: verificationResult.name || '',
                  course: verificationResult.course || '',
                  issuer: verificationResult.issuer || '',
                  issueDate: verificationResult.issueDate || ''
                } : undefined}
                integrityMatch={verificationResult.integrityMatch}
                isIssuance={mode === 'issue'}
                onReset={resetFlow}
              />
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default App;
