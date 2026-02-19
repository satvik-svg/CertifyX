import React from 'react';

export const Footer: React.FC = () => {
    return (
        <footer style={{ marginTop: '4rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            <p>Powered by Blockchain + AI Security</p>
            <p style={{ opacity: 0.6 }}>&copy; 2026 BlockCert. All rights reserved.</p>
        </footer>
    );
};
