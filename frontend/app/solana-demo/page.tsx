'use client';

import WalletButton from '@/components/WalletButton';
import DifficultySelector from '@/components/DifficultySelector';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSolanaProgram } from '@/hooks/useSolanaProgram';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

/**
 * Solana Program Integration Demo Page
 * 
 * This page demonstrates the full integration:
 * 1. Wallet connection
 * 2. Account initialization
 * 3. Difficulty setting
 * 4. Entering commitment mode
 * 5. Viewing on-chain state
 */
export default function SolanaDemo() {
  const { connected, publicKey } = useWallet();
  const {
    reputationData,
    isInitialized,
    isLoading,
    initializeUserAccount,
    enterCommitmentMode,
    exitCommitmentMode,
    refreshData,
    error,
  } = useSolanaProgram();

  const handleEnterCommitment = async () => {
    try {
      // Lock 100 reputation tokens + 0.01 SOL
      await enterCommitmentMode(100, 0.01);
      alert('Entered commitment mode successfully!');
    } catch (err) {
      console.error('Failed to enter commitment:', err);
      alert('Failed to enter commitment. Check console for details.');
    }
  };

  const handleExitCommitment = async () => {
    try {
      await exitCommitmentMode();
      alert('Exited commitment mode successfully!');
    } catch (err) {
      console.error('Failed to exit commitment:', err);
      alert('Failed to exit commitment. Check console for details.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">Solana Integration Demo</h1>
            <p className="text-gray-400">
              Test the full Solana program integration
            </p>
          </div>
          <WalletButton />
        </div>

        {/* Connection Status */}
        <div className="bg-gray-900 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Connection Status</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Wallet Connected:</span>
              <span className={connected ? 'text-green-400' : 'text-red-400'}>
                {connected ? '✓ Yes' : '✗ No'}
              </span>
            </div>
            {publicKey && (
              <div className="flex justify-between">
                <span className="text-gray-400">Public Key:</span>
                <span className="text-blue-400 font-mono text-sm">
                  {publicKey.toString().slice(0, 8)}...{publicKey.toString().slice(-8)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-400">Account Initialized:</span>
              <span className={isInitialized ? 'text-green-400' : 'text-yellow-400'}>
                {isInitialized ? '✓ Yes' : '⚠ No'}
              </span>
            </div>
          </div>
        </div>

        {/* Reputation Data */}
        {connected && isInitialized && reputationData && (
          <div className="bg-gray-900 rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">On-Chain State</h2>
              <button
                onClick={refreshData}
                disabled={isLoading}
                className="text-sm bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded"
              >
                {isLoading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-800 rounded">
                <div className="text-sm text-gray-400">Total Reputation</div>
                <div className="text-2xl font-bold text-green-400">
                  {reputationData.totalReputation.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-gray-800 rounded">
                <div className="text-sm text-gray-400">Locked Reputation</div>
                <div className="text-2xl font-bold text-red-400">
                  {reputationData.lockedReputation.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-gray-800 rounded">
                <div className="text-sm text-gray-400">SOL Staked</div>
                <div className="text-2xl font-bold text-yellow-400">
                  {(reputationData.solStaked / LAMPORTS_PER_SOL).toFixed(3)}
                </div>
              </div>
              <div className="p-3 bg-gray-800 rounded">
                <div className="text-sm text-gray-400">Total Milestones</div>
                <div className="text-2xl font-bold text-purple-400">
                  {reputationData.totalMilestones}
                </div>
              </div>
              <div className="p-3 bg-gray-800 rounded col-span-2">
                <div className="text-sm text-gray-400">Commitment Status</div>
                <div className={`text-xl font-bold ${
                  reputationData.commitmentActive ? 'text-purple-400' : 'text-gray-500'
                }`}>
                  {reputationData.commitmentActive ? '🔒 Active' : 'Inactive'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Difficulty Selector */}
        {connected && isInitialized && (
          <DifficultySelector />
        )}

        {/* Commitment Actions */}
        {connected && isInitialized && (
          <div className="bg-gray-900 rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4">Commitment Actions</h2>
            <div className="space-y-3">
              <button
                onClick={handleEnterCommitment}
                disabled={isLoading || reputationData?.commitmentActive}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 disabled:cursor-not-allowed px-4 py-3 rounded font-medium"
              >
                {isLoading ? 'Processing...' : 'Enter Commitment (Lock 100 REP + 0.01 SOL)'}
              </button>
              <button
                onClick={handleExitCommitment}
                disabled={isLoading || !reputationData?.commitmentActive}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed px-4 py-3 rounded font-medium"
              >
                {isLoading ? 'Processing...' : 'Exit Commitment (Unlock Tokens)'}
              </button>
              <p className="text-xs text-gray-400 text-center">
                Note: These actions will trigger Phantom wallet popups
              </p>
            </div>
          </div>
        )}

        {/* Initialize Account Button */}
        {connected && !isInitialized && (
          <div className="bg-yellow-900/20 border border-yellow-600 rounded-lg p-6 text-center">
            <p className="text-yellow-400 mb-4">
              Your on-chain reputation account needs to be initialized
            </p>
            <button
              onClick={async () => {
                try {
                  await initializeUserAccount();
                  alert('Account initialized successfully!');
                } catch (err) {
                  console.error('Failed to initialize:', err);
                  alert('Failed to initialize account. Check console.');
                }
              }}
              disabled={isLoading}
              className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-700 px-6 py-3 rounded font-medium"
            >
              {isLoading ? 'Initializing...' : 'Initialize Account'}
            </button>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-900/20 border border-red-600 rounded-lg p-4">
            <p className="text-red-400 text-sm">Error: {error}</p>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-gray-900 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">How to Test</h2>
          <ol className="space-y-2 text-sm text-gray-400">
            <li>1. Click &quot;Select Wallet&quot; and connect your Phantom wallet</li>
            <li>2. Click &quot;Initialize Account&quot; to create your on-chain reputation account</li>
            <li>3. Choose a difficulty level (Easy/Commitment/Hardcore)</li>
            <li>4. Try entering/exiting commitment mode</li>
            <li>5. Open browser DevTools → Network tab to see RPC calls</li>
            <li>6. Check Solana Explorer to verify transactions</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
