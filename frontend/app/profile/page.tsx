'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface UserProfile {
  _id: string;
  email: string;
  name?: string;
  avatar?: string;
  bio?: string;
  timezone?: string;
  createdAt: string;
}

interface UserStats {
  totalHabits: number;
  activeHabits: number;
  totalCompletions: number;
  monthlyCompletions: number;
  currentStreak: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    avatar: '',
    bio: '',
    timezone: 'UTC',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProfile();
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProfile = async () => {
    try {
      const response = await fetch('/api/profile');
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/auth/login');
          return;
        }
        throw new Error('Failed to load profile');
      }
      const data = await response.json();
      setProfile(data.user);
      setFormData({
        name: data.user.name || '',
        avatar: data.user.avatar || '',
        bio: data.user.bio || '',
        timezone: data.user.timezone || 'UTC',
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch('/api/profile/stats');
      if (!response.ok) {
        throw new Error('Failed to load stats');
      }
      const data = await response.json();
      setStats(data.stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Failed to update profile');
        setSaving(false);
        return;
      }

      const data = await response.json();
      setProfile(data.user);
      setEditing(false);
    } catch (err) {
      setError('An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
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
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-medium text-gray-900">Profile</h1>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              ← Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 py-6">
        {/* Profile Card */}
        <div className="max-w-7xl mx-auto mb-6">
          <div className="bg-white border border-gray-200 rounded p-4 mb-4">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="w-16 h-16 rounded-full bg-gray-900 flex items-center justify-center text-white text-xl font-medium">
                {profile?.avatar ||
                  (profile?.name?.[0]?.toUpperCase() || profile?.email[0].toUpperCase())}
              </div>

              <div>
                <h2 className="text-base font-medium text-gray-900">
                  {profile?.name || 'Anonymous User'}
                </h2>
                <p className="text-sm text-gray-600">{profile?.email}</p>
                {profile?.bio && (
                  <p className="text-gray-600 mt-2 text-sm">{profile.bio}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Member since {profile && formatDate(profile.createdAt)}
                </p>
              </div>
            </div>

            <button
              onClick={() => setEditing(!editing)}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-200 rounded transition-colors"
            >
              {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>

          {/* Edit Form */}
          </div>
          {editing && (
            <div className="bg-white border border-gray-200 rounded p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900"
                  placeholder="Your name"
                  maxLength={100}
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Avatar (emoji or text)
                </label>
                <input
                  type="text"
                  value={formData.avatar}
                  onChange={(e) =>
                    setFormData({ ...formData, avatar: e.target.value })
                  }
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900"
                  placeholder="😊 or JD"
                  maxLength={10}
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Bio
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-900"
                  placeholder="Tell us about yourself..."
                  rows={3}
                  maxLength={500}
                  disabled={saving}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.bio.length}/500 characters
                </p>
              </div>

              {error && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2">
                  {error}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  onClick={() => {
                    setEditing(false);
                    setError('');
                    setFormData({
                      name: profile?.name || '',
                      avatar: profile?.avatar || '',
                      bio: profile?.bio || '',
                      timezone: profile?.timezone || 'UTC',
                    });
                  }}
                  disabled={saving}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Statistics */}
        {stats && (
          <div className="max-w-7xl mx-auto bg-white border border-gray-200 rounded p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-4">
              Statistics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {stats.totalCompletions}
                </div>
                <div className="text-xs text-gray-600">Total Completions</div>
              </div>

              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {stats.currentStreak}
                </div>
                <div className="text-xs text-gray-600">Day Streak</div>
              </div>

              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {stats.activeHabits}
                </div>
                <div className="text-xs text-gray-600">Active Habits</div>
              </div>

              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {stats.monthlyCompletions}
                </div>
                <div className="text-xs text-gray-600">This Month</div>
              </div>

              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {stats.totalHabits}
                </div>
                <div className="text-xs text-gray-600">Total Habits</div>
              </div>

              <div>
                <div className="text-xl font-semibold text-gray-900">
                  {Math.round(
                    (stats.totalCompletions / Math.max(stats.totalHabits, 1)) *
                      10
                  ) / 10}
                </div>
                <div className="text-xs text-gray-600">Avg per Habit</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
