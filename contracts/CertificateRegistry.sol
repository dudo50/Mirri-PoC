// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CertificateRegistry {
    address public owner;
    address public multisig;

    enum CertStatus { NotFound, Valid, Revoked }

    mapping(bytes32 => CertStatus) private certificates;
    mapping(address => bool) public authorizedIssuers;

    event CertificateAdded(bytes32 indexed hash, address indexed issuer);
    event CertificateRevoked(bytes32 indexed hash);
    event IssuerAuthorized(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event MultisigUpdated(address indexed multisig);

    constructor() {
        owner = msg.sender;
        // Owner is always an authorized issuer
        authorizedIssuers[msg.sender] = true;
        emit IssuerAuthorized(msg.sender);
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier onlyAuthorized() {
        require(authorizedIssuers[msg.sender], "Not an authorized issuer");
        _;
    }

    modifier onlyMultisig() {
        require(msg.sender == multisig, "Only multisig can revoke");
        _;
    }

    // Called once after deploying MultisigRevocation to link the two contracts
    function setMultisig(address _multisig) external onlyOwner {
        require(multisig == address(0), "Multisig already set");
        require(_multisig != address(0), "Zero address");
        multisig = _multisig;
        emit MultisigUpdated(_multisig);
    }

    function authorizeIssuer(address issuer) external onlyOwner {
        require(issuer != address(0), "Zero address");
        authorizedIssuers[issuer] = true;
        emit IssuerAuthorized(issuer);
    }

    function removeIssuer(address issuer) external onlyOwner {
        authorizedIssuers[issuer] = false;
        emit IssuerRemoved(issuer);
    }

    function addCertificate(bytes32 hash) external onlyAuthorized {
        require(certificates[hash] == CertStatus.NotFound, "Certificate already exists");
        certificates[hash] = CertStatus.Valid;
        emit CertificateAdded(hash, msg.sender);
    }

    // Only callable by the MultisigRevocation contract once a 3/5 vote passes
    function revokeCertificate(bytes32 hash) external onlyMultisig {
        require(certificates[hash] == CertStatus.Valid, "Certificate is not valid");
        certificates[hash] = CertStatus.Revoked;
        emit CertificateRevoked(hash);
    }

    function checkCertificate(bytes32 hash) external view returns (string memory status) {
        CertStatus s = certificates[hash];
        if (s == CertStatus.Valid) return "valid";
        if (s == CertStatus.Revoked) return "revoked";
        return "not found";
    }
}
