import { IDailyLog } from '@/models/DailyLog';
import { IHabit } from '@/models/Habit';

/**
 * Calculate completion percentage for a habit in a given month
 */
export function calculateCompletionPercentage(
  completedDays: number,
  totalDays: number
): number {
  if (totalDays === 0) return 0;
  return Math.round((completedDays / totalDays) * 100);
}

/**
 * Calculate current streak for a habit
 * Streak = consecutive days from today going backwards
 */
export function calculateCurrentStreak(
  logs: IDailyLog[],
  todayString: string
): number {
  const sortedDates = logs
    .filter((log) => log.completed)
    .map((log) => log.date)
    .sort()
    .reverse();

  if (sortedDates.length === 0) return 0;

  let streak = 0;
  let currentDate = new Date(todayString);

  for (const dateString of sortedDates) {
    const logDate = new Date(dateString);
    const currentDateString = currentDate.toISOString().split('T')[0];

    if (dateString === currentDateString) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Calculate best streak for a habit
 */
export function calculateBestStreak(logs: IDailyLog[]): number {
  const sortedDates = logs
    .filter((log) => log.completed)
    .map((log) => log.date)
    .sort();

  if (sortedDates.length === 0) return 0;

  let maxStreak = 1;
  let currentStreak = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currDate = new Date(sortedDates[i]);

    const dayDiff = Math.floor(
      (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (dayDiff === 1) {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }

  return maxStreak;
}

/**
 * Calculate monthly stats for a habit
 */
export function calculateMonthlyStats(
  habit: IHabit,
  logs: IDailyLog[],
  daysInMonth: number
) {
  const completedDays = logs.filter((log) => log.completed).length;
  const completionPercentage = calculateCompletionPercentage(
    completedDays,
    daysInMonth
  );
  const goalMet = completedDays >= habit.monthlyGoal;

  return {
    completedDays,
    daysInMonth,
    completionPercentage,
    goalMet,
    monthlyGoal: habit.monthlyGoal,
  };
}

/**
 * Group logs by date for easier lookup
 */
export function groupLogsByDate(logs: IDailyLog[]): Map<string, IDailyLog> {
  const map = new Map<string, IDailyLog>();
  logs.forEach((log) => {
    map.set(log.date, log);
  });
  return map;
}

/**
 * Group logs by habit ID
 */
export function groupLogsByHabit(
  logs: IDailyLog[]
): Map<string, IDailyLog[]> {
  const map = new Map<string, IDailyLog[]>();
  logs.forEach((log) => {
    const habitId = log.habitId.toString();
    if (!map.has(habitId)) {
      map.set(habitId, []);
    }
    map.get(habitId)!.push(log);
  });
  return map;
}
