import fs from 'fs';
import path from 'path';
import solc from 'solc';
import { ethers } from 'ethers';

const contractsDir = path.join(process.cwd(), 'contracts');

async function loadCompiler() {
  const version = 'v0.8.20+commit.a1b79de6';
  return new Promise((resolve, reject) => {
    solc.loadRemoteVersion(version, (err, solcSpecific) => {
      if (err) return reject(err);
      resolve(solcSpecific);
    });
  });
}

function findImport(dependency) {
  const nodePath = path.join(process.cwd(), dependency);
  if (fs.existsSync(nodePath)) return { contents: fs.readFileSync(nodePath, 'utf8') };

  const nodePath2 = path.join(process.cwd(), 'node_modules', dependency);
  if (fs.existsSync(nodePath2)) return { contents: fs.readFileSync(nodePath2, 'utf8') };

  const alt = path.join(contractsDir, dependency);
  if (fs.existsSync(alt)) return { contents: fs.readFileSync(alt, 'utf8') };

  return { error: 'File not found' };
}

async function compileAll(solcCompiler) {
  const input = {
    language: 'Solidity',
    sources: {},
    settings: {
      optimizer: { enabled: true, runs: 200 },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode.object']
        }
      }
    }
  };

  const files = fs.readdirSync(contractsDir).filter(f => f.endsWith('.sol'));
  for (const f of files) {
    input.sources[path.join('contracts', f)] = { content: fs.readFileSync(path.join(contractsDir, f), 'utf8') };
  }

  const output = JSON.parse(solcCompiler.compile(JSON.stringify(input), { import: (d) => findImport(d) }));
  if (output.errors) {
    const errors = output.errors.filter(e => e.severity === 'error');
    if (errors.length) {
      console.error('Compilation errors:', errors);
      throw new Error('Compilation failed');
    }
  }
  return output.contracts;
}

async function main() {
  console.log('Compiling contracts (solc)...');
  const solcCompiler = await loadCompiler();
  const compiled = await compileAll(solcCompiler);
  console.log('Compiled keys:', Object.keys(compiled));

  const keyToken = Object.keys(compiled).find(k => k.toLowerCase().endsWith('mytoken.sol'));
  const keyDex = Object.keys(compiled).find(k => k.toLowerCase().endsWith('simpledex.sol'));

  const tokenCompiled = keyToken ? compiled[keyToken].MyToken : undefined;
  const dexCompiled = keyDex ? compiled[keyDex].SimpleDEX : undefined;

  if (!tokenCompiled || !dexCompiled) {
    console.error('Compiled output does not contain expected contract objects.');
    console.error(JSON.stringify(Object.keys(compiled), null, 2));
    throw new Error('Missing compiled contract');
  }

  const rpc = process.env.RPC_URL || 'http://127.0.0.1:8545';
  const provider = new ethers.JsonRpcProvider(rpc);

  // Helper: wait for provider to be ready, with retries
  async function waitForProvider(p, retries = 5, delayMs = 1000) {
    for (let i = 0; i < retries; i++) {
      try {
        await p.getBlockNumber();
        return;
      } catch (e) {
        if (i === retries - 1) throw e;
        console.log(`JsonRpcProvider not ready, retrying in ${delayMs}ms... (${i + 1}/${retries})`);
        await new Promise(r => setTimeout(r, delayMs));
      }
    }
  }

  try {
    await waitForProvider(provider, 6, 1000);
  } catch (e) {
    console.error('\nError: could not connect to JSON-RPC at', rpc);
    console.error('Hint: make sure you have a local node running (run `npm run start:node` or `npx hardhat node`).');
    console.error('If you want the script to start a local node automatically, run `npx hardhat node` in a separate terminal then re-run this script.');
    throw e;
  }

  const localPrivateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
  const signer = new ethers.Wallet(localPrivateKey, provider);

  console.log('Deploying Token A...');
  const TokenFactory = new ethers.ContractFactory(tokenCompiled.abi, tokenCompiled.evm.bytecode.object, signer);
  const tokenA = await TokenFactory.deploy('Token A','TKA', ethers.parseEther('1000000'));
  await tokenA.waitForDeployment();

  console.log('Deploying Token B...');
  const tokenB = await TokenFactory.deploy('Token B','TKB', ethers.parseEther('1000000'));
  await tokenB.waitForDeployment();

  console.log('Deploying DEX...');
  const DexFactory = new ethers.ContractFactory(dexCompiled.abi, dexCompiled.evm.bytecode.object, signer);
  const dex = await DexFactory.deploy(tokenA.target, tokenB.target);
  await dex.waitForDeployment();

  console.log('Token A:', tokenA.target);
  console.log('Token B:', tokenB.target);
  console.log('DEX:', dex.target);

  const envContent = `VITE_TOKEN_A_ADDRESS=${tokenA.target}\nVITE_TOKEN_B_ADDRESS=${tokenB.target}\nVITE_DEX_ADDRESS=${dex.target}\nVITE_RPC_URL=${rpc}\n`;
  fs.writeFileSync(path.join(process.cwd(),'frontend','.env'), envContent);
  console.log('Wrote frontend/.env');
}

main().catch(err => {
  console.error('Deploy failed:', err);
  process.exit(1);
});