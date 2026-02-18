import { Connection, PublicKey, clusterApiUrl, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { AnchorProvider, Program, Idl } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import IDL from './idl/reputation_token.json';

/**
 * HYBRID WEB3 ARCHITECTURE - SOLANA UTILITIES
 * 
 * This file handles the Web3 reputation layer ONLY.
 * Daily habit tracking stays in MongoDB (Web2).
 * 
 * Solana is used for:
 * - Non-transferable reputation tokens
 * - Commitment locks (Easy/Commitment/Hardcore modes)
 * - Slashing mechanics
 * - Achievement proof hashes (for future NFT minting)
 */

// Devnet connection (switch to mainnet for production)
export const connection = new Connection(
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl('devnet'),
  'confirmed'
);

// Program ID (from deployed program - update after deployment)
export const PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID || IDL.address
);

/**
 * Derive PDA for user's reputation account
 * PDA seed: ["user-reputation", user_pubkey]
 */
export function getUserReputationPDA(userPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('user-reputation'), userPubkey.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Derive PDA for escrow account (Commitment/Hardcore mode)
 * PDA seed: ["escrow", user_pubkey]
 */
export function getEscrowPDA(userPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('escrow'), userPubkey.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Check if Phantom wallet is installed
 */
export function isPhantomInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window as any).phantom?.solana?.isPhantom;
}

/**
 * Create Anchor Provider from wallet
 */
export function createProvider(wallet: any): AnchorProvider {
  return new AnchorProvider(
    connection,
    wallet,
    { commitment: 'confirmed' }
  );
}

/**
 * Get Anchor Program instance
 */
export function getProgram(wallet: any): Program {
  const provider = createProvider(wallet);
  return new Program(IDL as Idl, provider);
}

/**
 * Difficulty level enum (matches Rust program)
 */
export enum DifficultyLevel {
  Easy = 0,
  Commitment = 1,
  Hardcore = 2,
}

/**
 * Milestone type enum (matches Rust program)
 */
export enum MilestoneType {
  Streak7Days = 0,
  Streak30Days = 1,
  Streak90Days = 2,
  Streak365Days = 3,
  FirstHabit = 4,
  TenHabits = 5,
  HundredCompletions = 6,
}

/**
 * User reputation account structure (matches Rust program)
 */
export interface UserReputationAccount {
  owner: PublicKey;
  totalReputation: number;
  lockedReputation: number;
  difficultyLevel: { easy?: {} } | { commitment?: {} } | { hardcore?: {} };
  commitmentActive: boolean;
  solStaked: number;
  totalMilestones: number;
  lastMilestoneTimestamp: number;
  gracePeriodsUsed: number;
  bump: number;
}

/**
 * Initialize user's reputation account
 * Called on first wallet connection
 */
export async function initializeUser(wallet: any): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);

  const tx = await program.methods
    .initializeUser()
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return tx;
}

/**
 * Set difficulty level
 * User chooses Easy/Commitment/Hardcore mode
 */
export async function setDifficulty(
  wallet: any,
  difficulty: DifficultyLevel
): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);

  // Convert enum to object format Anchor expects
  let difficultyObj;
  if (difficulty === DifficultyLevel.Easy) {
    difficultyObj = { easy: {} };
  } else if (difficulty === DifficultyLevel.Commitment) {
    difficultyObj = { commitment: {} };
  } else {
    difficultyObj = { hardcore: {} };
  }

  const tx = await program.methods
    .setDifficulty(difficultyObj)
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      owner: wallet.publicKey,
    })
    .rpc();

  return tx;
}

/**
 * Enter commitment mode (lock reputation + SOL)
 * Used for Commitment and Hardcore modes
 */
export async function enterCommitment(
  wallet: any,
  lockedAmount: number,
  solStakeAmount: number
): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);
  const [escrowPDA] = getEscrowPDA(wallet.publicKey);

  const tx = await program.methods
    .enterCommitment(
      BigInt(lockedAmount),
      BigInt(solStakeAmount * LAMPORTS_PER_SOL)
    )
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      owner: wallet.publicKey,
      escrowAccount: escrowPDA,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return tx;
}

/**
 * Exit commitment successfully (unlock reputation + SOL)
 * Called when user completes commitment period
 */
export async function exitCommitmentSuccess(wallet: any): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);
  const [escrowPDA] = getEscrowPDA(wallet.publicKey);

  const tx = await program.methods
    .exitCommitmentSuccess()
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      owner: wallet.publicKey,
      escrowAccount: escrowPDA,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return tx;
}

/**
 * Fetch user's reputation account data
 */
export async function getUserReputationData(
  wallet: any
): Promise<UserReputationAccount | null> {
  try {
    const program = getProgram(wallet);
    const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);

    // Use any type for account namespace to bypass TypeScript checks
    const account = await (program.account as any).userReputationAccount.fetch(
      userAccountPDA
    );

    return {
      owner: account.owner as PublicKey,
      totalReputation: Number(account.totalReputation),
      lockedReputation: Number(account.lockedReputation),
      difficultyLevel: account.difficultyLevel,
      commitmentActive: account.commitmentActive as boolean,
      solStaked: Number(account.solStaked),
      totalMilestones: Number(account.totalMilestones),
      lastMilestoneTimestamp: Number(account.lastMilestoneTimestamp),
      gracePeriodsUsed: account.gracePeriodsUsed as number,
      bump: account.bump as number,
    };
  } catch (error) {
    console.error('Failed to fetch reputation account:', error);
    return null;
  }
}

/**
 * Check if user has initialized their reputation account
 */
export async function isUserInitialized(wallet: any): Promise<boolean> {
  const data = await getUserReputationData(wallet);
  return data !== null;
}

/**
 * Format difficulty level for display
 */
export function formatDifficulty(
  difficulty: { easy?: {} } | { commitment?: {} } | { hardcore?: {} }
): string {
  if ('easy' in difficulty) return 'Easy';
  if ('commitment' in difficulty) return 'Commitment';
  if ('hardcore' in difficulty) return 'Hardcore';
  return 'Unknown';
}

/**
 * Format reputation amount for display
 */
export function formatReputation(amount: number): string {
  if (amount >= 1000000) {
    return `${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(1)}K`;
  }
  return amount.toString();
}

/**
 * Record a milestone achievement
 * Called when backend signals milestone completion
 */
export async function recordMilestone(
  wallet: any,
  milestoneType: MilestoneType,
  rewardAmount: number
): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);

  // Convert enum to object format Anchor expects
  let milestoneObj;
  switch (milestoneType) {
    case MilestoneType.Streak7Days:
      milestoneObj = { streak7Days: {} };
      break;
    case MilestoneType.Streak30Days:
      milestoneObj = { streak30Days: {} };
      break;
    case MilestoneType.Streak90Days:
      milestoneObj = { streak90Days: {} };
      break;
    case MilestoneType.Streak365Days:
      milestoneObj = { streak365Days: {} };
      break;
    case MilestoneType.FirstHabit:
      milestoneObj = { firstHabit: {} };
      break;
    case MilestoneType.TenHabits:
      milestoneObj = { tenHabits: {} };
      break;
    case MilestoneType.HundredCompletions:
      milestoneObj = { hundredCompletions: {} };
      break;
    default:
      throw new Error('Invalid milestone type');
  }

  const tx = await program.methods
    .recordMilestone(milestoneObj, BigInt(rewardAmount))
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      owner: wallet.publicKey,
    })
    .rpc();

  return tx;
}

/**
 * Apply slashing after warning period
 * Called by backend when user fails commitment
 */
export async function applySlashing(
  wallet: any,
  slashAmount: number,
  reason: string
): Promise<string> {
  const program = getProgram(wallet);
  const [userAccountPDA] = getUserReputationPDA(wallet.publicKey);

  const tx = await program.methods
    .applySlashing(BigInt(slashAmount), reason)
    .accounts({
      userAccount: userAccountPDA,
      user: wallet.publicKey,
      owner: wallet.publicKey,
    })
    .rpc();

  return tx;
}
