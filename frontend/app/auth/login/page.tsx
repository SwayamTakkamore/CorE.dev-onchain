'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import bs58 from 'bs58';
import { useWallet } from '@solana/wallet-adapter-react';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { publicKey, signMessage, connect, connected, wallet, wallets, select } = useWallet();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleWalletLogin = async () => {
    setError('');
    setLoading(true);

    try {
      // Select wallet if not already selected
      if (!wallet && wallets.length > 0) {
        select(wallets[0].adapter.name);
      }
      
      // Wait for wallet to be available
      let retries = 0;
      while (!wallet && retries < 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
      }
      
      if (!wallet) {
        setError('Failed to select wallet. Please try again.');
        setLoading(false);
        return;
      }

      // Connect wallet
      if (!connected) {
        await connect();
      }

      // Wait for publicKey to be available
      retries = 0;
      while (!publicKey && retries < 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
      }
      
      if (!publicKey) {
        setError('Failed to get wallet address. Please try again.');
        setLoading(false);
        return;
      }

      const walletAddress = publicKey.toString();

      // Create message to sign
      const message = `Sign this message to authenticate with CorE.dev\n\nWallet: ${walletAddress}\nTimestamp: ${Date.now()}`;
      const encodedMessage = new TextEncoder().encode(message);

      // Request signature using wallet adapter
      if (!signMessage) {
        setError('Wallet does not support message signing');
        setLoading(false);
        return;
      }

      const signedMessage = await signMessage(encodedMessage);
      const signature = bs58.encode(signedMessage);

      // Try to authenticate (will auto-register if wallet not found)
      const response = await fetch('/api/auth/wallet-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          signature,
          message,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Authentication failed');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      console.error('Wallet authentication error:', err);
      if (err?.name === 'WalletNotConnectedError') {
        setError('Wallet not connected');
      } else if (err?.name === 'WalletSignMessageError') {
        setError('Message signing was rejected');
      } else if (err?.message?.includes('User rejected')) {
        setError('Signature request rejected');
      } else {
        setError('Wallet authentication failed. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">
            CorE.dev
          </h1>
          <p className="text-sm text-gray-600">Track your daily habits</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-8">
          <h2 className="text-lg font-medium mb-6 text-gray-900">Sign in</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              {error}
            </div>
          )}

          {!mounted ? (
            <div className="text-center py-4 text-gray-500 text-sm">
              Loading...
            </div>
          ) : wallets.length === 0 ? (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded">
              <p className="text-sm text-gray-900 mb-2">
                Wallet Required
              </p>
              <p className="text-sm text-gray-600 mb-3">
                Install Phantom to continue
              </p>
              <a
                href="https://phantom.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-4 py-2 bg-gray-900 text-white rounded text-sm hover:bg-gray-800"
              >
                Get Phantom
              </a>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-600 mb-6">
                Connect your wallet to access your account
              </p>

              <button
                onClick={handleWalletLogin}
                disabled={loading || wallets.length === 0}
                className="w-full py-3 bg-gray-900 text-white rounded font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Connecting...' : 'Connect Wallet'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
