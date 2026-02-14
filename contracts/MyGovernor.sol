// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";

/**
 * @title MyGovernor
 * @dev Governor contract with support for both standard and quadratic voting
 */
contract MyGovernor is
    Governor,
    GovernorSettings,
    GovernorVotes,
    GovernorVotesQuorumFraction
{
    // Enum for voting type
    enum VotingType {
        Standard, // 1 token = 1 vote
        Quadratic // quadratic voting: cost = votes^2
    }

    // Enum for vote support
    enum VoteSupport {
        Against,
        For,
        Abstain
    }

    // Struct to store proposal votes
    struct ProposalVotesData {
        uint256 againstVotes;
        uint256 forVotes;
        uint256 abstainVotes;
        mapping(address => bool) hasVoted;
        mapping(address => uint256) votesUsed; // For quadratic voting tracking
    }

    // Struct for proposal metadata
    struct ProposalMetadata {
        string title;
        string description;
        VotingType votingType;
        address proposer;
        uint256 snapshotBlock;
    }

    // Minimum tokens required to create a proposal (1% of initial supply)
    uint256 private _proposalThresholdValue = 10_000 * 10 ** 18;

    // Mapping of proposal ID to votes
    mapping(uint256 => ProposalVotesData) private _proposalVotes;

    // Mapping of proposal ID to metadata
    mapping(uint256 => ProposalMetadata) public proposalMetadata;

    // List of all proposal IDs
    uint256[] public proposalIds;

    // Events
    event ProposalCreatedWithType(
        uint256 indexed proposalId,
        address indexed proposer,
        string title,
        VotingType votingType
    );

    event VoteCastWithType(
        address indexed voter,
        uint256 indexed proposalId,
        uint8 support,
        uint256 weight,
        VotingType votingType
    );

    /**
     * @dev Constructor
     * @param _token The governance token
     * @param _votingDelay Delay before voting starts (in blocks)
     * @param _votingPeriod Duration of voting (in blocks)
     * @param _quorumPercentage Percentage of total supply needed for quorum
     */
    constructor(
        IVotes _token,
        uint48 _votingDelay,
        uint32 _votingPeriod,
        uint256 _quorumPercentage
    )
        Governor("MyGovernor")
        GovernorSettings(_votingDelay, _votingPeriod, 0)
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(_quorumPercentage)
    {}

    // ============ COUNTING_MODE Implementation ============

    /**
     * @dev Returns the counting mode for this governor
     */
    function COUNTING_MODE() public pure virtual override returns (string memory) {
        return "support=bravo&quorum=for,abstain";
    }

    // ============ Vote Counting Implementation ============

    /**
     * @dev Internal function to count votes
     */
    function _countVote(
        uint256 proposalId,
        address account,
        uint8 support,
        uint256 totalWeight,
        bytes memory /* params */
    ) internal virtual override returns (uint256) {
        ProposalVotesData storage pv = _proposalVotes[proposalId];
        
        require(!pv.hasVoted[account], "Governor: vote already cast");
        pv.hasVoted[account] = true;

        VotingType votingType = proposalMetadata[proposalId].votingType;
        uint256 weight;

        if (votingType == VotingType.Quadratic) {
            // For quadratic voting, the weight was already calculated
            // totalWeight contains the actual number of votes (sqrt of tokens spent)
            weight = totalWeight;
        } else {
            // Standard voting: 1 token = 1 vote
            weight = totalWeight;
        }

        if (support == uint8(VoteSupport.Against)) {
            pv.againstVotes += weight;
        } else if (support == uint8(VoteSupport.For)) {
            pv.forVotes += weight;
        } else if (support == uint8(VoteSupport.Abstain)) {
            pv.abstainVotes += weight;
        } else {
            revert("Governor: invalid vote type");
        }

        emit VoteCastWithType(account, proposalId, support, weight, votingType);

        return weight;
    }

    // ============ Proposal Creation ============

    /**
     * @dev Create a new proposal with specified voting type
     * @param targets Target addresses for calls
     * @param values ETH values for calls
     * @param calldatas Call data for each target
     * @param title Proposal title
     * @param description Proposal description
     * @param votingType Type of voting mechanism
     */
    function proposeWithType(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory title,
        string memory description,
        VotingType votingType
    ) public returns (uint256) {
        // Check proposer has minimum tokens
        require(
            token().getPastVotes(msg.sender, clock() - 1) >= _proposalThresholdValue,
            "Governor: proposer votes below proposal threshold"
        );

        // Create proposal using parent function
        uint256 proposalId = super.propose(
            targets,
            values,
            calldatas,
            string(abi.encodePacked(title, "\n", description))
        );

        // Store metadata
        proposalMetadata[proposalId] = ProposalMetadata({
            title: title,
            description: description,
            votingType: votingType,
            proposer: msg.sender,
            snapshotBlock: proposalSnapshot(proposalId)
        });

        // Track proposal ID
        proposalIds.push(proposalId);

        emit ProposalCreatedWithType(proposalId, msg.sender, title, votingType);

        return proposalId;
    }

    /**
     * @dev Override propose to enforce threshold
     */
    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description
    ) public virtual override(Governor) returns (uint256) {
        require(
            token().getPastVotes(msg.sender, clock() - 1) >= _proposalThresholdValue,
            "Governor: proposer votes below proposal threshold"
        );

        uint256 proposalId = super.propose(targets, values, calldatas, description);

        // Default to standard voting
        proposalMetadata[proposalId] = ProposalMetadata({
            title: "Proposal",
            description: description,
            votingType: VotingType.Standard,
            proposer: msg.sender,
            snapshotBlock: proposalSnapshot(proposalId)
        });

        proposalIds.push(proposalId);

        return proposalId;
    }

    // ============ Voting Functions ============

    /**
     * @dev Cast a vote on a proposal
     * @param proposalId The proposal ID
     * @param support Vote support (0=Against, 1=For, 2=Abstain)
     */
    function castVote(
        uint256 proposalId,
        uint8 support
    ) public virtual override returns (uint256) {
        address voter = msg.sender;
        return _castVote(proposalId, voter, support, "");
    }

    /**
     * @dev Cast a vote with reason
     */
    function castVoteWithReason(
        uint256 proposalId,
        uint8 support,
        string calldata reason
    ) public virtual override returns (uint256) {
        address voter = msg.sender;
        return _castVote(proposalId, voter, support, reason);
    }

    /**
     * @dev Cast a quadratic vote with specified number of votes
     * @param proposalId The proposal ID
     * @param support Vote support
     * @param numVotes Number of votes to cast (cost = numVotes^2)
     */
    function castQuadraticVote(
        uint256 proposalId,
        uint8 support,
        uint256 numVotes
    ) public returns (uint256) {
        require(
            proposalMetadata[proposalId].votingType == VotingType.Quadratic,
            "Governor: proposal is not quadratic voting"
        );
        
        require(
            state(proposalId) == ProposalState.Active,
            "Governor: vote not currently active"
        );

        address voter = msg.sender;
        uint256 snapshotBlock = proposalSnapshot(proposalId);
        uint256 votingPower = token().getPastVotes(voter, snapshotBlock);

        // Calculate cost (votes^2)
        uint256 cost = numVotes * numVotes;
        require(cost <= votingPower, "Governor: insufficient voting power for quadratic vote");

        // Record the vote - weight is numVotes, not the cost
        _proposalVotes[proposalId].votesUsed[voter] = cost;
        
        // Mark as voted and count
        _proposalVotes[proposalId].hasVoted[voter] = true;
        
        if (support == uint8(VoteSupport.Against)) {
            _proposalVotes[proposalId].againstVotes += numVotes;
        } else if (support == uint8(VoteSupport.For)) {
            _proposalVotes[proposalId].forVotes += numVotes;
        } else if (support == uint8(VoteSupport.Abstain)) {
            _proposalVotes[proposalId].abstainVotes += numVotes;
        } else {
            revert("Governor: invalid vote type");
        }

        emit VoteCast(voter, proposalId, support, numVotes, "");
        emit VoteCastWithType(voter, proposalId, support, numVotes, VotingType.Quadratic);

        return numVotes;
    }

    /**
     * @dev Calculate integer square root
     */
    function sqrt(uint256 x) public pure returns (uint256) {
        if (x == 0) return 0;
        
        uint256 z = (x + 1) / 2;
        uint256 y = x;
        
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
        
        return y;
    }

    // ============ View Functions ============

    /**
     * @dev Check if account has voted on proposal
     */
    function hasVoted(
        uint256 proposalId,
        address account
    ) public view virtual override returns (bool) {
        return _proposalVotes[proposalId].hasVoted[account];
    }

    /**
     * @dev Get proposal votes
     */
    function proposalVotes(
        uint256 proposalId
    ) public view returns (uint256 againstVotes, uint256 forVotes, uint256 abstainVotes) {
        ProposalVotesData storage pv = _proposalVotes[proposalId];
        return (pv.againstVotes, pv.forVotes, pv.abstainVotes);
    }

    /**
     * @dev Get all proposal IDs
     */
    function getAllProposalIds() public view returns (uint256[] memory) {
        return proposalIds;
    }

    /**
     * @dev Get proposal count
     */
    function proposalCount() public view returns (uint256) {
        return proposalIds.length;
    }

    /**
     * @dev Get proposal threshold (minimum tokens to propose)
     */
    function proposalThreshold()
        public
        view
        override(Governor, GovernorSettings)
        returns (uint256)
    {
        return _proposalThresholdValue;
    }

    /**
     * @dev Set proposal threshold (only governance)
     */
    function setProposalThreshold(uint256 newThreshold) public override onlyGovernance {
        _proposalThresholdValue = newThreshold;
    }

    // ============ Required Overrides ============

    /**
     * @dev Override to implement quorum check  
     */
    function _quorumReached(
        uint256 proposalId
    ) internal view virtual override returns (bool) {
        ProposalVotesData storage pv = _proposalVotes[proposalId];
        return pv.forVotes >= quorum(proposalSnapshot(proposalId));
    }

    /**
     * @dev Override to implement vote counting
     */
    function _voteSucceeded(
        uint256 proposalId
    ) internal view virtual override returns (bool) {
        ProposalVotesData storage pv = _proposalVotes[proposalId];
        return pv.forVotes > pv.againstVotes;
    }

    /**
     * @dev Clock mode - use block numbers
     */
    function CLOCK_MODE() public pure override(Governor, GovernorVotes) returns (string memory) {
        return "mode=blocknumber&from=default";
    }

    /**
     * @dev Current clock value
     */
    function clock() public view override(Governor, GovernorVotes) returns (uint48) {
        return uint48(block.number);
    }

    /**
     * @dev Voting delay getter
     */
    function votingDelay()
        public
        view
        override(Governor, GovernorSettings)
        returns (uint256)
    {
        return super.votingDelay();
    }

    /**
     * @dev Voting period getter
     */
    function votingPeriod()
        public
        view
        override(Governor, GovernorSettings)
        returns (uint256)
    {
        return super.votingPeriod();
    }

    /**
     * @dev Quorum getter
     */
    function quorum(
        uint256 blockNumber
    ) public view override(Governor, GovernorVotesQuorumFraction) returns (uint256) {
        return super.quorum(blockNumber);
    }
}
