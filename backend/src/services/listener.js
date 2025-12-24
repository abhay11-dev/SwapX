const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

// In-memory history store
let history = [];
const HISTORY_FILE = path.join(__dirname, '..', '..', 'data', 'history.json');

function ensureHistoryFile() {
  const dir = path.dirname(HISTORY_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
}

function persist() {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
  } catch (err) {
    console.error('Failed to persist history:', err);
  }
}

function loadHistory() {
  try {
    ensureHistoryFile();
    const raw = fs.readFileSync(HISTORY_FILE);
    history = JSON.parse(raw.toString());
  } catch (err) {
    console.error('Failed to load history:', err);
    history = [];
  }
}

// Exports for routes
function getAllHistory() {
  return history;
}

function getHistoryByUser(address) {
  return history.filter((h) => h.from === address || h.to === address || h.user === address || h.provider === address);
}

function getStatistics() {
  return {
    totalEvents: history.length,
    swaps: history.filter(h => h.type === 'Swap').length,
    liquidityAdds: history.filter(h => h.type === 'LiquidityAdded').length,
    liquidityRemoves: history.filter(h => h.type === 'LiquidityRemoved').length
  };
}

async function startEventListener() {
  loadHistory();
  const rpc = process.env.RPC_URL || process.env.VITE_RPC_URL || 'http://127.0.0.1:8545';
  const provider = new ethers.JsonRpcProvider(rpc);

  // Try to get addresses from frontend env file if present
  let dexAddress;
  try {
    const frontendEnv = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', '.env'), 'utf-8');
    const lines = frontendEnv.split(/\r?\n/);
    for (const line of lines) {
      if (line.startsWith('VITE_DEX_ADDRESS=')) {
        dexAddress = line.split('=')[1].trim();
      }
    }
  } catch (e) {
    // ignore
  }

  if (!dexAddress) {
    console.warn('DEX address not found in frontend/.env — event listener will wait until available');
  }

  const abi = [
    'event LiquidityAdded(address indexed provider,uint256 amountA,uint256 amountB,uint256 liquidityMinted)',
    'event LiquidityRemoved(address indexed provider,uint256 amountA,uint256 amountB,uint256 liquidityBurned)',
    'event Swap(address indexed user,address indexed tokenIn,uint256 amountIn,address indexed tokenOut,uint256 amountOut)'
  ];

  const start = () => {
    if (!dexAddress) return;
    const contract = new ethers.Contract(dexAddress, abi, provider);

    contract.on('LiquidityAdded', (providerAddress, amountA, amountB, liquidityMinted, event) => {
      const item = {
        type: 'LiquidityAdded',
        provider: providerAddress,
        amountA: amountA.toString(),
        amountB: amountB.toString(),
        liquidity: liquidityMinted.toString(),
        txHash: event.transactionHash,
        blockNumber: event.blockNumber,
        timestamp: Date.now()
      };
      history.push(item);
      persist();
      console.log('Event LiquidityAdded', item);
    });

    contract.on('LiquidityRemoved', (providerAddress, amountA, amountB, liquidityBurned, event) => {
      const item = {
        type: 'LiquidityRemoved',
        provider: providerAddress,
        amountA: amountA.toString(),
        amountB: amountB.toString(),
        liquidity: liquidityBurned.toString(),
        txHash: event.transactionHash,
        blockNumber: event.blockNumber,
        timestamp: Date.now()
      };
      history.push(item);
      persist();
      console.log('Event LiquidityRemoved', item);
    });

    contract.on('Swap', (user, tokenIn, amountIn, tokenOut, amountOut, event) => {
      const item = {
        type: 'Swap',
        user,
        tokenIn,
        amountIn: amountIn.toString(),
        tokenOut,
        amountOut: amountOut.toString(),
        txHash: event.transactionHash,
        blockNumber: event.blockNumber,
        timestamp: Date.now()
      };
      history.push(item);
      persist();
      console.log('Event Swap', item);
    });

    console.log('Event listener attached to', dexAddress);
  };

  // Try immediately and retry later
  start();
  setInterval(() => {
    if (!dexAddress) {
      try {
        const frontendEnv = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', '.env'), 'utf-8');
        const lines = frontendEnv.split(/\r?\n/);
        for (const line of lines) {
          if (line.startsWith('VITE_DEX_ADDRESS=')) {
            dexAddress = line.split('=')[1].trim();
          }
        }
      } catch (e) {}
      if (dexAddress) start();
    }
  }, 30000);
}

module.exports = {
  startEventListener,
  getAllHistory,
  getHistoryByUser,
  getStatistics
};
