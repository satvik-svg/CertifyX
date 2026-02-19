import { ethers } from 'ethers';

const CONTRACT_ADDRESS = "0x691F9426896586F5104cB0E03479E54a51bD8BA9";
const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111
const ALCHEMY_RPC_URL = import.meta.env.VITE_ALCHEMY_RPC_URL;

const CONTRACT_ABI = [
    "function issueCertificate(string memory _hash, string memory _studentName, string memory _courseName, string memory _issueDate) public",
    "function verifyCertificate(string memory _hash) public view returns (bool isValid, string memory studentName, string memory courseName, string memory issueDate)",
    "event CertificateIssued(string indexed certificateHash, address indexed issuer, string studentName)"
];

export const getContract = async (signerOrProvider?: ethers.Signer | ethers.Provider) => {
    if (!signerOrProvider) {
        if (typeof window !== 'undefined' && window.ethereum) {
            // Enforce Sepolia Network
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: SEPOLIA_CHAIN_ID }],
                });
            } catch (switchError: any) {
                // This calculation is to satisfy typescript 'any' usage if strict mode is on
                console.error("Failed to switch network", switchError);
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
    // 1. Try Alchemy RPC first (independent of wallet)
    try {
        const provider = new ethers.JsonRpcProvider(ALCHEMY_RPC_URL);
        // Test connection
        await provider.getNetwork();
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    } catch (error) {
        console.warn("Alchemy RPC failed, falling back to wallet provider", error);
    }

    // 2. Fallback to Wallet Provider
    if (typeof window !== 'undefined' && window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    }

    throw new Error("No Ethereum provider found and RPC failed.");
}

declare global {
    interface Window {
        ethereum: any;
    }
}
