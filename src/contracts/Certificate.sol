// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract CertificateRegistry {

    // Each certificate stores its metadata + a SHA-256 hash for integrity
    struct Certificate {
        string name;
        string course;
        string issuer;
        string issueDate;
        string dataHash;
        bool exists;
    }

    // certificateId => Certificate
    mapping(string => Certificate) public certificates;

    // Store a new certificate on-chain
    function issueCertificate(
        string memory _id,
        string memory _name,
        string memory _course,
        string memory _issuer,
        string memory _issueDate,
        string memory _dataHash
    ) public {
        require(!certificates[_id].exists, "Already exists");
        certificates[_id] = Certificate(_name, _course, _issuer, _issueDate, _dataHash, true);
    }

    // Verify a certificate by its ID
    function verifyCertificate(string memory _id) public view returns (
        bool, string memory, string memory, string memory, string memory, string memory
    ) {
        Certificate memory c = certificates[_id];
        if (!c.exists) return (false, "", "", "", "", "");
        return (true, c.name, c.course, c.issuer, c.issueDate, c.dataHash);
    }
}
