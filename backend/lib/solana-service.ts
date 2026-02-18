/**
 * Backend Service: Solana Integration
 * 
 * This service handles triggering on-chain actions from the backend.
 * 
 * CRITICAL: This ONLY runs at milestones, NEVER on daily habit actions.
 * 
 * When to trigger:
 * - User completes 7, 30, 90, 365 day streak
 * - User creates first habit
 * - User reaches 10 habits
 * - User logs 100 completions
 * 
 * What happens:
 * - Mint reputation tokens on-chain
 * - Record achievement hash
 * - Optionally mint NFT (future)
 */

import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import bs58 from 'bs58';

// Server-side only configuration
const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const REPUTATION_PROGRAM_ID = process.env.REPUTATION_PROGRAM_ID || 'A1ftEtLwXbwQoDeL4ZuMLeKAUuWWDd75kCijM4kZJyM8';
const BACKEND_WALLET_PRIVATE_KEY = process.env.BACKEND_WALLET_PRIVATE_KEY; // Mint authority

interface MilestoneReward {
  type: string;
  reputationAmount: number;
}

const MILESTONE_REWARDS: Record<string, MilestoneReward> = {
  'streak_7': { type: 'Streak7Days', reputationAmount: 50 },
  'streak_30': { type: 'Streak30Days', reputationAmount: 200 },
  'streak_90': { type: 'Streak90Days', reputationAmount: 750 },
  'streak_365': { type: 'Streak365Days', reputationAmount: 3650 },
  'first_habit': { type: 'FirstHabit', reputationAmount: 10 },
  'ten_habits': { type: 'TenHabits', reputationAmount: 100 },
  'hundred_completions': { type: 'HundredCompletions', reputationAmount: 250 },
};

/**
 * Get Solana connection (server-side)
 */
function getConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, 'confirmed');
}

/**
 * Get backend wallet keypair (mint authority)
 */
function getBackendKeypair(): Keypair | null {
  if (!BACKEND_WALLET_PRIVATE_KEY) {
    console.warn('BACKEND_WALLET_PRIVATE_KEY not configured');
    return null;
  }
  
  try {
    const secretKey = bs58.decode(BACKEND_WALLET_PRIVATE_KEY);
    return Keypair.fromSecretKey(secretKey);
  } catch (error) {
    console.error('Invalid backend wallet private key:', error);
    return null;
  }
}

/**
 * Check if Web3 integration is enabled and configured
 */
export function isWeb3Enabled(): boolean {
  return !!BACKEND_WALLET_PRIVATE_KEY;
}

/**
 * Trigger reputation token minting for milestone achievement
 * 
 * This is called by backend API routes when a milestone is detected.
 * It runs ASYNCHRONOUSLY and NEVER blocks the user experience.
 */
export async function rewardMilestone(
  userWalletAddress: string,
  milestoneType: string
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  // Gracefully handle if Web3 is not configured
  if (!isWeb3Enabled()) {
    console.log('Web3 not enabled, skipping on-chain reward');
    return { success: false, error: 'Web3 not configured' };
  }

  const reward = MILESTONE_REWARDS[milestoneType];
  if (!reward) {
    return { success: false, error: 'Unknown milestone type' };
  }

  try {
    const connection = getConnection();
    const backendKeypair = getBackendKeypair();
    
    if (!backendKeypair) {
      return { success: false, error: 'Backend wallet not configured' };
    }

    const userPubkey = new PublicKey(userWalletAddress);

    // TODO: Build and send the actual transaction
    // This would use the Anchor Program client to call reward_milestone
    // For now, return a placeholder
    
    console.log(`[Milestone] Rewarding ${reward.reputationAmount} tokens to ${userWalletAddress} for ${milestoneType}`);
    
    // In production, this would:
    // 1. Create Program instance from IDL
    // 2. Call program.methods.rewardMilestone(...)
    // 3. Send and confirm transaction
    // 4. Return transaction signature
    
    return {
      success: true,
      txSignature: 'PLACEHOLDER_TX_SIG' // Would be actual tx signature
    };
  } catch (error) {
    console.error('Error rewarding milestone:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Initialize user's reputation account on first wallet connection
 */
export async function initializeUserReputation(
  userWalletAddress: string
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  if (!isWeb3Enabled()) {
    return { success: false, error: 'Web3 not configured' };
  }

  try {
    // TODO: Call initialize_user instruction
    console.log(`[Init] Initializing reputation account for ${userWalletAddress}`);
    
    return {
      success: true,
      txSignature: 'PLACEHOLDER_INIT_TX'
    };
  } catch (error) {
    console.error('Error initializing user:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Mint initial reputation tokens for new users
 */
export async function mintInitialReputation(
  userWalletAddress: string,
  amount: number = 10
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  if (!isWeb3Enabled()) {
    return { success: false, error: 'Web3 not configured' };
  }

  try {
    // TODO: Call mint_initial_reputation instruction
    console.log(`[Mint] Minting ${amount} initial tokens for ${userWalletAddress}`);
    
    return {
      success: true,
      txSignature: 'PLACEHOLDER_MINT_TX'
    };
  } catch (error) {
    console.error('Error minting initial tokens:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Helper to detect milestones from streak data
 * Called after habit completion is saved to MongoDB
 */
export function detectMilestones(
  currentStreak: number,
  previousStreak: number,
  totalCompletions: number,
  totalHabits: number
): string[] {
  const milestones: string[] = [];

  // Streak milestones (only trigger on exact day)
  if (currentStreak === 7 && previousStreak < 7) {
    milestones.push('streak_7');
  }
  if (currentStreak === 30 && previousStreak < 30) {
    milestones.push('streak_30');
  }
  if (currentStreak === 90 && previousStreak < 90) {
    milestones.push('streak_90');
  }
  if (currentStreak === 365 && previousStreak < 365) {
    milestones.push('streak_365');
  }

  // Habit count milestones
  if (totalHabits === 1) {
    milestones.push('first_habit');
  }
  if (totalHabits === 10) {
    milestones.push('ten_habits');
  }

  // Completion milestones
  if (totalCompletions === 100) {
    milestones.push('hundred_completions');
  }

  return milestones;
}

/**
 * Process detected milestones asynchronously
 * This does NOT block the API response to the user
 */
export async function processMilestones(
  userWalletAddress: string | null,
  milestones: string[]
): Promise<void> {
  if (!userWalletAddress || milestones.length === 0) {
    return;
  }

  // Process each milestone asynchronously (fire and forget)
  for (const milestone of milestones) {
    rewardMilestone(userWalletAddress, milestone)
      .then(result => {
        if (result.success) {
          console.log(`✅ Milestone ${milestone} rewarded: ${result.txSignature}`);
        } else {
          console.error(`❌ Milestone ${milestone} failed: ${result.error}`);
        }
      })
      .catch(error => {
        console.error(`Error processing milestone ${milestone}:`, error);
      });
  }
}
