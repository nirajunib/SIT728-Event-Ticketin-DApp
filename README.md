# Event Ticketing DApp

## Overview
This project implements a decentralized **Event Ticketing System** where tickets are minted as **ERC-721 NFTs**. It enables:
- Primary sales (organizer to buyer)
- Secondary resale with platform fee enforcement
- Secure withdrawals for organizers and sellers

Built with **Solidity, Truffle, Ganache, MetaMask, and ethers.js**.

---

## Features
- ✅ Event creation with capacity, price, and date  
- ✅ Ticket purchase (ERC-721 NFT)  
- ✅ Resale marketplace with platform fees (default 2.5%)  
- ✅ Secure withdrawals with `ReentrancyGuard`  
- ✅ Frontend integration via MetaMask  

---

## Project Structure
```

/                 # app.js + HTML frontend
contracts/        # Solidity smart contract
migrations/       # Truffle deployment scripts
test/             # Unit tests
truffle-config.js # Truffle configuration
package.json      # Dependencies and scripts

````

---

## Prerequisites
- Node.js v16+  
- Truffle v5  
- Ganache CLI  
- MetaMask (browser extension)  

---

## Setup

### 1. Install dependencies
```bash
npm install
````

### 2. Start Ganache

```bash
npm run start:ganache
```

### 3. Compile and migrate contracts

```bash
npm run compile
npm run migrate
```

### 4. Run tests

```bash
npm run test
```

### 5. Launch frontend

Use a local server:

```bash
npx lite-server
```

---

## Usage

1. Connect MetaMask to **Ganache (Chain ID 1337)**.
2. Create an event (enter name, date, price, capacity).
3. Buy tickets → Minted as NFTs.
4. View owned tickets in **My Tickets** section.
5. Resell tickets at chosen price.
6. Withdraw earnings as organizer or reseller.

---

## Security

* **Reentrancy protection** (`ReentrancyGuard`)
* **Pull-payment model** for withdrawals
* **Static analysis** with Slither & Mythril
* **Access control** with Ownable

---

## Future Work

* Seat-specific metadata with QR verification
* Layer-2 integration for scalability
* Zero-knowledge proofs for privacy
* Decentralized identity integration

---

## License

MIT License. Based on OpenZeppelin Contracts.
