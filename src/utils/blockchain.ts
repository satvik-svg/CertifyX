import { ethers } from 'ethers';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const SEPOLIA_CHAIN_ID = import.meta.env.VITE_CHAIN_ID || '0xaa36a7';
const ALCHEMY_RPC_URL = import.meta.env.VITE_ALCHEMY_RPC_URL;

const ensureConfig = () => {
  if (!CONTRACT_ADDRESS) {
    throw new Error('VITE_CONTRACT_ADDRESS is not set. Check your .env file.');
  }
};

const CONTRACT_ABI = [
    "function issueCertificate(string _id, string _name, string _course, string _issuer, string _issueDate, string _dataHash) public",
    "function verifyCertificate(string _id) public view returns (bool, string, string, string, string, string)"
];

export const getContract = async (signerOrProvider?: ethers.Signer | ethers.Provider) => {
    ensureConfig();
    if (!signerOrProvider) {
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: SEPOLIA_CHAIN_ID }],
                });
            } catch (switchError: any) {
                if (switchError.code === 4902) {
                    alert("Sepolia network not found in your wallet. Please add it.");
                }
            }

            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        } else {
            throw new Error("No Ethereum provider found. Please install Metamask.");
        }
    }
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signerOrProvider);
};

export const getReadOnlyContract = async () => {
    ensureConfig();
    // 1. Try Alchemy RPC first (independent of wallet)
    try {
        const provider = new ethers.JsonRpcProvider(ALCHEMY_RPC_URL);
        await provider.getNetwork();
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    } catch {
        // Alchemy RPC unavailable, fall back to wallet provider
    }

    // 2. Fallback to Wallet Provider
    if (typeof window !== 'undefined' && window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    }

    throw new Error("No Ethereum provider found and RPC failed.");
};

declare global {
    interface Window {
        ethereum: any;
    }
}
