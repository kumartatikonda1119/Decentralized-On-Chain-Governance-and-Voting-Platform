# Decentralized On-Chain Governance and Voting Platform

A full-stack decentralized governance platform built with Solidity, Hardhat, and Next.js. This platform enables token holders to create proposals, vote using standard (1T1V) or quadratic voting mechanisms, and participate in decentralized decision-making.

## Features

### Smart Contracts
- **GovernanceToken (ERC-20)**: ERC-20 token with ERC20Votes extension for snapshot-based voting power
- **MyGovernor**: OpenZeppelin Governor implementation with custom extensions
  - Standard voting (One Token = One Vote)
  - Quadratic voting (cost = votes²)
  - Configurable proposal threshold, voting delay, and voting period
  - Vote delegation support

### Governance Features
- **Proposal Lifecycle**: Pending → Active → Succeeded/Defeated → Executed
- **Voting Types**: Choose between standard 1T1V or quadratic voting per proposal
- **Delegation**: Delegate your voting power to any address
- **Snapshots**: Voting power is captured at proposal creation time

### Frontend
- Modern Next.js 14 with TypeScript and Tailwind CSS
- MetaMask wallet integration
- Real-time proposal tracking with vote visualization
- Interactive voting interface with quadratic vote calculator
- Statistics dashboard with charts

## Project Structure

```
DecentralizedGovernance/
├── contracts/
│   ├── GovernanceToken.sol    # ERC-20 governance token with voting
│   └── MyGovernor.sol         # Governor contract with dual voting
├── scripts/
│   └── deploy.js              # Deployment script
├── test/
│   └── governance.test.js     # Comprehensive test suite
├── frontend/
│   ├── app/                   # Next.js app router
│   ├── components/            # React components
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Contract ABIs
│   └── types/                 # TypeScript types
├── deployments/               # Deployed contract addresses
├── docker-compose.yml         # Docker orchestration
├── Dockerfile.hardhat         # Hardhat node container
└── Dockerfile.frontend        # Frontend container
```

## Prerequisites

- Node.js 18+
- npm or yarn
- MetaMask browser extension
- Docker and Docker Compose (for containerized deployment)

## Quick Start

### 1. Install Dependencies

```bash
# Install root dependencies (Hardhat, contracts)
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Compile Contracts

```bash
npx hardhat compile
```

### 3. Run Tests

```bash
npx hardhat test
```

Expected output: 32 passing tests covering token functionality, governance, voting, and edge cases.

### 4. Start Local Blockchain

```bash
npx hardhat node
```

This starts a local Ethereum node at `http://localhost:8545` with pre-funded accounts.

### 5. Deploy Contracts

In a new terminal:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

This deploys:
- GovernanceToken with 1,000,000 initial supply
- MyGovernor with 1 block delay, 50 block voting period, 4% quorum

Contract addresses are saved to `deployments/localhost.json` and `frontend/lib/addresses.json`.

### 6. Start Frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7. Connect MetaMask

1. Add Hardhat Network to MetaMask:
   - Network Name: Hardhat Local
   - RPC URL: http://localhost:8545
   - Chain ID: 31337
   - Currency Symbol: ETH

2. Import a test account using one of the private keys from `npx hardhat node` output.

## Docker Deployment

### Build and Run with Docker Compose

```bash
docker-compose up --build
```

This starts:
- Hardhat node at http://localhost:8545
- Frontend at http://localhost:3000

### Individual Container Commands

```bash
# Build Hardhat container
docker build -f Dockerfile.hardhat -t governance-hardhat .

# Build Frontend container
docker build -f Dockerfile.frontend -t governance-frontend .

# Run Hardhat node
docker run -p 8545:8545 governance-hardhat

# Run Frontend
docker run -p 3000:3000 governance-frontend
```

## Usage Guide

### Creating a Proposal

1. Connect your wallet
2. Ensure you have at least 10,000 GOV tokens (proposal threshold)
3. Click "Create Proposal"
4. Enter title and description
5. Select voting type (Standard or Quadratic)
6. Submit the transaction

### Voting on Proposals

1. Wait for the proposal to become Active (after voting delay)
2. Click on a proposal to view details
3. If using quadratic voting, enter the number of votes (cost = votes²)
4. Click "Vote For", "Vote Against", or "Abstain"
5. Confirm the transaction in MetaMask

### Delegating Votes

1. Click "Delegate Votes"
2. Enter the delegatee address (or click "Self" to self-delegate)
3. Submit the transaction

**Note**: You must delegate to yourself to activate your voting power!

## Contract Configuration

| Parameter | Value | Description |
|-----------|-------|-------------|
| Voting Delay | 1 block | Time before voting starts |
| Voting Period | 50 blocks | Duration of voting |
| Proposal Threshold | 10,000 GOV | Tokens needed to create proposal |
| Quorum | 4% | Minimum participation required |
| Initial Supply | 1,000,000 GOV | Minted to deployer |
| Max Supply | 1,000,000,000 GOV | Maximum token supply |

## API Reference

### GovernanceToken

```solidity
// Delegate voting power
function delegate(address delegatee) external

// Check voting power at specific block
function getPastVotes(address account, uint256 blockNumber) external view returns (uint256)

// Get current voting power
function getVotes(address account) external view returns (uint256)
```

### MyGovernor

```solidity
// Create proposal with voting type
function proposeWithType(
    address[] memory targets,
    uint256[] memory values,
    bytes[] memory calldatas,
    string memory title,
    string memory description,
    VotingType votingType
) external returns (uint256)

// Cast vote (standard)
function castVote(uint256 proposalId, uint8 support) external returns (uint256)

// Cast quadratic vote
function castQuadraticVote(uint256 proposalId, uint8 support, uint256 numVotes) external returns (uint256)

// Get proposal metadata
function proposalMetadata(uint256 proposalId) external view returns (
    string memory title,
    string memory description,
    VotingType votingType,
    address proposer,
    uint256 snapshotBlock
)

// Get all proposal IDs
function getAllProposalIds() external view returns (uint256[] memory)
```

## Testing

Run the complete test suite:

```bash
npx hardhat test
```

Run specific tests:

```bash
npx hardhat test --grep "GovernanceToken"
npx hardhat test --grep "quadratic"
```

Run with gas reporting:

```bash
REPORT_GAS=true npx hardhat test
```

## Environment Variables

Create a `.env` file in the root directory:

```env
# Sepolia testnet (optional)
SEPOLIA_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
PRIVATE_KEY=your_private_key_here

# Etherscan verification (optional)
ETHERSCAN_API_KEY=your_etherscan_api_key
```

## Frontend Data Test IDs

For testing purposes, the following data-testid attributes are available:

| Element | data-testid |
|---------|-------------|
| Connect Wallet Button | `connect-wallet-button` |
| User Address Display | `user-address` |
| Proposal List Item | `proposal-list-item` |
| Vote For Button | `vote-for-button` |
| Vote Against Button | `vote-against-button` |
| Vote Abstain Button | `vote-abstain-button` |

## Technology Stack

- **Smart Contracts**: Solidity 0.8.25, OpenZeppelin Contracts v5.0.0
- **Development**: Hardhat v2.19.0 with Hardhat Toolbox
- **Testing**: Mocha, Chai, Hardhat Network Helpers
- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Charts**: Recharts
- **Blockchain Interaction**: ethers.js v6

## Security Considerations

- Contracts inherit from audited OpenZeppelin implementations
- Voting power is snapshot-based to prevent double voting
- Quadratic voting uses committed token cost to prevent manipulation
- Proposal threshold prevents spam
- Quorum requirements ensure sufficient participation

## License

MIT License

## Acknowledgments

- [OpenZeppelin](https://openzeppelin.com/) for secure smart contract libraries
- [Hardhat](https://hardhat.org/) for development environment
- [Next.js](https://nextjs.org/) for React framework
