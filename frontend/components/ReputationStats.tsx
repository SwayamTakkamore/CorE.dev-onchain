'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { useSolanaProgram } from '@/hooks/useSolanaProgram';
import { formatReputation } from '@/lib/solana';

export default function ReputationStats() {
  const { connected } = useWallet();
  const { reputationData, isInitialized, isLoading } = useSolanaProgram();

  if (!connected) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded p-3">
        <div className="text-xs text-gray-500 mb-1">Account</div>
        <div className="text-sm text-gray-600">Connect wallet to view</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded p-3">
        <div className="text-xs text-gray-500 mb-1">Account</div>
        <div className="text-sm text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!isInitialized || !reputationData) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded p-3">
        <div className="text-xs text-gray-500 mb-1">Account</div>
        <div className="text-sm text-gray-600">Not initialized</div>
      </div>
    );
  }

  const availableRep = reputationData.totalReputation - reputationData.lockedReputation;

  return (
    <div className="bg-gray-50 border border-gray-200 rounded p-3 space-y-3">
      <div>
        <div className="text-xs text-gray-500 mb-0.5">Reputation</div>
        <div className="text-sm font-medium text-gray-900">
          {formatReputation(reputationData.totalReputation)}
        </div>
        {reputationData.lockedReputation > 0 && (
          <div className="text-xs text-gray-500">
            {formatReputation(availableRep)} available, {formatReputation(reputationData.lockedReputation)} locked
          </div>
        )}
      </div>

      <div>
        <div className="text-xs text-gray-500 mb-0.5">Milestones</div>
        <div className="text-sm font-medium text-gray-900">{reputationData.totalMilestones}</div>
      </div>

      {reputationData.commitmentActive && (
        <div className="pt-2 border-t border-gray-200">
          <div className="text-xs text-gray-500 mb-0.5">Commitment Active</div>
          <div className="text-sm font-medium text-gray-900">
            {reputationData.solStaked > 0 && `${(reputationData.solStaked / 1e9).toFixed(2)} SOL staked`}
          </div>
        </div>
      )}
    </div>
  );
}
