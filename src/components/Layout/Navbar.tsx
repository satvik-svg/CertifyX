import React from 'react';
import { Shield } from 'lucide-react';

export const Navbar: React.FC = () => {
    return (
        <nav className="glass-panel navbar">
            <div className="logo-container">
                <Shield size={32} color="var(--accent-color)" />
                <span className="logo-text">BlockCert</span>
            </div>
            <div className="links">
                <a href="#" className="nav-link active">Home</a>
                <a href="#" className="nav-link">About</a>
                <button className="btn-secondary connect-wallet">Connect Wallet</button>
            </div>

            <style>{`
        .navbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem 2rem;
          margin-bottom: 3rem;
        }
        .logo-container {
          display: flex;
          align-items: center;
          gap: 0.8rem;
        }
        .logo-text {
          font-size: 1.5rem;
          font-weight: 700;
          letter-spacing: -0.5px;
          background: linear-gradient(to right, white, var(--accent-color));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .links {
          display: flex;
          align-items: center;
          gap: 2rem;
        }
        .nav-link {
          color: var(--text-muted);
          text-decoration: none;
          font-weight: 500;
          transition: color 0.2s;
        }
        .nav-link:hover, .nav-link.active {
          color: white;
        }
        .connect-wallet {
          font-size: 0.9rem;
          padding: 0.6em 1.2em;
        }
      `}</style>
        </nav>
    );
};
