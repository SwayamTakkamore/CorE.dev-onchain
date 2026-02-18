/**
 * API Route: Set Difficulty Level
 * POST /api/difficulty/set
 * 
 * Allows user to choose their difficulty level:
 * - Easy: No slashing, forgiving (default)
 * - Commitment: SPL token locking, slashing on failure
 * - Hardcore: SPL + SOL staking, strictest mode
 * 
 * NOTE: This route is deprecated. Difficulty is now set via Solana transactions.
 * Kept for backward compatibility but should not be used.
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import dbConnect from '@/lib/db';
import User from '@/models/User';

const VALID_DIFFICULTIES = ['easy', 'commitment', 'hardcore'];

export async function POST(request: NextRequest) {
  try {
    // Get token from cookie
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { difficulty } = await request.json();

    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return NextResponse.json(
        { error: 'Invalid difficulty level' },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await User.findById(payload.userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // For Commitment/Hardcore, require wallet connection
    if ((difficulty === 'commitment' || difficulty === 'hardcore') && !user.walletAddress) {
      return NextResponse.json(
        { 
          error: 'Wallet connection required for Commitment/Hardcore modes',
          requiresWallet: true 
        },
        { status: 400 }
      );
    }

    // Update difficulty level
    user.difficultyLevel = difficulty;
    await user.save();

    // TODO: If wallet connected, trigger on-chain difficulty update
    // This would call the Solana program's set_difficulty instruction

    return NextResponse.json({
      message: 'Difficulty level updated',
      difficulty: user.difficultyLevel,
      description: getDifficultyDescription(difficulty)
    });
  } catch (error) {
    console.error('Difficulty update error:', error);
    return NextResponse.json(
      { error: 'Failed to update difficulty' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    const user = await User.findById(payload.userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      difficulty: user.difficultyLevel || 'easy',
      description: getDifficultyDescription(user.difficultyLevel || 'easy'),
      hasWallet: !!user.walletAddress
    });
  } catch (error) {
    console.error('Difficulty fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch difficulty' },
      { status: 500 }
    );
  }
}

function getDifficultyDescription(difficulty: string): string {
  switch (difficulty) {
    case 'easy':
      return 'No slashing, forgiving streaks. Perfect for building habits.';
    case 'commitment':
      return 'Reputation tokens locked. Slashing on failure. No SOL at risk.';
    case 'hardcore':
      return 'Elite mode. Reputation + SOL staked. Strictest slashing rules.';
    default:
      return '';
  }
}
