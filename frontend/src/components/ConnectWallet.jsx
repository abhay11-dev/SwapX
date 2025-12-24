import React from 'react';

export default function ConnectWallet({ account, chainId, onConnect, onDisconnect }) {
  return (
    <div>
      {account ? (
        <div className="flex items-center space-x-4">
          <div className="text-white bg-purple-800 px-4 py-2 rounded">{account.slice(0,6)}...{account.slice(-4)}</div>
          <button onClick={onDisconnect} className="bg-red-500 text-white px-3 py-1 rounded">Disconnect</button>
        </div>
      ) : (
        <button onClick={onConnect} className="bg-green-500 text-white px-4 py-2 rounded">Connect Wallet</button>
      )}
    </div>
  );
}
