import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import connectDB from '@/lib/db';
import Habit from '@/models/Habit';

// GET all habits for the user
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token.value);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const habits = await Habit.find({
      userId: payload.userId,
      active: true,
    }).sort({ createdAt: 1 });

    return NextResponse.json({ habits }, { status: 200 });
  } catch (error) {
    console.error('Get habits error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a new habit
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token.value);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, color, emoji, monthlyGoal } = await request.json();

    // Validation
    if (!name || !color) {
      return NextResponse.json(
        { error: 'Name and color are required' },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { error: 'Name must be 100 characters or less' },
        { status: 400 }
      );
    }

    const goal = monthlyGoal || 20;
    if (goal < 1 || goal > 31) {
      return NextResponse.json(
        { error: 'Monthly goal must be between 1 and 31' },
        { status: 400 }
      );
    }

    await connectDB();

    const habit = await Habit.create({
      userId: payload.userId,
      name,
      color,
      emoji: emoji || undefined,
      monthlyGoal: goal,
      active: true,
    });

    return NextResponse.json({ habit }, { status: 201 });
  } catch (error) {
    console.error('Create habit error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
