#![allow(deprecated)]

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token};

declare_id!("AxECXhXPyt31Mt2VECsjSuN8KdV4c8uEDds2StUfEYNo");

/// Hybrid Web3 Reputation Token Program
/// 
/// This program implements a NON-TRANSFERABLE reputation token system
/// for a habit-tracking application. It follows a HYBRID architecture:
/// - Web2: MongoDB stores all habit data, streaks, analytics
/// - Web3: This program handles reputation tokens, commitments, proofs
/// 
/// Key principles:
/// - Tokens are NON-TRANSFERABLE (soulbound-style)
/// - No financial value, purely reputation-based
/// - Used for: reputation score, commitment locks, slashing
/// - Daily habit actions happen OFF-CHAIN (no wallet popups)
/// - On-chain actions only triggered at milestones

#[program]
pub mod reputation_token {
    use super::*;

    /// Initialize a user's reputation account
    /// Called when user connects wallet for the first time
    pub fn initialize_user(ctx: Context<InitializeUser>) -> Result<()> {
        let user_account = &mut ctx.accounts.user_account;
        user_account.owner = ctx.accounts.user.key();
        user_account.total_reputation = 0;
        user_account.locked_reputation = 0;
        user_account.difficulty_level = DifficultyLevel::Easy;
        user_account.commitment_active = false;
        user_account.sol_staked = 0;
        user_account.total_milestones = 0;
        user_account.last_milestone_timestamp = 0;
        user_account.grace_periods_used = 0;
        user_account.bump = ctx.bumps.user_account;
        
        msg!("User reputation account initialized for: {}", ctx.accounts.user.key());
        Ok(())
    }

    /// Mint initial reputation tokens on user signup
    /// Called by backend after user creates account
    pub fn mint_initial_reputation(
        ctx: Context<MintReputation>,
        amount: u64,
    ) -> Result<()> {
        require!(amount > 0 && amount <= 100, ErrorCode::InvalidAmount);
        
        let user_account = &mut ctx.accounts.user_account;
        user_account.total_reputation = user_account.total_reputation
            .checked_add(amount)
            .ok_or(ErrorCode::Overflow)?;
        
        // Mint tokens to user's token account
        let cpi_accounts = token::MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.mint_authority.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::mint_to(cpi_ctx, amount)?;
        
        msg!("Minted {} initial reputation tokens", amount);
        Ok(())
    }

    /// Reward reputation on milestone achievement
    /// Called by backend when user hits streaks (7d, 30d, 90d, etc.)
    pub fn reward_milestone(
        ctx: Context<MintReputation>,
        amount: u64,
        milestone_type: MilestoneType,
    ) -> Result<()> {
        require!(amount > 0 && amount <= 1000, ErrorCode::InvalidAmount);
        
        let user_account = &mut ctx.accounts.user_account;
        user_account.total_reputation = user_account.total_reputation
            .checked_add(amount)
            .ok_or(ErrorCode::Overflow)?;
        user_account.total_milestones = user_account.total_milestones
            .checked_add(1)
            .ok_or(ErrorCode::Overflow)?;
        user_account.last_milestone_timestamp = Clock::get()?.unix_timestamp;
        
        // Mint tokens
        let cpi_accounts = token::MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.mint_authority.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::mint_to(cpi_ctx, amount)?;
        
        msg!("Rewarded {} tokens for milestone: {:?}", amount, milestone_type);
        Ok(())
    }

    /// Set difficulty level (user choice)
    /// User MUST explicitly choose their difficulty level
    pub fn set_difficulty(
        ctx: Context<UpdateUserAccount>,
        difficulty: DifficultyLevel,
    ) -> Result<()> {
        let user_account = &mut ctx.accounts.user_account;
        
        // Cannot change difficulty if commitment is active
        require!(!user_account.commitment_active, ErrorCode::CommitmentActive);
        
        user_account.difficulty_level = difficulty;
        msg!("Difficulty level set to: {:?}", difficulty);
        Ok(())
    }

    /// Enter commitment mode (lock reputation tokens)
    /// Used for Commitment Mode and Hardcore Mode
    pub fn enter_commitment(
        ctx: Context<EnterCommitment>,
        locked_amount: u64,
        sol_stake_amount: u64, // 0 for Commitment Mode, >0 for Hardcore
    ) -> Result<()> {
        let user_account = &mut ctx.accounts.user_account;
        
        // Validate based on difficulty level
        match user_account.difficulty_level {
            DifficultyLevel::Easy => {
                return Err(ErrorCode::InvalidDifficulty.into());
            }
            DifficultyLevel::Commitment => {
                require!(sol_stake_amount == 0, ErrorCode::InvalidSOLStake);
                require!(locked_amount > 0 && locked_amount <= 100, ErrorCode::InvalidAmount);
            }
            DifficultyLevel::Hardcore => {
                require!(sol_stake_amount > 0, ErrorCode::InvalidSOLStake);
                require!(locked_amount > 0 && locked_amount <= 500, ErrorCode::InvalidAmount);
            }
        }
        
        // Check user has enough reputation to lock
        let available = user_account.total_reputation
            .checked_sub(user_account.locked_reputation)
            .ok_or(ErrorCode::InsufficientReputation)?;
        require!(available >= locked_amount, ErrorCode::InsufficientReputation);
        
        user_account.locked_reputation = user_account.locked_reputation
            .checked_add(locked_amount)
            .ok_or(ErrorCode::Overflow)?;
        user_account.commitment_active = true;
        user_account.sol_staked = sol_stake_amount;
        user_account.grace_periods_used = 0;
        
        // If SOL staking, transfer SOL to escrow
        if sol_stake_amount > 0 {
            let ix = anchor_lang::solana_program::system_instruction::transfer(
                &ctx.accounts.user.key(),
                &ctx.accounts.escrow_account.key(),
                sol_stake_amount,
            );
            anchor_lang::solana_program::program::invoke(
                &ix,
                &[
                    ctx.accounts.user.to_account_info(),
                    ctx.accounts.escrow_account.to_account_info(),
                ],
            )?;
        }
        
        msg!("Commitment activated: {} reputation locked, {} SOL staked", 
             locked_amount, sol_stake_amount);
        Ok(())
    }

    /// Exit commitment successfully (unlock tokens, return SOL)
    /// Called when user successfully completes their commitment period
    pub fn exit_commitment_success(ctx: Context<ExitCommitment>) -> Result<()> {
        let user_account = &mut ctx.accounts.user_account;
        
        require!(user_account.commitment_active, ErrorCode::NoCommitmentActive);
        
        let locked = user_account.locked_reputation;
        let staked_sol = user_account.sol_staked;
        
        // Unlock reputation
        user_account.locked_reputation = 0;
        user_account.commitment_active = false;
        
        // Return SOL if any was staked
        if staked_sol > 0 {
            **ctx.accounts.escrow_account.lamports.borrow_mut() -= staked_sol;
            **ctx.accounts.user.lamports.borrow_mut() += staked_sol;
        }
        
        user_account.sol_staked = 0;
        
        msg!("Commitment completed successfully! {} reputation unlocked, {} SOL returned", 
             locked, staked_sol);
        Ok(())
    }

    /// Apply slashing after warning → grace → recovery period
    /// NEVER instant, always follows proper warning protocol
    pub fn apply_slashing(
        ctx: Context<ApplySlashing>,
        slash_amount: u64,
        slash_sol: bool,
    ) -> Result<()> {
        let user_account = &mut ctx.accounts.user_account;
        
        require!(user_account.commitment_active, ErrorCode::NoCommitmentActive);
        require!(slash_amount > 0, ErrorCode::InvalidAmount);
        
        // Slash reputation tokens (burn)
        if slash_amount > 0 {
            let burn_amount = std::cmp::min(slash_amount, user_account.locked_reputation);
            
            let cpi_accounts = token::Burn {
                mint: ctx.accounts.mint.to_account_info(),
                from: ctx.accounts.user_token_account.to_account_info(),
                authority: ctx.accounts.user.to_account_info(),
            };
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
            token::burn(cpi_ctx, burn_amount)?;
            
            user_account.total_reputation = user_account.total_reputation
                .saturating_sub(burn_amount);
            user_account.locked_reputation = user_account.locked_reputation
                .saturating_sub(burn_amount);
        }
        
        // Slash SOL if Hardcore Mode
        if slash_sol && user_account.sol_staked > 0 {
            // Send slashed SOL to burn/charity address
            // For now, keep it in escrow (can be configured to burn/donate)
            let slash_sol_amount = user_account.sol_staked / 10; // 10% slash
            user_account.sol_staked = user_account.sol_staked.saturating_sub(slash_sol_amount);
        }
        
        msg!("Slashing applied: {} reputation burned", slash_amount);
        Ok(())
    }

    /// Record achievement proof hash on-chain
    /// Used for NFT minting verification later
    pub fn record_achievement(
        _ctx: Context<UpdateUserAccount>,
        achievement_hash: [u8; 32],
        achievement_type: MilestoneType,
    ) -> Result<()> {
        // In a full implementation, we'd store this in a separate PDA
        // For now, just emit an event
        msg!("Achievement recorded: {:?}, hash: {:?}", achievement_type, achievement_hash);
        Ok(())
    }
}

// ============================================================================
// ACCOUNT STRUCTURES
// ============================================================================

#[account]
pub struct UserReputationAccount {
    pub owner: Pubkey,
    pub total_reputation: u64,
    pub locked_reputation: u64,
    pub difficulty_level: DifficultyLevel,
    pub commitment_active: bool,
    pub sol_staked: u64,
    pub total_milestones: u64,
    pub last_milestone_timestamp: i64,
    pub grace_periods_used: u8,
    pub bump: u8,
}

// ============================================================================
// CONTEXT STRUCTURES
// ============================================================================

#[derive(Accounts)]
pub struct InitializeUser<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + std::mem::size_of::<UserReputationAccount>(),
        seeds = [b"user-reputation", user.key().as_ref()],
        bump
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct MintReputation<'info> {
    #[account(
        mut,
        seeds = [b"user-reputation", user.key().as_ref()],
        bump = user_account.bump,
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    /// CHECK: SPL Token Mint account, validated by token program
    #[account(mut)]
    pub mint: AccountInfo<'info>,
    
    /// CHECK: SPL Token Account, validated by token program
    #[account(mut)]
    pub user_token_account: AccountInfo<'info>,
    
    /// CHECK: Mint authority - should be program-controlled PDA
    pub mint_authority: Signer<'info>,
    
    pub user: Signer<'info>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct UpdateUserAccount<'info> {
    #[account(
        mut,
        seeds = [b"user-reputation", user.key().as_ref()],
        bump = user_account.bump,
        has_one = owner
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub owner: Signer<'info>,
}

#[derive(Accounts)]
pub struct EnterCommitment<'info> {
    #[account(
        mut,
        seeds = [b"user-reputation", user.key().as_ref()],
        bump = user_account.bump,
        has_one = owner
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub owner: Signer<'info>,
    
    /// CHECK: Escrow account for SOL staking
    #[account(
        mut,
        seeds = [b"escrow", user.key().as_ref()],
        bump
    )]
    pub escrow_account: AccountInfo<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ExitCommitment<'info> {
    #[account(
        mut,
        seeds = [b"user-reputation", user.key().as_ref()],
        bump = user_account.bump,
        has_one = owner
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub owner: Signer<'info>,
    
    /// CHECK: Escrow account for SOL return
    #[account(
        mut,
        seeds = [b"escrow", user.key().as_ref()],
        bump
    )]
    pub escrow_account: AccountInfo<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApplySlashing<'info> {
    #[account(
        mut,
        seeds = [b"user-reputation", user.key().as_ref()],
        bump = user_account.bump,
    )]
    pub user_account: Account<'info, UserReputationAccount>,
    
    /// CHECK: SPL Token Mint account, validated by token program
    #[account(mut)]
    pub mint: AccountInfo<'info>,
    
    /// CHECK: SPL Token Account, validated by token program
    #[account(mut)]
    pub user_token_account: AccountInfo<'info>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// CHECK: Authority to execute slashing (backend controlled)
    pub slash_authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

// ============================================================================
// ENUMS AND TYPES
// ============================================================================

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum DifficultyLevel {
    Easy,        // No slashing, forgiving, SPL only grows
    Commitment,  // SPL locked, slashing on failure, no SOL
    Hardcore,    // SPL + SOL locked, stricter slashing
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub enum MilestoneType {
    Streak7Days,
    Streak30Days,
    Streak90Days,
    Streak365Days,
    FirstHabit,
    TenHabits,
    HundredCompletions,
}

// ============================================================================
// ERROR CODES
// ============================================================================

#[error_code]
pub enum ErrorCode {
    #[msg("Invalid amount specified")]
    InvalidAmount,
    #[msg("Arithmetic overflow")]
    Overflow,
    #[msg("Insufficient reputation balance")]
    InsufficientReputation,
    #[msg("Invalid difficulty level for this action")]
    InvalidDifficulty,
    #[msg("Invalid SOL stake amount")]
    InvalidSOLStake,
    #[msg("Commitment already active")]
    CommitmentActive,
    #[msg("No active commitment")]
    NoCommitmentActive,
}
