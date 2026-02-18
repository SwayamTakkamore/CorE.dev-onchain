/**
 * API Route: Connect Solana Wallet
 * POST /api/wallet/connect
 * 
 * Links a Solana wallet address to the user's account.
 * This is OPTIONAL and non-blocking.
 * 
 * NOTE: This route is deprecated. Wallet connection is now handled client-side.
 * Kept for backward compatibility.
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import dbConnect from '@/lib/db';
import User from '@/models/User';

export async function POST(request: NextRequest) {
  try {
    // Verify JWT auth (Web2 layer still required)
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

    const { walletAddress } = await request.json();

    if (!walletAddress || typeof walletAddress !== 'string') {
      return NextResponse.json(
        { error: 'Invalid wallet address' },
        { status: 400 }
      );
    }

    // Validate Solana address format (basic check)
    if (walletAddress.length < 32 || walletAddress.length > 44) {
      return NextResponse.json(
        { error: 'Invalid Solana address format' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Check if wallet is already linked to another account
    const existingWallet = await User.findOne({ 
      walletAddress,
      _id: { $ne: payload.userId } 
    });

    if (existingWallet) {
      return NextResponse.json(
        { error: 'Wallet already linked to another account' },
        { status: 409 }
      );
    }

    // Update user with wallet address
    const user = await User.findByIdAndUpdate(
      payload.userId,
      { 
        walletAddress,
        web3Enabled: true 
      },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Wallet connected successfully',
      user: {
        id: user._id,
        walletAddress: user.walletAddress,
        web3Enabled: user.web3Enabled,
        difficultyLevel: user.difficultyLevel
      }
    });
  } catch (error) {
    console.error('Wallet connection error:', error);
    return NextResponse.json(
      { error: 'Failed to connect wallet' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

    // Disconnect wallet (keep web3Enabled for history)
    const user = await User.findByIdAndUpdate(
      payload.userId,
      { walletAddress: null },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Wallet disconnected',
      user: {
        id: user._id,
        walletAddress: null,
        web3Enabled: user.web3Enabled,
        difficultyLevel: user.difficultyLevel
      }
    });
  } catch (error) {
    console.error('Wallet disconnection error:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect wallet' },
      { status: 500 }
    );
  }
}
