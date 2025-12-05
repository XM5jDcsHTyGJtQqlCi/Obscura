# Obscura

**Privacy-Preserving Sealed-Bid Auction Protocol**

A decentralized auction marketplace implementing sealed-bid auctions using Fully Homomorphic Encryption (FHE). Bid amounts remain cryptographically private throughout the entire auction lifecycle, with winner determination computed entirely on encrypted data.

## Live Demo

**Application**: [https://fhe-obscura.vercel.app](https://fhe-obscura.vercel.app)

**Contract**: [`0xc1c6FD7970718C4Ae4315a124573f4279f7edbFA`](https://sepolia.etherscan.io/address/0xc1c6FD7970718C4Ae4315a124573f4279f7edbFA) (Sepolia)

## Problem Statement

Traditional online auctions suffer from several privacy and fairness issues:

- **Bid Sniping**: Bidders wait until the last moment to outbid by minimal amounts
- **Shill Bidding**: Sellers or collaborators artificially inflate prices
- **Information Asymmetry**: Platform operators can front-run or leak bid information
- **Privacy Leakage**: Losing bids reveal bidder valuations and price sensitivity

Obscura solves these problems by implementing true sealed-bid auctions where **no party**—including the blockchain validators, platform operators, or other bidders—can observe bid amounts until the auction concludes.

## Technical Architecture

### FHE Encryption Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT SIDE                                  │
├─────────────────────────────────────────────────────────────────────┤
│  1. User enters bid amount (plaintext)                              │
│  2. Zama Relayer SDK encrypts value → euint64                       │
│  3. SDK generates ZK proof of valid encryption                      │
│  4. (encryptedBid, proof) sent to contract                          │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      SMART CONTRACT                                  │
├─────────────────────────────────────────────────────────────────────┤
│  5. FHE.fromExternal() validates proof & imports encrypted value    │
│  6. FHE.ge(bid, reservePrice) → encrypted boolean                   │
│  7. FHE.gt(bid, currentWinning) → encrypted boolean                 │
│  8. FHE.select() updates winning bid (all operations on ciphertext) │
│  9. FHE.allowThis() + FHE.allow() set ACL permissions               │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      AUCTION END                                     │
├─────────────────────────────────────────────────────────────────────┤
│  10. Seller calls endAuction()                                      │
│  11. FHE.makePubliclyDecryptable() requests decryption              │
│  12. Zama Gateway decrypts winning bid for winner + seller only     │
│  13. Losing bidders can withdraw without revealing their bids       │
└─────────────────────────────────────────────────────────────────────┘
```

### Smart Contract Design

```solidity
contract PrivateAuction is ZamaEthereumConfig {
    struct Auction {
        euint64 reservePrice;    // Encrypted minimum acceptable price
        euint64 winningBid;      // Encrypted current highest bid
        address winningBidder;   // Updated via encrypted comparison
        // ...
    }

    struct Bid {
        euint64 bidAmount;       // Encrypted bid value
        ebool meetsReserve;      // Encrypted: bid >= reserve
        ebool isHighest;         // Encrypted: bid > currentWinning
        // ...
    }
}
```

### FHE Operations Used

| Operation | Purpose | Privacy Guarantee |
|-----------|---------|-------------------|
| `FHE.fromExternal()` | Import client-encrypted values with ZK proof | Validates encryption without decryption |
| `FHE.asEuint64()` | Convert plaintext to encrypted (seller reserve) | On-chain encryption for trusted values |
| `FHE.ge()` | Compare bid against reserve price | Result stays encrypted |
| `FHE.gt()` | Compare bid against current winning | Result stays encrypted |
| `FHE.select()` | Conditional update of winning bid | Selection logic on ciphertext |
| `FHE.and()` | Combine boolean conditions | Encrypted boolean logic |
| `FHE.allowThis()` | Grant contract self-access | ACL management |
| `FHE.allow()` | Grant user decryption rights | Selective disclosure |
| `FHE.makePubliclyDecryptable()` | Request decryption via Gateway | Controlled reveal |
| `FHE.toBytes32()` | Convert handle for events | Handle serialization |

## Technology Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Smart Contracts | Solidity | 0.8.24 |
| FHE Library | @fhevm/solidity | 0.9.1 |
| Hardhat Plugin | @fhevm/hardhat-plugin | 0.3.0-1 |
| Frontend | React + TypeScript | 18.x |
| Build Tool | Vite | 5.x |
| Wallet | RainbowKit + Wagmi | 2.x |
| FHE SDK | Zama Relayer SDK (CDN) | 0.3.0-5 |
| Network | Ethereum Sepolia | - |

## Project Structure

```
Obscura/
├── contracts/
│   └── PrivateAuction.sol      # Main FHE auction contract
├── frontend/
│   ├── src/
│   │   ├── components/         # React UI components
│   │   ├── hooks/
│   │   │   └── usePrivateAuction.ts  # Contract interaction hook
│   │   ├── lib/
│   │   │   ├── fhe.ts          # FHE SDK wrapper
│   │   │   ├── PrivateAuctionABI.ts  # Contract ABI
│   │   │   └── toast-utils.tsx # Transaction notifications
│   │   └── pages/              # Application routes
│   ├── index.html              # CDN SDK + COOP/COEP headers
│   └── vercel.json             # Deployment config
├── scripts/
│   ├── deploy.js               # Contract deployment
│   └── create-auctions.js      # Demo data setup
├── test/
│   ├── PrivateAuction.test.js  # Unit tests
│   └── PrivateAuction.edge.test.js  # Edge case tests
└── hardhat.config.js           # Hardhat + FHE plugin config
```

## Installation

### Prerequisites

- Node.js 18+
- MetaMask or WalletConnect-compatible wallet
- Sepolia testnet ETH ([Faucet](https://sepoliafaucet.com))

### Setup

```bash
# Clone repository
git clone <repository-url>
cd Obscura

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend && npm install
```

### Environment Configuration

Create `.env` in root directory:

```env
PRIVATE_KEY=your_deployer_private_key
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=your_etherscan_api_key
```

## Usage

### Contract Deployment

```bash
# Compile contracts
npm run compile

# Deploy to Sepolia
npm run deploy

# Verify on Etherscan
npm run verify <CONTRACT_ADDRESS>
```

### Run Frontend

```bash
cd frontend
npm run dev
```

Application available at `http://localhost:8080`

### Run Tests

```bash
# All tests (requires FHE mock environment)
npm test

# Unit tests only
npm run test:unit

# Edge case tests
npm run test:edge

# With gas reporting
npm run test:gas
```

## API Reference

### Create Auction (Plaintext Reserve)

```solidity
function createAuctionPlaintext(
    string calldata itemName,
    string calldata itemDescription,
    string calldata ipfsHash,
    uint256 duration,        // 1 hour to 90 days
    uint64 reservePricePlain // Plaintext reserve (encrypted on-chain)
) external returns (uint256 auctionId)
```

### Place Encrypted Bid

```solidity
function placeBid(
    uint256 auctionId,
    externalEuint64 bidAmountExt,  // Client-encrypted bid
    bytes calldata proof           // ZK proof from SDK
) external returns (uint256 bidId)
```

### End Auction

```solidity
function endAuction(uint256 auctionId) external
// Only callable by seller after auction duration expires
// Triggers decryption of winning bid via Zama Gateway
```

### Query Functions

```solidity
function getAuctionInfo(uint256 auctionId) external view returns (
    address seller,
    string memory itemName,
    string memory itemDescription,
    string memory ipfsHash,
    AuctionState state,
    uint256 startTime,
    uint256 endTime,
    uint256 totalBids,
    address winningBidder,
    bool hasWinner
)

function isAuctionActive(uint256 auctionId) external view returns (bool)
function getTimeRemaining(uint256 auctionId) external view returns (uint256)
function getAuctionBids(uint256 auctionId) external view returns (uint256[] memory)
function getUserBids(address user) external view returns (uint256[] memory)
```

## Security Considerations

### Cryptographic Guarantees

- **Bid Privacy**: All bid amounts encrypted with TFHE (Torus FHE)
- **Proof Validation**: ZK proofs prevent malformed ciphertext attacks
- **ACL Enforcement**: Decryption rights controlled by smart contract logic

### Contract Security

- **Seller Protection**: Sellers cannot bid on own auctions
- **Time Bounds**: Bids only accepted during active period
- **State Machine**: Strict auction lifecycle (Active → Ended → Settled)
- **Reentrancy Safe**: State updates before external calls

### Known Limitations

- **Gas Costs**: FHE operations ~10-100x more expensive than plaintext
- **Decryption Latency**: Gateway decryption takes ~30-60 seconds
- **Testnet Only**: Zama fhEVM currently on Sepolia

## Testing Coverage

| Test Category | Tests | Coverage |
|---------------|-------|----------|
| Basic Functionality | 7 | Deployment, version, auction creation |
| FHE Bidding | 9 | Encrypted bids, proofs, comparisons |
| Auction Lifecycle | 7 | Cancel, end, settle, withdraw |
| FHE Operations | 6 | All FHE.* functions verified |
| Events | 4 | All event emissions |
| Edge Cases | 15 | Zero bids, max values, strings, timing |
| Performance | 3 | Rapid operations, full lifecycle |

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/improvement`)
3. Run tests (`npm test`)
4. Commit changes (`git commit -am 'Add feature'`)
5. Push branch (`git push origin feature/improvement`)
6. Open Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## References

- [Zama fhEVM Documentation](https://docs.zama.ai/fhevm)
- [FHE Solidity Library](https://github.com/zama-ai/fhevm)
- [Zama Relayer SDK](https://www.npmjs.com/package/@zama-fhe/relayer-sdk)
- [TFHE Scheme Paper](https://eprint.iacr.org/2018/421)

---

**Built with Zama's Fully Homomorphic Encryption Technology**
