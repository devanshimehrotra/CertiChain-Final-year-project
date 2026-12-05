
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Certificate {

    address public owner;

    struct CertificateData {
        address issuer;
        uint256 issuedAt;
        bool isRevoked;
    }

    mapping(address => bool) public authorizedInstitutions;

    mapping(bytes32 => CertificateData) public certificates;
    mapping(bytes32 => bool) public certificateExists;

    event InstitutionAuthorized(address institution, bool status);
    event CertificateIssued(bytes32 certificateHash, address issuer);
    event CertificateRevoked(bytes32 certificateHash);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    modifier onlyInstitution() {
        require(authorizedInstitutions[msg.sender], "Institution not authorized");
        _;
    }

    // Admin approves or removes an institution
    function setInstitution(address _institution, bool _status)
        public
        onlyOwner
    {
        require(_institution != address(0), "Invalid address");

        authorizedInstitutions[_institution] = _status;

        emit InstitutionAuthorized(_institution, _status);
    }

    // Authorized institution issues certificate
    function issueCertificate(bytes32 _hash)
        public
        onlyInstitution
    {
        require(_hash != bytes32(0), "Invalid hash");
        require(!certificateExists[_hash], "Already issued");

        certificates[_hash] = CertificateData({
            issuer: msg.sender,
            issuedAt: block.timestamp,
            isRevoked: false
        });

        certificateExists[_hash] = true;

        emit CertificateIssued(_hash, msg.sender);
    }

    // Anyone can verify a certificate
    function verifyCertificate(bytes32 _hash)
        public
        view
        returns (bool, address, uint256, bool)
    {
        CertificateData memory cert = certificates[_hash];

        return (
            certificateExists[_hash] && !cert.isRevoked,
            cert.issuer,
            cert.issuedAt,
            cert.isRevoked
        );
    }

    // Only the original issuing institution can revoke
    function revokeCertificate(bytes32 _hash)
        public
    {
        require(certificateExists[_hash], "Certificate not found");
        require(
            certificates[_hash].issuer == msg.sender,
            "Only issuer can revoke"
        );
        require(!certificates[_hash].isRevoked, "Already revoked");

        certificates[_hash].isRevoked = true;

        emit CertificateRevoked(_hash);
    }
}
