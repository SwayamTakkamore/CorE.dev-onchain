'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import HabitGrid from './HabitGrid';
import MonthSelector from './MonthSelector';
import Analytics from './Analytics';
import HabitManager from './HabitManager';
import DifficultySelector from './DifficultySelector';
import { IHabit } from '@/models/Habit';
import { IDailyLog } from '@/models/DailyLog';

interface DashboardClientProps {
  user: {
    userId: string;
  };
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();
  const { publicKey, connected } = useWallet();
  const [habits, setHabits] = useState<IHabit[]>([]);
  const [logs, setLogs] = useState<IDailyLog[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showManager, setShowManager] = useState(false);
  const [isChangingMonth, setIsChangingMonth] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const loadData = async () => {
    try {
      // Only show full loading on initial load, not on month changes
      const isInitialLoad = habits.length === 0;
      if (isInitialLoad) {
        setLoading(true);
      } else {
        setIsChangingMonth(true);
      }

      // Load habits
      const habitsResponse = await fetch('/api/habits');
      if (!habitsResponse.ok) {
        if (habitsResponse.status === 401) {
          router.push('/auth/login');
          return;
        }
        throw new Error('Failed to load habits');
      }
      const habitsData = await habitsResponse.json();
      setHabits(habitsData.habits);

      // Load logs for selected month
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const logsResponse = await fetch(
        `/api/logs?year=${year}&month=${month}`
      );
      if (!logsResponse.ok) {
        throw new Error('Failed to load logs');
      }
      const logsData = await logsResponse.json();
      setLogs(logsData.logs);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setIsChangingMonth(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleToggleLog = async (habitId: string, date: string) => {
    // Optimistic update: immediately update UI
    const existingLogIndex = logs.findIndex(
      (log) => log.habitId.toString() === habitId && log.date === date
    );

    const isCurrentlyCompleted = existingLogIndex !== -1;

    // Create optimistic state
    let newLogs: IDailyLog[];
    if (isCurrentlyCompleted) {
      // Remove the log
      newLogs = logs.filter((_, index) => index !== existingLogIndex);
    } else {
      // Add new log
      const newLog = {
        _id: `temp-${Date.now()}` as any,
        userId: logs[0]?.userId || ('' as any),
        habitId: habitId as any,
        date,
        completed: true,
        createdAt: new Date(),
      } as IDailyLog;
      newLogs = [...logs, newLog];
    }

    // Update state immediately
    setLogs(newLogs);

    // Make API call in background
    try {
      const response = await fetch('/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ habitId, date }),
      });

      if (!response.ok) {
        const data = await response.json();
        // Revert on error
        setLogs(logs);
        alert(data.error || 'Failed to update log');
        return;
      }

      // Refresh to get actual log with real ID
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const logsResponse = await fetch(
        `/api/logs?year=${year}&month=${month}`
      );
      if (logsResponse.ok) {
        const logsData = await logsResponse.json();
        setLogs(logsData.logs);
      }
    } catch (error) {
      console.error('Toggle log error:', error);
      // Revert on error
      setLogs(logs);
      alert('An error occurred');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-gray-500 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Minimal Header with Wallet Badge */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-medium text-gray-900">CorE.dev</h1>
            <div className="flex items-center gap-4">
              {/* Wallet Identity Badge */}
              {connected && publicKey && (
                <div className="text-xs text-gray-600">
                  {publicKey.toString().slice(0, 4)}...{publicKey.toString().slice(-4)}
                </div>
              )}
              
              <button
                onClick={() => setShowManager(!showManager)}
                className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                {showManager ? 'Close' : 'Manage'}
              </button>
              <button
                onClick={() => router.push('/profile')}
                className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                Profile
              </button>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8 py-6">
        {/* Habit Manager */}
        {showManager && (
          <div className="mb-6 pb-6 border-b border-gray-200">
            <HabitManager habits={habits} onUpdate={loadData} />
          </div>
        )}

        {/* Main Content - Full Width */}
        <div className="w-full">
          {/* Month Selector */}
          <div className="mb-4">
            <MonthSelector
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              isLoading={isChangingMonth}
            />
          </div>

          {/* Difficulty Selector - Inline */}
          <div className="mb-4">
            <DifficultySelector />
          </div>

          {/* Habit Grid - PRIMARY FOCUS */}
          <div className="mb-6">
            <HabitGrid
              habits={habits}
              logs={logs}
              selectedDate={selectedDate}
              onToggleLog={handleToggleLog}
            />
          </div>

          {/* Analytics */}
          <Analytics
            habits={habits}
            logs={logs}
            selectedDate={selectedDate}
          />
        </div>
      </div>
    </div>
  );
}
