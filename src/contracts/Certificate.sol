// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract CertificateRegistry {
    
    struct Certificate {
        string studentName;
        string courseName;
        string issueDate;
        address issuer;
        uint256 timestamp;
        bool exists;
    }

    // Mapping from Certificate Hash (SHA-256) to Certificate Data
    mapping(string => Certificate) public certificates;

    event CertificateIssued(string indexed certificateHash, address indexed issuer, string studentName);

    // Modifier to ensure only valid data is passed
    modifier validData(string memory _hash, string memory _studentName) {
        require(bytes(_hash).length > 0, "Hash cannot be empty");
        require(bytes(_studentName).length > 0, "Student name cannot be empty");
        _;
    }

    /**
     * @dev Issues a new certificate by storing its data against its hash.
     * @param _hash The SHA-256 hash of the certificate file.
     * @param _studentName Name of the student.
     * @param _courseName Name of the course.
     * @param _issueDate Date of issuance (as a string).
     */
    function issueCertificate(
        string memory _hash, 
        string memory _studentName, 
        string memory _courseName, 
        string memory _issueDate
    ) public validData(_hash, _studentName) {
        require(!certificates[_hash].exists, "Certificate with this hash already exists");

        certificates[_hash] = Certificate({
            studentName: _studentName,
            courseName: _courseName,
            issueDate: _issueDate,
            issuer: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });

        emit CertificateIssued(_hash, msg.sender, _studentName);
    }

    /**
     * @dev Verifies if a certificate exists on the blockchain.
     * @param _hash The SHA-256 hash to check.
     * @return isValid True if the certificate exists.
     * @return studentName The name of the student (if valid).
     * @return courseName The name of the course (if valid).
     * @return issueDate The date of issuance (if valid).
     */
    function verifyCertificate(string memory _hash) public view returns (
        bool isValid, 
        string memory studentName, 
        string memory courseName, 
        string memory issueDate
    ) {
        if (!certificates[_hash].exists) {
            return (false, "", "", "");
        }

        Certificate memory cert = certificates[_hash];
        return (true, cert.studentName, cert.courseName, cert.issueDate);
    }
}
