# SwapX — Minimal DEX 🚀

**SwapX** is a minimal educational decentralized exchange (DEX) that demonstrates a constant-product AMM for two ERC-20 tokens (A & B). It includes
- Solidity contracts (Hardhat) implementing a small AMM (`SimpleDEX`) and a test token (`MyToken`),
- A React + Vite frontend to interact with the DEX, and
- A lightweight Express backend that listens to on-chain events and stores a simple history.

---

## 🔍 Project summary

- **Purpose:** Teach AMM mechanics and full-stack dApp development (contracts → backend event listener → frontend UI).
- **Core features:** token deployment, add/remove liquidity, swap A ↔️ B (constant-product with 0.3% fee), event history.
- **Status:** Local development friendly — run a Hardhat node, deploy, then run backend and frontend locally.

---

## 🧩 Tech stack

- Smart Contracts: Solidity (0.8.x), Hardhat
- Libraries: OpenZeppelin ERC-20
- Backend: Node.js, Express, ethers.js
- Frontend: React (Vite), Tailwind CSS, ethers.js
- Testing: Hardhat + Mocha/Chai

---

## 📐 Architecture & workflow

1. **Contracts** — `MyToken` (ERC-20) and `SimpleDEX` (AMM) are compiled and deployed to a JSON-RPC node (Hardhat).
2. **Deploy** — `scripts/deploy.js` / `scripts/deploy_local.js` deploy contracts and write addresses to `frontend/.env`.
3. **Backend Listener** — Express server reads `frontend/.env` to find the DEX address and attaches event listeners to record `LiquidityAdded`, `LiquidityRemoved`, and `Swap` events to `backend/data/history.json`.
4. **Frontend** — React UI connects a wallet (MetaMask), calls contract methods (approve, addLiquidity, removeLiquidity, swapAforB), and reads balances & LP positions.

---

## 🚀 Local development guide

Prerequisites: Node.js (v18+ recommended), npm, and optionally MetaMask for UI testing.

1. Install dependencies (root + frontend + backend)

```bash
# From repo root
npm install
cd frontend && npm install && cd ../backend && npm install
```

2. Start a local Hardhat node

```bash
npm run start:node
# or
npx hardhat node
```

3. Deploy contracts to the local node (this writes `frontend/.env` with addresses)

```bash
npm run deploy:local
# or
npx hardhat run scripts/deploy.js --network localhost
```

> Note: `scripts/deploy_local.js` now retries JSON-RPC connectivity and prints a helpful hint if it cannot connect to `http://127.0.0.1:8545`.

4. Start backend server (runs event listener)

```bash
cd backend
npm run dev
```

If you get an `EADDRINUSE` error, pick another port: `PORT=4001 npm run dev`.

5. Start frontend (Vite)

```bash
cd frontend
npm run dev
```

Open http://localhost:5173, connect your wallet (MetaMask), and interact with the UI (Swap / Add Liquidity / Remove Liquidity).

---

## 🧪 Testing

Run smart contract unit tests:

```bash
npx hardhat test --show-stack-traces
```

Tests cover deployment, adding initial liquidity, swaps, and liquidity removal.

---

## 🔧 Environment variables

- `VITE_TOKEN_A_ADDRESS` — address of deployed Token A (set by deploy script)
- `VITE_TOKEN_B_ADDRESS` — address of deployed Token B (set by deploy script)
- `VITE_DEX_ADDRESS` — address of deployed DEX contract (set by deploy script)
- `VITE_RPC_URL` — RPC URL used by frontend (defaults to `http://127.0.0.1:8545`)

The deploy script writes `frontend/.env` with the first three values automatically when you run the deploy command above.

---

## 🧾 API Endpoints (backend)

- `GET /health` — health check
- `GET /api/history` — all recorded events
- `GET /api/history/:address` — events filtered by address (user/provider)

The listener persists events to `backend/data/history.json`.

---

## 💡 Troubleshooting

- Deploy failed with `ECONNREFUSED 127.0.0.1:8545`: ensure you started the Hardhat node (`npm run start:node`) before running deploy.
- Backend `EADDRINUSE`: choose a different `PORT` environment variable (for example `PORT=4001 npm run dev`).
- Frontend shows "Contracts not deployed or addresses missing": run the deploy command to populate `frontend/.env`.

---

## 🛠️ Recommended next steps

- Replace `alert()` calls in the frontend with a proper notification system (e.g., Toasts).
- Add E2E tests (Cypress/Playwright) to exercise Swap and Liquidity flows.
- Add CI scripts to run `npx hardhat test` and basic lint checks.

---

## 🤝 Contributing

Contributions welcome. Open issues or PRs for bug fixes, new features, or improvements to tests and documentation.

---

## 📄 License

MIT

---

If you want, I can now run the full end-to-end local flow (start node, deploy contracts, start backend & frontend, and exercise the UI flows) and report back with any issues I find. Just say: **"Yes, run E2E"** and I'll proceed.
