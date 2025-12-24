import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import ConnectWallet from './components/ConnectWallet';
import Swap from './components/Swap';
import Liquidity from './components/Liquidity';
import Balance from './components/Balance';

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [activeTab, setActiveTab] = useState('swap');

  // Contract addresses - UPDATE THESE after deployment
  const TOKEN_A_ADDRESS = import.meta.env.VITE_TOKEN_A_ADDRESS || '0x...';
  const TOKEN_B_ADDRESS = import.meta.env.VITE_TOKEN_B_ADDRESS || '0x...';
  const DEX_ADDRESS = import.meta.env.VITE_DEX_ADDRESS || '0x...';

  // Initialize wallet connection
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('Please install MetaMask!');
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();

      setProvider(provider);
      setSigner(signer);
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));

      console.log('Connected:', accounts[0]);
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect wallet');
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
  };

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
        } else {
          disconnectWallet();
        }
      });

      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                🚀 SwapX DEX
              </h1>
              <p className="text-gray-300">Decentralized Token Exchange</p>
            </div>
            <ConnectWallet
              account={account}
              chainId={chainId}
              onConnect={connectWallet}
              onDisconnect={disconnectWallet}
            />
          </div>
        </header>

        {/* Main Content */}
        {!account ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <p className="text-white text-xl mb-4">
                Connect your wallet to start trading
              </p>
              <button
                onClick={connectWallet}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-lg transition duration-200"
              >
                Connect Wallet
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Side - Trading Panel */}
            <div className="lg:col-span-2">
              {/* Tab Navigation */}
              <div className="flex space-x-2 mb-4">
                <button
                  onClick={() => setActiveTab('swap')}
                  className={`px-6 py-3 rounded-t-lg font-semibold transition ${
                    activeTab === 'swap'
                      ? 'bg-white text-purple-900'
                      : 'bg-purple-800 text-white hover:bg-purple-700'
                  }`}
                >
                  Swap
                </button>
                <button
                  onClick={() => setActiveTab('liquidity')}
                  className={`px-6 py-3 rounded-t-lg font-semibold transition ${
                    activeTab === 'liquidity'
                      ? 'bg-white text-purple-900'
                      : 'bg-purple-800 text-white hover:bg-purple-700'
                  }`}
                >
                  Liquidity
                </button>
              </div>

              {/* Trading Card */}
              <div className="bg-white rounded-lg shadow-2xl p-6">
                {(!TOKEN_A_ADDRESS || !TOKEN_B_ADDRESS || !DEX_ADDRESS || TOKEN_A_ADDRESS.startsWith('0x...')) ? (
                  <div className="text-center text-gray-700 py-12">
                    <p className="mb-3">Contracts not deployed or addresses missing.</p>
                    <p className="text-sm text-gray-500">Run <code className="bg-gray-100 px-2 py-1 rounded">npm run start:node</code> and then <code className="bg-gray-100 px-2 py-1 rounded">npm run deploy:local</code> to populate <code className="bg-gray-100 px-2 py-1 rounded">frontend/.env</code>.</p>
                  </div>
                ) : (
                  (activeTab === 'swap') ? (
                    <Swap
                      signer={signer}
                      tokenAAddress={TOKEN_A_ADDRESS}
                      tokenBAddress={TOKEN_B_ADDRESS}
                      dexAddress={DEX_ADDRESS}
                    />
                  ) : (
                    <Liquidity
                      signer={signer}
                      tokenAAddress={TOKEN_A_ADDRESS}
                      tokenBAddress={TOKEN_B_ADDRESS}
                      dexAddress={DEX_ADDRESS}
                    />
                  )
                )}
              </div>
            </div>

            {/* Right Side - Balances */}
            <div>
              <Balance
                signer={signer}
                account={account}
                tokenAAddress={TOKEN_A_ADDRESS}
                tokenBAddress={TOKEN_B_ADDRESS}
                dexAddress={DEX_ADDRESS}
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-400">
          <p>Built with Hardhat, React & Ethers.js</p>
          <p className="text-sm mt-2">⚠️ For educational purposes only</p>
        </footer>
      </div>
    </div>
  );
}

export default App;