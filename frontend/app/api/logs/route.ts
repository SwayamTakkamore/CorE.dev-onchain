import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import connectDB from '@/lib/db';
import DailyLog from '@/models/DailyLog';
import Habit from '@/models/Habit';
import { canEditDate } from '@/utils/dateUtils';

// GET logs for a specific month
export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year');
    const month = searchParams.get('month'); // 0-11

    if (!year || !month) {
      return NextResponse.json(
        { error: 'Year and month are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Get all logs for the user in the specified month
    // Date format: YYYY-MM-DD
    const startDate = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-31`;

    const logs = await DailyLog.find({
      userId: payload.userId,
      date: { $gte: startDate, $lte: endDate },
    });

    return NextResponse.json({ logs }, { status: 200 });
  } catch (error) {
    console.error('Get logs error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST toggle a log (create or delete)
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

    const { habitId, date } = await request.json();

    if (!habitId || !date) {
      return NextResponse.json(
        { error: 'Habit ID and date are required' },
        { status: 400 }
      );
    }

    // Validate date format YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // Only allow editing today or yesterday
    if (!canEditDate(date)) {
      return NextResponse.json(
        { error: 'Can only edit today or yesterday' },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify habit ownership
    const habit = await Habit.findOne({
      _id: habitId,
      userId: payload.userId,
      active: true,
    });

    if (!habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    // Check if log already exists
    const existingLog = await DailyLog.findOne({
      userId: payload.userId,
      habitId,
      date,
    });

    if (existingLog) {
      // Toggle: delete the log
      await DailyLog.deleteOne({ _id: existingLog._id });
      return NextResponse.json(
        { message: 'Log removed', completed: false },
        { status: 200 }
      );
    } else {
      // Create new log
      const log = await DailyLog.create({
        userId: payload.userId,
        habitId,
        date,
        completed: true,
      });
      return NextResponse.json(
        { message: 'Log created', log, completed: true },
        { status: 201 }
      );
    }
  } catch (error) {
    console.error('Toggle log error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
