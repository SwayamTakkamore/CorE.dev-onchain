import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import connectDB from '@/lib/db';
import Habit from '@/models/Habit';
import DailyLog from '@/models/DailyLog';

// GET user statistics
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

    // Get total habits (including inactive)
    const totalHabits = await Habit.countDocuments({ userId: payload.userId });
    const activeHabits = await Habit.countDocuments({
      userId: payload.userId,
      active: true,
    });

    // Get total completions
    const totalCompletions = await DailyLog.countDocuments({
      userId: payload.userId,
      completed: true,
    });

    // Get this month's completions
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfMonthStr = startOfMonth.toISOString().split('T')[0];
    const endOfMonthStr = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0];

    const monthlyCompletions = await DailyLog.countDocuments({
      userId: payload.userId,
      completed: true,
      date: { $gte: startOfMonthStr, $lte: endOfMonthStr },
    });

    // Calculate current streak (all habits combined)
    const today = now.toISOString().split('T')[0];
    const allLogs = await DailyLog.find({
      userId: payload.userId,
      completed: true,
    }).sort({ date: -1 });

    let currentStreak = 0;
    let checkDate = new Date(today);

    // Build a set of dates with at least one completion
    const completionDates = new Set(allLogs.map((log) => log.date));

    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (completionDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return NextResponse.json(
      {
        stats: {
          totalHabits,
          activeHabits,
          totalCompletions,
          monthlyCompletions,
          currentStreak,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
