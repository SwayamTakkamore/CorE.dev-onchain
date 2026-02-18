/**
 * Wallet-Based Authentication - Sign Up
 * POST /api/auth/wallet-signup
 * 
 * Creates new account using wallet signature verification
 */

import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { generateToken } from '@/lib/auth';
import { DEFAULT_HABITS } from '@/utils/constants';
import Habit from '@/models/Habit';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { walletAddress, signature, message } = await request.json();

    if (!walletAddress || !signature || !message) {
      return NextResponse.json(
        { error: 'Wallet address, signature, and message are required' },
        { status: 400 }
      );
    }

    // Verify signature
    try {
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = bs58.decode(signature);
      const publicKeyBytes = bs58.decode(walletAddress);

      const verified = nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKeyBytes
      );

      if (!verified) {
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 401 }
        );
      }
    } catch (error) {
      return NextResponse.json(
        { error: 'Signature verification failed' },
        { status: 401 }
      );
    }

    await connectDB();

    // Check if wallet already registered
    const existingWallet = await User.findOne({ walletAddress });
    if (existingWallet) {
      return NextResponse.json(
        { error: 'Wallet already registered' },
        { status: 400 }
      );
    }

    // Create user with wallet
    const user = await User.create({
      walletAddress,
      web3Enabled: true,
      difficultyLevel: 'easy',
    });

    // Create default habits
    if (DEFAULT_HABITS && DEFAULT_HABITS.length > 0) {
      const defaultHabits = DEFAULT_HABITS.map((habit) => ({
        userId: user._id,
        name: habit.name,
        color: habit.color,
        currentStreak: 0,
        longestStreak: 0,
      }));
      await Habit.insertMany(defaultHabits);
    }

    // Generate token
    const token = generateToken({
      userId: user._id.toString(),
    });

    const response = NextResponse.json({
      message: 'Account created successfully',
      user: {
        id: user._id.toString(),
        walletAddress: user.walletAddress,
        web3Enabled: true,
        difficultyLevel: user.difficultyLevel,
      },
    });

    // Set HTTP-only cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Wallet signup error:', error);
    return NextResponse.json(
      { error: 'Signup failed' },
      { status: 500 }
    );
  }
}
