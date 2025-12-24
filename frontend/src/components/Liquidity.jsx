import React, { useState } from 'react';
import { ethers } from 'ethers';
import SimpleDEX from '../abis/SimpleDEX.json';
import MyToken from '../abis/MyToken.json';

export default function Liquidity({ signer, tokenAAddress, tokenBAddress, dexAddress }) {
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [liqToRemove, setLiqToRemove] = useState('');
  const [userLiquidity, setUserLiquidity] = useState('0');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchUserLiquidity = async () => {
    if (!signer) return;
    try {
      const dex = new ethers.Contract(dexAddress, SimpleDEX.abi, signer);
      const addr = await signer.getAddress();
      const raw = await dex.liquidity(addr);
      setUserLiquidity(ethers.formatEther(raw));
    } catch (err) {
      console.error('Failed to fetch liquidity:', err);
    }
  };

  // Fetch user liquidity when signer or dex address changes
  React.useEffect(() => {
    fetchUserLiquidity();
  }, [signer, dexAddress]);

  const addLiquidity = async () => {
    if (!signer) return alert('Connect wallet');
    setLoading(true);
    setMessage(null);
    try {
      const dex = new ethers.Contract(dexAddress, SimpleDEX.abi, signer);
      const tokenA = new ethers.Contract(tokenAAddress, MyToken.abi, signer);
      const tokenB = new ethers.Contract(tokenBAddress, MyToken.abi, signer);

      const a = ethers.parseEther(amountA || '0');
      const b = ethers.parseEther(amountB || '0');

      if (a <= 0n || b <= 0n) return alert('Enter amounts greater than 0');

      await tokenA.approve(dexAddress, a);
      await tokenB.approve(dexAddress, b);
      const tx = await dex.addLiquidity(a, b);
      await tx.wait();
      setMessage('Liquidity added successfully');
      setAmountA('');
      setAmountB('');
      await fetchUserLiquidity();
    } catch (err) {
      console.error(err);
      setMessage('Add liquidity failed');
    } finally {
      setLoading(false);
    }
  };

  const removeLiquidity = async () => {
    if (!signer) return alert('Connect wallet');
    setLoading(true);
    setMessage(null);
    try {
      const dex = new ethers.Contract(dexAddress, SimpleDEX.abi, signer);
      const liq = ethers.parseEther(liqToRemove || '0');
      if (liq <= 0n) return alert('Enter liquidity to remove');
      const tx = await dex.removeLiquidity(liq);
      await tx.wait();
      setMessage('Liquidity removed successfully');
      setLiqToRemove('');
      await fetchUserLiquidity();
    } catch (err) {
      console.error(err);
      setMessage('Remove liquidity failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-2xl font-bold mb-4">Add / Remove Liquidity</h3>

      {message && <div className="mb-3 text-sm text-gray-700">{message}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-sm text-gray-600 mb-2">Token A amount</p>
          <input type="number" min="0" value={amountA} onChange={(e)=>setAmountA(e.target.value)} className="w-full p-3 rounded border" placeholder="Amount A (in tokens)" />
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-2">Token B amount</p>
          <input type="number" min="0" value={amountB} onChange={(e)=>setAmountB(e.target.value)} className="w-full p-3 rounded border" placeholder="Amount B (in tokens)" />
        </div>
      </div>

      <div className="flex space-x-3 mb-6">
        <button onClick={addLiquidity} disabled={loading} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded">Add Liquidity</button>
        <div className="text-sm text-gray-600 self-center">Current your LP: <strong>{parseFloat(userLiquidity || '0').toFixed(6)}</strong></div>
      </div>

      <hr className="my-4" />

      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-2">LP tokens to remove</p>
        <input type="number" min="0" value={liqToRemove} onChange={(e)=>setLiqToRemove(e.target.value)} className="w-full p-3 rounded border" placeholder="LP amount to burn (in tokens)" />
      </div>

      <div className="flex space-x-3">
        <button onClick={removeLiquidity} disabled={loading} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded">Remove Liquidity</button>
      </div>
    </div>
  );
}
