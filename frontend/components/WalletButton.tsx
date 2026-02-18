'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useSolanaProgram } from '@/hooks/useSolanaProgram';

export default function WalletButton() {
  const { connected, publicKey } = useWallet();
  const { isInitialized, isLoading, initializeUserAccount } = useSolanaProgram();

  const handleInitialize = async () => {
    try {
      await initializeUserAccount();
    } catch (err) {
      console.error('Failed to initialize:', err);
      alert('Failed to initialize account');
    }
  };

  return (
    <div className="w-full">
      {/* Simplified wallet button */}
      <div className="mb-2">
        <WalletMultiButton style={{
          backgroundColor: '#111827',
          color: 'white',
          fontSize: '12px',
          padding: '6px 12px',
          borderRadius: '4px',
          height: 'auto',
          width: '100%'
        }} />
      </div>
      
      {/* Initialize button if needed */}
      {connected && !isInitialized && !isLoading && (
        <button
          onClick={handleInitialize}
          className="w-full text-xs px-2 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Initialize Account
        </button>
      )}

      {isLoading && (
        <div className="text-xs text-gray-500 text-center">Loading...</div>
      )}
    </div>
  );
}
