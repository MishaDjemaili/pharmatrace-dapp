# PharmaTrace DApp

**PharmaTrace** is a hybrid decentralized application for pharmaceutical product registration, lifecycle tracking, and auditability.  
The project combines a **Next.js frontend**, a **FastAPI backend**, and **Solidity smart contracts** deployed on the **Sepolia Ethereum testnet**.

The goal of the system is to improve trust, transparency, and traceability across the pharmaceutical supply chain by storing critical product lifecycle events on-chain, while using an off-chain backend for fast reads, audit endpoints, and a better user experience.

---

## Features

- Register pharmaceutical products on-chain
- Track product lifecycle stages through the supply chain
- Read product details directly from a deployed smart contract
- View on-chain tracking history through the backend API
- Audit product state and lifecycle consistency
- Connect MetaMask and send write transactions from the frontend
- Display transaction metadata such as:
  - transaction hash
  - block number
  - gas used
  - gas price
  - total transaction fee
  - timestamp
- Use a realistic product catalog for demo purposes
- Deploy and test the system on **Sepolia**

---

## System Architecture

PharmaTrace follows a **hybrid DApp architecture**:

### On-chain layer
- **Solidity smart contracts**
- deployed on **Sepolia**
- store product ownership, lifecycle state, and emitted events

### Off-chain layer
- **FastAPI backend**
- reads blockchain data using Web3
- exposes REST endpoints for:
  - health checks
  - product lookup
  - tracking history
  - audit results

### Frontend layer
- **Next.js + TypeScript**
- integrates with:
  - backend API for fast reads
  - MetaMask for signing transactions
- provides a user-friendly dashboard for interacting with the DApp

---

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Ethers.js
- MetaMask integration

### Backend
- Python
- FastAPI
- Pydantic
- Web3.py
- Pytest

### Smart Contracts
- Solidity
- Hardhat
- OpenZeppelin

### Blockchain
- Ethereum Sepolia Testnet

---

## Project Structure

```text
pharmatrace-dapp/
│
├── README.md
├── .gitignore
├── docker-compose.yml
├── .env.example
│
├── docs/
│   ├── installation-manual.md
│   ├── architecture-diagram.png
│   ├── screenshots/
│   └── coursework-report/
│
├── contracts/
│   ├── ProductManager.sol
│   ├── RoleManager.sol
│   ├── SupplyChain.sol
│   └── interfaces/
│
├── scripts/
│   ├── deploy.ts
│   ├── seed.ts
│   ├── verify.ts
│   └── grant_demo_roles.ts
│
├── test/
│   ├── SupplyChain.test.ts
│   ├── Roles.test.ts
│   └── ProductFlow.test.ts
│
├── frontend/
│   ├── package.json
│   ├── next.config.mjs
│   ├── .env.local.example
│   └── src/
│       ├── app/
│       ├── components/
│       ├── lib/
│       ├── hooks/
│       └── types/
│
├── backend-python/
│   ├── requirements.txt
│   ├── pyproject.toml
│   ├── .env.example
│   ├── app/
│   └── tests/
│
└── .github/
    └── workflows/
