import { useState } from 'react';
import { Navbar } from './components/Layout/Navbar';
import { Footer } from './components/Layout/Footer';
import { CertificateUploader } from './components/Features/CertificateUploader';
// import { ExtractedDataPreview } from './components/Features/ExtractedDataPreview';
import { VerificationResult } from './components/Features/VerificationResult';
// import { analyzeCertificate } from './utils/ocr'; // AI Disabled
import type { ExtractedData } from './utils/ocr';
import { generateFileHash } from './utils/crypto';
import { getContract, getReadOnlyContract } from './utils/blockchain';
import './App.css';

type AppMode = 'issue' | 'verify';
type Step = 'upload' | 'manual-input' | 'preview' | 'result';

function App() {
  const [mode, setMode] = useState<AppMode>('issue');
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [hash, setHash] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationValid, setVerificationValid] = useState(false);

  // Manual Input State
  const [manualInputs, setManualInputs] = useState({
    studentName: '',
    courseName: '',
    issueDate: new Date().toISOString().split('T')[0]
  });

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsLoading(true);

    if (mode === 'issue') {
      // AI DISABLED: Skip OCR, go to manual input
      // try {
      //   const data = await analyzeCertificate(selectedFile);
      //   setExtractedData(data);
      //   setStep('preview');
      // } catch (error) {
      //   alert('Failed to analyze certificate. Please try again.');
      //   setFile(null);
      // } finally {
      //   setIsLoading(false);
      // }

      setIsLoading(false);
      setStep('manual-input');

    } else {
      // Verify Mode
      try {
        const fileHash = await generateFileHash(selectedFile);
        setHash(fileHash);

        // Blockchain Verification
        try {
          const contract = await getReadOnlyContract();
          const result = await contract.verifyCertificate(fileHash);

          // Result is [isValid, studentName, courseName, issueDate]
          const [isValid, studentName, courseName, issueDate] = result;

          setVerificationValid(isValid);
          if (isValid) {
            setExtractedData({
              studentName,
              courseName,
              issueDate,
              rawText: "" // Not needed for verification result
            });
          }
          setStep('result');
        } catch (contractError) {
          console.error("Contract Error:", contractError);
          alert("Failed to verify validation on blockchain. Check network.");
        } finally {
          setIsLoading(false);
        }

      } catch (error) {
        alert('Failed to hash file.');
        setIsLoading(false);
      }
    }
  };

  const handleIssueConfirm = async () => {
    if (!file) return;
    // content of manual inputs
    const dataToIssue = { ...manualInputs };

    if (!dataToIssue.studentName || !dataToIssue.courseName) {
      alert("Please fill in all details.");
      return;
    }

    setIsLoading(true);

    try {
      const fileHash = await generateFileHash(file);
      setHash(fileHash);

      // Blockchain Transaction
      const contract = await getContract();
      const tx = await contract.issueCertificate(
        fileHash,
        dataToIssue.studentName,
        dataToIssue.courseName,
        dataToIssue.issueDate
      );

      console.log("Transaction sent:", tx.hash);
      await tx.wait(); // Wait for confirmation

      // Update extractedData for result view
      setExtractedData({
        ...dataToIssue,
        rawText: "Manual Entry"
      });

      setVerificationValid(true); // Successfully issued
      setStep('result');

    } catch (error) {
      console.error(error);
      alert("Transaction failed! Make sure you are on Sepolia and have ETH.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetFlow = () => {
    setStep('upload');
    setFile(null);
    setExtractedData(null);
    setHash('');
    setVerificationValid(false);
    setManualInputs({
      studentName: '',
      courseName: '',
      issueDate: new Date().toISOString().split('T')[0]
    });
  };

  return (
    <>
      <Navbar />

      <main>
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
            {mode === 'issue' ? 'Issue New Certificate' : 'Verify Authenticity'}
          </h1>
          <p className="subtitle">
            {mode === 'issue'
              ? 'Upload a certificate and enter details to secure it on the blockchain.'
              : 'Upload a document to check its immutable validity record.'}
          </p>

          <div style={{ marginTop: '3rem' }}>
            {step === 'upload' && (
              <div style={{ position: 'relative' }}>
                {isLoading && <div className="loading-overlay">Processing...</div>}
                <CertificateUploader onFileSelect={handleFileSelect} />
              </div>
            )}

            {step === 'manual-input' && (
              <div className="glass-panel" style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'left' }}>
                <h3>Enter Certificate Details</h3>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label>Student Name</label>
                  <input
                    type="text"
                    value={manualInputs.studentName}
                    onChange={(e) => setManualInputs({ ...manualInputs, studentName: e.target.value })}
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label>Course Name</label>
                  <input
                    type="text"
                    value={manualInputs.courseName}
                    onChange={(e) => setManualInputs({ ...manualInputs, courseName: e.target.value })}
                    placeholder="e.g. Blockchain 101"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '2rem' }}>
                  <label>Issue Date</label>
                  <input
                    type="date"
                    value={manualInputs.issueDate}
                    onChange={(e) => setManualInputs({ ...manualInputs, issueDate: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button className="btn-secondary" onClick={resetFlow}>Cancel</button>
                  <button className="btn-primary" onClick={handleIssueConfirm} disabled={isLoading}>
                    {isLoading ? 'Confirming...' : 'Issue to Blockchain'}
                  </button>
                </div>
              </div>
            )}

            {/* ExtractedDataPreview removed for manual flow */}
            {/* {step === 'preview' && extractedData && (
              <ExtractedDataPreview
                data={extractedData}
                onConfirm={handleIssueConfirm}
                onRetry={resetFlow}
                isLoading={isLoading}
              />
            )} */}

            {step === 'result' && (
              <VerificationResult
                isValid={verificationValid}
                hash={hash}
                metadata={extractedData ? {
                  studentName: extractedData.studentName,
                  courseName: extractedData.courseName,
                  issueDate: extractedData.issueDate
                } : undefined}
                onReset={resetFlow}
              />
            )}
          </div>
        </div>
      </main>

      <Footer />

      <style>{`
        .mode-switcher {
          display: inline-flex;
          padding: 0.5rem;
          gap: 0.5rem;
          margin-bottom: 2rem;
          border-radius: 12px;
        }
        .mode-btn {
          background: transparent;
          border: none;
          padding: 0.6em 1.5em;
          border-radius: 8px;
          color: var(--text-muted);
          font-weight: 600;
        }
        .mode-btn.active {
          background: rgba(255, 255, 255, 0.1);
          color: white;
          box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        }
        .subtitle {
          color: var(--text-muted);
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.6;
        }
        .loading-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.7);
          z-index: 10;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 16px;
          backdrop-filter: blur(4px);
          font-weight: 600;
          font-size: 1.2rem;
        }
      `}</style>
    </>
  );
}

export default App;
