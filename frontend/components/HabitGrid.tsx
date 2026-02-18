'use client';

import { IHabit } from '@/models/Habit';
import { IDailyLog } from '@/models/DailyLog';
import {
  getMonthInfo,
  formatDate,
  canEditDate,
  isToday,
  isFuture,
} from '@/utils/dateUtils';
import { groupLogsByDate } from '@/utils/statsUtils';

interface HabitGridProps {
  habits: IHabit[];
  logs: IDailyLog[];
  selectedDate: Date;
  onToggleLog: (habitId: string, date: string) => void;
}

export default function HabitGrid({
  habits,
  logs,
  selectedDate,
  onToggleLog,
}: HabitGridProps) {
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const monthInfo = getMonthInfo(year, month);

  // Group logs by date for easier lookup
  const logsByDate = new Map<string, Map<string, boolean>>();
  logs.forEach((log) => {
    if (!logsByDate.has(log.date)) {
      logsByDate.set(log.date, new Map());
    }
    logsByDate.get(log.date)!.set(log.habitId.toString(), log.completed);
  });

  // Generate calendar days
  const days = Array.from({ length: monthInfo.daysInMonth }, (_, i) => i + 1);

  if (habits.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
        <p className="text-gray-600">
          No habits yet. Click &quot;Manage Habits&quot; to create one.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider sticky left-0 bg-gray-50 min-w-[200px]">
                Habit
              </th>
              {days.map((day) => {
                const date = new Date(year, month, day);
                const dateString = formatDate(date);
                const isCurrentDay = isToday(dateString);
                const dayOfWeek = date.getDay();
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                return (
                  <th
                    key={day}
                    className={`px-2 py-3 text-center text-xs font-medium uppercase tracking-wider min-w-[40px] ${
                      isCurrentDay
                        ? 'bg-primary text-white'
                        : isWeekend
                        ? 'bg-gray-100 text-gray-600'
                        : 'text-gray-600'
                    }`}
                  >
                    {day}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {habits.map((habit) => (
              <tr key={habit._id.toString()} className="hover:bg-gray-50">
                <td className="px-4 py-3 sticky left-0 bg-white">
                  <div className="flex items-center gap-2">
                    {habit.emoji && (
                      <span className="text-lg">{habit.emoji}</span>
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {habit.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        Goal: {habit.monthlyGoal}/{monthInfo.daysInMonth}
                      </div>
                    </div>
                  </div>
                </td>
                {days.map((day) => {
                  const date = new Date(year, month, day);
                  const dateString = formatDate(date);
                  const isCompleted =
                    logsByDate.get(dateString)?.get(habit._id.toString()) ||
                    false;
                  const canEdit = canEditDate(dateString);
                  const isFutureDate = isFuture(dateString);

                  return (
                    <td key={day} className="px-2 py-3 text-center">
                      <button
                        onClick={() =>
                          canEdit && onToggleLog(habit._id.toString(), dateString)
                        }
                        disabled={!canEdit}
                        className={`w-8 h-8 rounded-md transition-all duration-200 ${
                          isCompleted
                            ? 'scale-100'
                            : 'scale-90 opacity-40 hover:opacity-60'
                        } ${
                          canEdit
                            ? 'cursor-pointer hover:scale-110 active:scale-95'
                            : 'cursor-not-allowed'
                        } ${isFutureDate ? 'opacity-20' : ''}`}
                        style={{
                          backgroundColor: isCompleted ? habit.color : '#e5e7eb',
                        }}
                        title={
                          isFutureDate
                            ? 'Future date'
                            : canEdit
                            ? 'Click to toggle'
                            : 'Cannot edit past dates'
                        }
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
        You can mark habits for today and yesterday only.
      </div>
    </div>
  );
}
