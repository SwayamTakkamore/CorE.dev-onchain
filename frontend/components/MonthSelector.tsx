'use client';

import { getMonthName } from '@/utils/dateUtils';

interface MonthSelectorProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  isLoading?: boolean;
}

export default function MonthSelector({
  selectedDate,
  onDateChange,
  isLoading = false,
}: MonthSelectorProps) {
  const currentYear = selectedDate.getFullYear();
  const currentMonth = selectedDate.getMonth();

  const goToPreviousMonth = () => {
    const newDate = new Date(currentYear, currentMonth - 1, 1);
    onDateChange(newDate);
  };

  const goToNextMonth = () => {
    const newDate = new Date(currentYear, currentMonth + 1, 1);
    onDateChange(newDate);
  };

  const goToCurrentMonth = () => {
    const now = new Date();
    onDateChange(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  const isCurrentMonth = () => {
    const now = new Date();
    return (
      currentYear === now.getFullYear() && currentMonth === now.getMonth()
    );
  };

  return (
    <div className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-6 py-4">
      <button
        onClick={goToPreviousMonth}
        disabled={isLoading}
        className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        ← Previous
      </button>

      <div className="flex items-center gap-4">
        <h2 className="text-xl font-semibold text-gray-900">
          {getMonthName(currentMonth)} {currentYear}
          {isLoading && (
            <span className="ml-2 text-sm text-gray-500 animate-pulse">Loading...</span>
          )}
        </h2>
        {!isCurrentMonth() && (
          <button
            onClick={goToCurrentMonth}
            className="px-3 py-1 text-xs font-medium text-primary hover:text-primary-dark border border-primary rounded transition-colors"
          >
            Current Month
          </button>
        )}
      </div>

      <button
        onClick={goToNextMonth}
        disabled={isLoading}
        className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next →
      </button>
    </div>
  );
}
