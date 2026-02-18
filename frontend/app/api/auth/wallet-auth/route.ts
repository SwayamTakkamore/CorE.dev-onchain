/**
 * Unified Wallet Authentication
 * POST /api/auth/wallet-auth
 * 
 * Auto-registers if wallet doesn't exist, otherwise logs in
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
  console.log('🔵 Wallet auth route called');
  
  try {
    const body = await request.json();
    console.log('📦 Body received:', { walletAddress: body.walletAddress });
    
    const { walletAddress, signature, message } = body;

    if (!walletAddress || !signature || !message) {
      console.log('❌ Missing required fields');
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    console.log('🔐 Verifying signature...');
    
    // Verify signature
    try {
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = bs58.decode(signature);
      const publicKeyBytes = bs58.decode(walletAddress);

      const isValid = nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKeyBytes
      );

      if (!isValid) {
        console.log('❌ Invalid signature');
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 401 }
        );
      }

      console.log('✅ Signature valid');
    } catch (error) {
      console.error('❌ Signature verification failed:', error);
      return NextResponse.json(
        { error: 'Signature verification failed' },
        { status: 401 }
      );
    }

    // Connect to database
    console.log('🔌 Connecting to database...');
    await connectDB();

    // Check if user exists
    console.log('🔍 Looking for user with wallet:', walletAddress);
    let user = await User.findOne({ walletAddress });

    let isNewUser = false;

    if (!user) {
      console.log('👤 User not found, creating new user...');
      // Create new user
      user = await User.create({
        walletAddress,
        name: `User ${walletAddress.slice(0, 6)}`,
        web3Enabled: true,
        difficultyLevel: 'easy'
      });

      console.log('✅ New user created:', user._id);
      isNewUser = true;

      // Create default habits for new user
      console.log('🎯 Creating default habits...');
      const defaultHabits = DEFAULT_HABITS.map(habit => ({
        ...habit,
        userId: user!._id,
      }));

      await Habit.insertMany(defaultHabits);
      console.log('✅ Default habits created');
    } else {
      console.log('✅ Existing user found:', user._id);
    }

    // Generate JWT token
    console.log('🎫 Generating JWT token...');
    const token = generateToken({ userId: user._id.toString() });

    // Return response with cookie
    const response = NextResponse.json({
      message: isNewUser ? 'Account created successfully' : 'Login successful',
      isNewUser,
      user: {
        id: user._id,
        walletAddress: user.walletAddress,
        name: user.name,
        avatar: user.avatar,
        difficultyLevel: user.difficultyLevel
      }
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    console.log('🎉 Authentication successful');
    return response;
  } catch (error) {
    console.error('💥 Wallet authentication error:', error);
    return NextResponse.json(
      { error: 'Authentication failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
