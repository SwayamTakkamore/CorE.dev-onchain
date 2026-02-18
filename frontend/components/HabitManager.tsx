'use client';

import { useState } from 'react';
import { IHabit } from '@/models/Habit';
import { HABIT_COLORS } from '@/utils/constants';

interface HabitManagerProps {
  habits: IHabit[];
  onUpdate: () => void;
}

export default function HabitManager({ habits, onUpdate }: HabitManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    emoji: '',
    color: HABIT_COLORS[0],
    monthlyGoal: 20,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Failed to create habit');
        setLoading(false);
        return;
      }

      const data = await response.json();

      // Reset form
      setFormData({
        name: '',
        emoji: '',
        color: HABIT_COLORS[0],
        monthlyGoal: 20,
      });
      setLoading(false);
      
      // Call parent update function
      onUpdate();
    } catch (err) {
      setError('An error occurred');
      setLoading(false);
    }
  };

  const handleDelete = async (habitId: string) => {
    if (!confirm('Are you sure you want to delete this habit?')) {
      return;
    }

    try {
      const response = await fetch(`/api/habits/${habitId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        alert('Failed to delete habit');
        return;
      }

      // Immediately update parent
      onUpdate();
    } catch (error) {
      alert('An error occurred');
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Manage Habits</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors"
        >
          {showForm ? 'Cancel' : '+ Add Habit'}
        </button>
      </div>

      {/* Add Habit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Habit Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                required
                maxLength={100}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Emoji (optional)
              </label>
              <input
                type="text"
                value={formData.emoji}
                onChange={(e) =>
                  setFormData({ ...formData, emoji: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                maxLength={2}
                placeholder="💪"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Color
              </label>
              <div className="flex gap-2 flex-wrap">
                {HABIT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-md transition-all ${
                      formData.color === color
                        ? 'ring-2 ring-offset-2 ring-gray-400 scale-110'
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                    disabled={loading}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Monthly Goal (1-31)
              </label>
              <input
                type="number"
                value={formData.monthlyGoal}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    monthlyGoal: parseInt(e.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                min={1}
                max={31}
                required
                disabled={loading}
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
              {error}
            </div>
          )}

          <div className="mt-4">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Habit'}
            </button>
          </div>
        </form>
      )}

      {/* Habits List */}
      <div className="space-y-2">
        {habits.map((habit) => (
          <div
            key={habit._id.toString()}
            className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
              {habit.emoji && <span className="text-lg">{habit.emoji}</span>}
              <div>
                <div className="font-medium text-gray-900">{habit.name}</div>
                <div className="text-xs text-gray-500">
                  Goal: {habit.monthlyGoal} days/month
                </div>
              </div>
            </div>
            <button
              onClick={() => handleDelete(habit._id.toString())}
              className="px-3 py-1 text-xs font-medium text-red-600 hover:text-red-700 border border-red-300 rounded hover:bg-red-50 transition-colors"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
