// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ICertificateRegistry {
    function revokeCertificate(bytes32 hash) external;
}

contract MultisigRevocation {
    uint256 public constant REQUIRED_VOTES = 3;
    uint256 public constant TOTAL_SIGNERS = 5;

    address[5] public signers;
    address public registry;

    struct Proposal {
        bytes32 certHash;
        uint256 voteCount;
        bool executed;
        mapping(address => bool) voted;
    }

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;

    // Prevent duplicate proposals for the same certificate hash
    mapping(bytes32 => bool) public proposalExists;
    mapping(bytes32 => uint256) public proposalIdForHash;

    event ProposalCreated(uint256 indexed proposalId, bytes32 indexed certHash, address indexed proposer);
    event Voted(uint256 indexed proposalId, address indexed voter, uint256 voteCount);
    event ProposalExecuted(uint256 indexed proposalId, bytes32 indexed certHash);

    constructor(address[5] memory _signers, address _registry) {
        for (uint256 i = 0; i < TOTAL_SIGNERS; i++) {
            require(_signers[i] != address(0), "Zero signer address");
        }
        signers = _signers;
        registry = _registry;
    }

    function isSigner(address addr) public view returns (bool) {
        for (uint256 i = 0; i < TOTAL_SIGNERS; i++) {
            if (signers[i] == addr) return true;
        }
        return false;
    }

    modifier onlySigner() {
        require(isSigner(msg.sender), "Not an authorized signer");
        _;
    }

    function proposeRevocation(bytes32 certHash) external onlySigner returns (uint256 proposalId) {
        require(!proposalExists[certHash], "Proposal already exists for this certificate");

        proposalId = proposalCount++;
        Proposal storage p = proposals[proposalId];
        p.certHash = certHash;
        p.voteCount = 1;
        p.executed = false;
        p.voted[msg.sender] = true;

        proposalExists[certHash] = true;
        proposalIdForHash[certHash] = proposalId;

        emit ProposalCreated(proposalId, certHash, msg.sender);
        emit Voted(proposalId, msg.sender, 1);
    }

    function vote(uint256 proposalId) external onlySigner {
        Proposal storage p = proposals[proposalId];
        require(!p.executed, "Already executed");
        require(!p.voted[msg.sender], "Already voted");

        p.voted[msg.sender] = true;
        p.voteCount++;

        emit Voted(proposalId, msg.sender, p.voteCount);

        if (p.voteCount >= REQUIRED_VOTES) {
            p.executed = true;
            ICertificateRegistry(registry).revokeCertificate(p.certHash);
            emit ProposalExecuted(proposalId, p.certHash);
        }
    }

    function getProposal(uint256 proposalId)
        external
        view
        returns (bytes32 certHash, uint256 voteCount, bool executed)
    {
        Proposal storage p = proposals[proposalId];
        return (p.certHash, p.voteCount, p.executed);
    }

    function hasVoted(uint256 proposalId, address signer) external view returns (bool) {
        return proposals[proposalId].voted[signer];
    }
}
