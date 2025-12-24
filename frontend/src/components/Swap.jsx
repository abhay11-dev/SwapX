import React, { useState } from 'react';
import { ethers } from 'ethers';
import SimpleDEX from '../abis/SimpleDEX.json';
import MyToken from '../abis/MyToken.json';

export default function Swap({ signer, tokenAAddress, tokenBAddress, dexAddress }) {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const doSwapAforB = async () => {
    if (!signer) return alert('Connect wallet');
    setLoading(true);
    setMessage(null);
    try {
      const dex = new ethers.Contract(dexAddress, SimpleDEX.abi, signer);
      const tokenA = new ethers.Contract(tokenAAddress, MyToken.abi, signer);

      const parsed = ethers.parseEther(amount || '0');
      if (parsed <= 0n) return alert('Enter amount greater than 0');

      await tokenA.approve(dexAddress, parsed);
      const tx = await dex.swapAforB(parsed);
      await tx.wait();
      setMessage('Swap executed successfully');
      setAmount('');
    } catch (err) {
      console.error(err);
      setMessage('Swap failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-2xl font-bold mb-4">Swap</h3>

      {message && <div className="mb-3 text-sm text-gray-700">{message}</div>}

      <div className="space-y-3">
        <input type="number" min="0" value={amount} onChange={(e)=>setAmount(e.target.value)} className="w-full p-3 rounded border" placeholder="Amount (in tokens)" />
        <div className="flex space-x-2">
          <button onClick={doSwapAforB} disabled={loading} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded">Swap A → B</button>
        </div>
      </div>
    </div>
  );
}
