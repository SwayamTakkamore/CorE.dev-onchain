'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSolanaProgram } from '@/hooks/useSolanaProgram';
import { DifficultyLevel } from '@/lib/solana';

const DIFFICULTY_LEVELS = [
  { level: DifficultyLevel.Easy, name: 'Easy', requiresWallet: false },
  { level: DifficultyLevel.Commitment, name: 'Commitment', requiresWallet: true },
  { level: DifficultyLevel.Hardcore, name: 'Hardcore', requiresWallet: true },
];

export default function DifficultySelector() {
  const { connected } = useWallet();
  const { reputationData, updateDifficulty, isLoading } = useSolanaProgram();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>(DifficultyLevel.Easy);

  const currentDifficulty = reputationData?.difficultyLevel;
  const currentName = currentDifficulty 
    ? ('easy' in currentDifficulty ? 'Easy' : 'commitment' in currentDifficulty ? 'Commitment' : 'Hardcore')
    : 'Easy';

  const handleSetDifficulty = async () => {
    if (!connected) {
      alert('Connect wallet first');
      return;
    }

    try {
      await updateDifficulty(selectedDifficulty);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to set difficulty:', err);
      alert('Failed to update difficulty');
    }
  };

  if (!isEditing) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-500 mb-0.5">Difficulty</div>
            <div className="text-sm font-medium text-gray-900">{currentName}</div>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs text-gray-600 hover:text-gray-900 underline"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 border border-gray-200 rounded p-3">
      <div className="text-xs text-gray-500 mb-2">Select Difficulty</div>
      <select
        value={selectedDifficulty}
        onChange={(e) => setSelectedDifficulty(Number(e.target.value) as DifficultyLevel)}
        className="w-full text-sm border border-gray-300 rounded px-2 py-1 mb-2"
        disabled={isLoading}
        aria-label="Difficulty level"
      >
        {DIFFICULTY_LEVELS.map((diff) => (
          <option 
            key={diff.level} 
            value={diff.level}
            disabled={diff.requiresWallet && !connected}
          >
            {diff.name}{diff.requiresWallet && !connected ? ' (Wallet required)' : ''}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <button
          onClick={handleSetDifficulty}
          disabled={isLoading || (!connected && DIFFICULTY_LEVELS.find(d => d.level === selectedDifficulty)?.requiresWallet)}
          className="flex-1 text-xs px-2 py-1.5 bg-gray-900 text-white rounded hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Saving...' : 'Save'}
        </button>
        <button
          onClick={() => setIsEditing(false)}
          className="flex-1 text-xs px-2 py-1.5 border border-gray-300 rounded hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
