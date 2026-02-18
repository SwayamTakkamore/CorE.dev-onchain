'use client';

import { IHabit } from '@/models/Habit';
import { IDailyLog } from '@/models/DailyLog';
import { getMonthInfo, getTodayString } from '@/utils/dateUtils';
import {
  calculateMonthlyStats,
  calculateCurrentStreak,
  calculateBestStreak,
  groupLogsByHabit,
} from '@/utils/statsUtils';

interface AnalyticsProps {
  habits: IHabit[];
  logs: IDailyLog[];
  selectedDate: Date;
}

export default function Analytics({
  habits,
  logs,
  selectedDate,
}: AnalyticsProps) {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const monthInfo = getMonthInfo(year, month);
  const today = getTodayString();

  // Group logs by habit
  const logsByHabit = groupLogsByHabit(logs);

  // Calculate overall stats
  const totalCompletions = logs.filter((log) => log.completed).length;
  const totalPossible = habits.length * monthInfo.daysInMonth;
  const overallPercentage =
    totalPossible > 0 ? Math.round((totalCompletions / totalPossible) * 100) : 0;

  // Get today's completed habits
  const todayLogs = logs.filter((log) => log.date === today && log.completed);
  const todayCount = todayLogs.length;

  if (habits.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Monthly Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-3xl font-bold text-gray-900">
              {overallPercentage}%
            </div>
            <div className="text-sm text-gray-600">Overall Completion</div>
            <div className="text-xs text-gray-500 mt-1">
              {totalCompletions} of {totalPossible} possible
            </div>
          </div>

          <div>
            <div className="text-3xl font-bold text-gray-900">{todayCount}</div>
            <div className="text-sm text-gray-600">
              {todayCount === 1 ? 'habit' : 'habits'} completed today
            </div>
          </div>

          <div>
            <div className="text-3xl font-bold text-gray-900">
              {habits.length}
            </div>
            <div className="text-sm text-gray-600">Active Habits</div>
          </div>
        </div>
      </div>

      {/* Per-Habit Stats */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Habit Details
        </h2>
        <div className="space-y-4">
          {habits.map((habit) => {
            const habitLogs = logsByHabit.get(habit._id.toString()) || [];
            const stats = calculateMonthlyStats(
              habit,
              habitLogs,
              monthInfo.daysInMonth
            );
            const currentStreak = calculateCurrentStreak(habitLogs, today);
            const bestStreak = calculateBestStreak(habitLogs);

            return (
              <div
                key={habit._id.toString()}
                className="p-4 bg-gray-50 rounded-lg"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: habit.color }}
                    />
                    {habit.emoji && (
                      <span className="text-lg">{habit.emoji}</span>
                    )}
                    <span className="font-medium text-gray-900">
                      {habit.name}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gray-900">
                      {stats.completionPercentage}%
                    </div>
                    <div className="text-xs text-gray-500">
                      {stats.completedDays}/{stats.daysInMonth} days
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: `${stats.completionPercentage}%`,
                      backgroundColor: habit.color,
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-gray-600">Goal</div>
                    <div className="font-medium text-gray-900">
                      {habit.monthlyGoal} days
                      {stats.goalMet && (
                        <span className="ml-1 text-green-600">✓</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600">Current Streak</div>
                    <div className="font-medium text-gray-900">
                      {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600">Best Streak</div>
                    <div className="font-medium text-gray-900">
                      {bestStreak} {bestStreak === 1 ? 'day' : 'days'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
