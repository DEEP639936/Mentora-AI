'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useGamificationStore } from '@/store/gamification-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  LayoutDashboard,
  HelpCircle,
  Layers,
  Flame,
  TrendingUp,
  BookOpen,
  Trophy,
  Star,
  Zap,
  Target,
  MessageSquare,
  FileText,
  Brain,
  Timer,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';

// Mock data for charts
const quizScoreData = [
  { date: 'Mon', score: 65 },
  { date: 'Tue', score: 72 },
  { date: 'Wed', score: 68 },
  { date: 'Thu', score: 80 },
  { date: 'Fri', score: 75 },
  { date: 'Sat', score: 88 },
  { date: 'Sun', score: 92 },
];

const topicsData = [
  { topic: 'Biology', count: 12 },
  { topic: 'Physics', count: 8 },
  { topic: 'History', count: 15 },
  { topic: 'Math', count: 10 },
  { topic: 'Chemistry', count: 6 },
  { topic: 'English', count: 9 },
];

const weakTopics = ['Organic Chemistry', 'Calculus II', 'World War II Dates', 'Quantum Mechanics'];

// Activity heatmap data
const heatmapData: { week: number; day: number; count: number }[] = [];
for (let w = 0; w < 12; w++) {
  for (let d = 0; d < 7; d++) {
    heatmapData.push({
      week: w,
      day: d,
      count: Math.random() > 0.4 ? Math.floor(Math.random() * 5) : 0,
    });
  }
}

const HEATMAP_COLORS = [
  'bg-muted',
  'bg-primary/20',
  'bg-primary/40',
  'bg-primary/60',
  'bg-primary/80',
  'bg-primary',
];

export function DashboardFeature() {
  const { xp, level, streak, badges, stats, getLevelInfo } = useGamificationStore();
  const levelInfo = getLevelInfo();

  const recentBadges = [...badges].sort((a, b) => (b.earnedAt || 0) - (a.earnedAt || 0)).slice(0, 6);

  const statItems = [
    { icon: MessageSquare, label: 'Chat Messages', value: stats.chatMessages, accent: 'bg-primary/20 text-primary' },
    { icon: HelpCircle, label: 'Quizzes Taken', value: stats.quizzesTaken, accent: 'bg-mcq-amber/20 text-mcq-amber' },
    { icon: Layers, label: 'Cards Reviewed', value: stats.flashcardsReviewed, accent: 'bg-flashcard-rose/20 text-flashcard-rose' },
    { icon: Timer, label: 'Pomodoro Sessions', value: stats.pomodoroSessions, accent: 'bg-mindmap-emerald/20 text-mindmap-emerald' },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <LayoutDashboard className="size-6 text-primary" />
          Dashboard
        </h1>
        <p className="text-muted-foreground">Your study progress at a glance.</p>
      </div>

      {/* XP & Level + Streak row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* XP & Level Card */}
        <Card className="sm:col-span-2 border-primary/20">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="size-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <Zap className="size-7 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-bold">Level {level}</h3>
                  <span className="text-sm text-muted-foreground">{xp} XP total</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {levelInfo.xpForNext - levelInfo.xpInLevel} XP to Level {level + 1}
                </p>
              </div>
              <Trophy className="size-8 text-primary/30" />
            </div>
            <Progress value={levelInfo.progress} className="h-3" />
            <div className="flex justify-between mt-1.5 text-[10px] text-muted-foreground">
              <span>{levelInfo.xpInLevel} XP</span>
              <span>{levelInfo.xpForNext} XP</span>
            </div>
          </CardContent>
        </Card>

        {/* Streak Card */}
        <Card className="border-mindmap-emerald/20">
          <CardContent className="p-4 sm:p-6 text-center">
            <div className="size-14 rounded-2xl bg-mindmap-emerald/10 flex items-center justify-center mx-auto mb-3">
              <Flame className="size-7 text-mindmap-emerald" />
            </div>
            <p className="text-3xl font-bold">{streak}</p>
            <p className="text-sm text-muted-foreground">Day Streak</p>
            {streak >= 7 && (
              <span className="inline-block mt-2 text-xs bg-mindmap-emerald/10 text-mindmap-emerald px-2 py-0.5 rounded-full">
                On Fire!
              </span>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="p-4 sm:p-5 flex items-center gap-3">
                <div className={cn('size-10 rounded-xl flex items-center justify-center shrink-0', item.accent)}>
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-xl font-bold">{item.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Quiz Scores Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quizScoreData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fill: 'var(--muted-foreground)' }} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted-foreground)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={{ r: 4, fill: 'var(--primary)' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Topics Studied</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicsData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="topic" className="text-xs" tick={{ fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fill: 'var(--muted-foreground)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity heatmap + Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Activity Heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-1 overflow-x-auto pb-2">
              {Array.from({ length: 12 }, (_, w) => (
                <div key={w} className="flex flex-col gap-1">
                  {Array.from({ length: 7 }, (_, d) => {
                    const cell = heatmapData.find((h) => h.week === w && h.day === d);
                    const level = cell ? Math.min(cell.count, 5) : 0;
                    return (
                      <div
                        key={d}
                        className={`size-3 rounded-sm ${HEATMAP_COLORS[level]}`}
                        title={`${cell?.count || 0} activities`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
              <span>Less</span>
              {HEATMAP_COLORS.map((color, i) => (
                <div key={i} className={`size-3 rounded-sm ${color}`} />
              ))}
              <span>More</span>
            </div>
          </CardContent>
        </Card>

        {/* Badges */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1.5">
              <Trophy className="size-4 text-summarize-violet" /> Badges ({badges.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {badges.length === 0 ? (
              <div className="text-center py-6">
                <Star className="size-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Start studying to earn badges!</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {recentBadges.map((badge) => (
                  <div key={badge.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-muted/30">
                    <span className="text-lg">{badge.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{badge.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{badge.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weak topics */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-1.5">
            <BookOpen className="size-4 text-mcq-amber" /> Weak Topics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {weakTopics.map((topic, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-muted/30"
              >
                <span>{topic}</span>
                <span className="text-xs text-destructive font-medium">Needs review</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
