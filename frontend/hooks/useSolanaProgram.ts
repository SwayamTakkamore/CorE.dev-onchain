'use client';

import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useEffect, useState } from 'react';
import {
  getUserReputationData,
  initializeUser,
  isUserInitialized,
  setDifficulty,
  enterCommitment,
  exitCommitmentSuccess,
  recordMilestone,
  applySlashing,
  DifficultyLevel,
  MilestoneType,
  UserReputationAccount,
} from '@/lib/solana';

/**
 * Custom hook for Solana program integration
 * 
 * Provides easy access to:
 * - User's reputation data
 * - Program instruction calls
 * - Account initialization status
 */
export function useSolanaProgram() {
  const { publicKey, signTransaction, signAllTransactions } = useWallet();
  const { connection } = useConnection();
  
  const [reputationData, setReputationData] = useState<UserReputationAccount | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create wallet adapter for program calls
  const wallet = publicKey && signTransaction && signAllTransactions 
    ? { publicKey, signTransaction, signAllTransactions }
    : null;

  /**
   * Fetch user's reputation data
   */
  const fetchReputationData = async () => {
    if (!wallet) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const initialized = await isUserInitialized(wallet);
      setIsInitialized(initialized);
      
      if (initialized) {
        const data = await getUserReputationData(wallet);
        setReputationData(data);
      }
    } catch (err) {
      console.error('Error fetching reputation data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Initialize user's reputation account
   */
  const initializeUserAccount = async () => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await initializeUser(wallet);
      console.log('User initialized, tx:', tx);
      
      // Wait a bit for transaction to confirm
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error initializing user:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to initialize';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Set difficulty level
   */
  const updateDifficulty = async (difficulty: DifficultyLevel) => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await setDifficulty(wallet, difficulty);
      console.log('Difficulty updated, tx:', tx);
      
      // Wait for confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error setting difficulty:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to set difficulty';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Enter commitment mode
   */
  const enterCommitmentMode = async (lockedAmount: number, solStakeAmount: number) => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await enterCommitment(wallet, lockedAmount, solStakeAmount);
      console.log('Entered commitment, tx:', tx);
      
      // Wait for confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error entering commitment:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to enter commitment';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Exit commitment successfully
   */
  const exitCommitmentMode = async () => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await exitCommitmentSuccess(wallet);
      console.log('Exited commitment, tx:', tx);
      
      // Wait for confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error exiting commitment:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to exit commitment';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch data when wallet connects
  useEffect(() => {
    if (publicKey && wallet) {
      fetchReputationData();
    } else {
      setReputationData(null);
      setIsInitialized(false);
    }
  }, [publicKey]);

  /**
   * Record milestone achievement
   */
  const recordUserMilestone = async (milestoneType: MilestoneType, rewardAmount: number) => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await recordMilestone(wallet, milestoneType, rewardAmount);
      console.log('Milestone recorded, tx:', tx);
      
      // Wait for confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error recording milestone:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to record milestone';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Apply slashing (reputation penalty)
   */
  const slashReputation = async (slashAmount: number, reason: string) => {
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      const tx = await applySlashing(wallet, slashAmount, reason);
      console.log('Slashing applied, tx:', tx);
      
      // Wait for confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Refresh data
      await fetchReputationData();
      
      return tx;
    } catch (err) {
      console.error('Error applying slashing:', err);
      const errorMsg = err instanceof Error ? err.message : 'Failed to apply slashing';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    // State
    publicKey,
    reputationData,
    isInitialized,
    isLoading,
    error,
    
    // Actions
    initializeUserAccount,
    updateDifficulty,
    enterCommitmentMode,
    exitCommitmentMode,
    recordUserMilestone,
    slashReputation,
    refreshData: fetchReputationData,
  };
}
