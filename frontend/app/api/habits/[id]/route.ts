import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import connectDB from '@/lib/db';
import Habit from '@/models/Habit';

// PUT update a habit
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const { name, color, emoji, monthlyGoal, active } = await request.json();

    await connectDB();

    // Find habit and verify ownership
    const habit = await Habit.findOne({
      _id: id,
      userId: payload.userId,
    });

    if (!habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    // Update fields
    if (name !== undefined) {
      if (name.length > 100) {
        return NextResponse.json(
          { error: 'Name must be 100 characters or less' },
          { status: 400 }
        );
      }
      habit.name = name;
    }

    if (color !== undefined) habit.color = color;
    if (emoji !== undefined) habit.emoji = emoji;

    if (monthlyGoal !== undefined) {
      if (monthlyGoal < 1 || monthlyGoal > 31) {
        return NextResponse.json(
          { error: 'Monthly goal must be between 1 and 31' },
          { status: 400 }
        );
      }
      habit.monthlyGoal = monthlyGoal;
    }

    if (active !== undefined) habit.active = active;

    await habit.save();

    return NextResponse.json({ habit }, { status: 200 });
  } catch (error) {
    console.error('Update habit error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE a habit
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    await connectDB();

    // Soft delete by setting active to false
    const habit = await Habit.findOneAndUpdate(
      { _id: id, userId: payload.userId },
      { active: false },
      { new: true }
    );

    if (!habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'Habit deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Delete habit error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
