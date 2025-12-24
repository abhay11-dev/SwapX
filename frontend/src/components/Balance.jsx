import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import MyTokenABI from '../abis/MyToken.json';

/**
 * Balance Component
 * Displays user token balances
 */
function Balance({ signer, account, tokenAAddress, tokenBAddress }) {
  const [balances, setBalances] = useState({
    tokenA: '0',
    tokenB: '0',
    eth: '0'
  });
  const [loading, setLoading] = useState(true);

  // Fetch all balances
  useEffect(() => {
    const fetchBalances = async () => {
      if (!signer || !account) return;

      setLoading(true);
      try {
        // Get token contracts
        const tokenA = new ethers.Contract(tokenAAddress, MyTokenABI.abi, signer);
        const tokenB = new ethers.Contract(tokenBAddress, MyTokenABI.abi, signer);

        // Fetch balances
        const [balA, balB, ethBal] = await Promise.all([
          tokenA.balanceOf(account),
          tokenB.balanceOf(account),
          signer.provider.getBalance(account)
        ]);

        setBalances({
          tokenA: ethers.formatEther(balA),
          tokenB: ethers.formatEther(balB),
          eth: ethers.formatEther(ethBal)
        });
      } catch (error) {
        console.error('Error fetching balances:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBalances();
    
    // Update balances every 10 seconds
    const interval = setInterval(fetchBalances, 10000);
    return () => clearInterval(interval);
  }, [signer, account, tokenAAddress, tokenBAddress]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-2xl p-6">
        <h3 className="text-xl font-bold mb-4 text-gray-800">Your Balances</h3>
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-2xl p-6">
      <h3 className="text-xl font-bold mb-6 text-gray-800">Your Balances</h3>

      {/* ETH Balance */}
      <div className="mb-4 p-4 bg-gradient-to-r from-gray-100 to-gray-200 rounded-lg border border-gray-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center mr-3">
              <span className="text-white font-bold">Ξ</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-semibold">ETH</p>
              <p className="text-xs text-gray-500">Ethereum</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-gray-800">
              {parseFloat(balances.eth).toFixed(4)}
            </p>
          </div>
        </div>
      </div>

      {/* Token A Balance */}
      <div className="mb-4 p-4 bg-gradient-to-r from-purple-100 to-purple-200 rounded-lg border border-purple-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center mr-3">
              <span className="text-white font-bold">A</span>
            </div>
            <div>
              <p className="text-sm text-purple-900 font-semibold">Token A</p>
              <p className="text-xs text-purple-700">TKA</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-purple-900">
              {parseFloat(balances.tokenA).toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Token B Balance */}
      <div className="mb-4 p-4 bg-gradient-to-r from-pink-100 to-pink-200 rounded-lg border border-pink-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-pink-600 rounded-full flex items-center justify-center mr-3">
              <span className="text-white font-bold">B</span>
            </div>
            <div>
              <p className="text-sm text-pink-900 font-semibold">Token B</p>
              <p className="text-xs text-pink-700">TKB</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-pink-900">
              {parseFloat(balances.tokenB).toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Refresh Info */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500 text-center">
          Balances update automatically every 10 seconds
        </p>
      </div>
    </div>
  );
}

export default Balance;