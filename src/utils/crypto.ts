/**
 * Certificate data structure used for hashing
 */
export interface CertificateData {
    certificateId: string;
    name: string;
    course: string;
    issuer: string;
    issueDate: string;
}

/**
 * Generate a deterministic SHA-256 hash from structured certificate data.
 * Keys are sorted alphabetically, values are trimmed — ensures same data = same hash always.
 */
export const generateDataHash = async (data: CertificateData): Promise<string> => {
    // Normalize: trim all values, sort keys alphabetically
    const normalized: Record<string, string> = {};
    const sortedKeys = Object.keys(data).sort();
    for (const key of sortedKeys) {
        normalized[key] = (data as unknown as Record<string, string>)[key].trim();
    }

    const jsonString = JSON.stringify(normalized);
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(jsonString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
};

/**
 * Generate a certificateId: CERTX-{year}-{random6digits}
 */
export const generateCertificateId = (): string => {
    const year = new Date().getFullYear();
    const random = Math.floor(100000 + Math.random() * 900000); // 6-digit random
    return `CERTX-${year}-${random}`;
};
