'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/app-store';
import { useGamificationStore } from '@/store/gamification-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  SkipForward,
  Settings,
  Volume2,
  VolumeX,
  CheckCircle2,
  Flame,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type PomodoroPhase = 'focus' | 'short-break' | 'long-break';

const PHASE_CONFIG: Record<PomodoroPhase, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  'focus': { label: 'Focus', color: 'text-primary', bg: 'bg-primary/10', icon: Brain },
  'short-break': { label: 'Short Break', color: 'text-mindmap-emerald', bg: 'bg-mindmap-emerald/10', icon: Coffee },
  'long-break': { label: 'Long Break', color: 'text-summarize-violet', bg: 'bg-summarize-violet/10', icon: Coffee },
};

export function PomodoroFeature() {
  const { addXP, incrementStat } = useGamificationStore();
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(15);
  const [longBreakInterval, setLongBreakInterval] = useState(4);

  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [timeLeft, setTimeLeft] = useState(focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalFocusTime, setTotalFocusTime] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const phaseRef = useRef<PomodoroPhase>(phase);

  // Load stats from localStorage
  useEffect(() => {
    try {
      const stats = localStorage.getItem('mentora-pomodoro-stats');
      if (stats) {
        const data = JSON.parse(stats);
        setSessionsCompleted(data.sessionsCompleted || 0);
        setTotalFocusTime(data.totalFocusTime || 0);
      }
    } catch {}
  }, []);

  // Save stats to localStorage
  const saveStats = useCallback((sessions: number, focusTime: number) => {
    localStorage.setItem('mentora-pomodoro-stats', JSON.stringify({
      sessionsCompleted: sessions,
      totalFocusTime: focusTime,
    }));
  }, []);

  // Play notification sound
  const playSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.3;
      oscillator.start();
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
      oscillator.stop(audioCtx.currentTime + 0.8);
    } catch {}
  }, [soundEnabled]);

  // Timer tick
  useEffect(() => {
    phaseRef.current = phase;
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Phase complete
            playSound();
            const currentPhase = phaseRef.current;

            if (currentPhase === 'focus') {
              const newSessions = sessionsCompleted + 1;
              const newFocusTime = totalFocusTime + focusMinutes;
              setSessionsCompleted(newSessions);
              setTotalFocusTime(newFocusTime);
              saveStats(newSessions, newFocusTime);

              // Gamification integration: award XP and track stats
              addXP(25);
              incrementStat('pomodoroSessions');

              toast.success(`Focus session complete! +25 XP  ${newSessions} sessions done today.`, {
                description: newSessions % longBreakInterval === 0 ? 'Time for a long break!' : 'Take a short break!',
              });

              if (newSessions % longBreakInterval === 0) {
                setPhase('long-break');
                setTimeLeft(longBreakMinutes * 60);
              } else {
                setPhase('short-break');
                setTimeLeft(shortBreakMinutes * 60);
              }
            } else {
              toast.success('Break is over! Ready to focus again?');
              setPhase('focus');
              setTimeLeft(focusMinutes * 60);
            }
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval, sessionsCompleted, totalFocusTime, playSound, saveStats]);

  // Update timeLeft when phase changes manually
  const switchPhase = (newPhase: PomodoroPhase) => {
    setIsRunning(false);
    setPhase(newPhase);
    if (newPhase === 'focus') setTimeLeft(focusMinutes * 60);
    else if (newPhase === 'short-break') setTimeLeft(shortBreakMinutes * 60);
    else setTimeLeft(longBreakMinutes * 60);
  };

  const reset = () => {
    setIsRunning(false);
    if (phase === 'focus') setTimeLeft(focusMinutes * 60);
    else if (phase === 'short-break') setTimeLeft(shortBreakMinutes * 60);
    else setTimeLeft(longBreakMinutes * 60);
  };

  const skipPhase = () => {
    setIsRunning(false);
    if (phase === 'focus') {
      const nextPhase = (sessionsCompleted + 1) % longBreakInterval === 0 ? 'long-break' : 'short-break';
      setPhase(nextPhase);
      setTimeLeft(nextPhase === 'long-break' ? longBreakMinutes * 60 : shortBreakMinutes * 60);
    } else {
      setPhase('focus');
      setTimeLeft(focusMinutes * 60);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const totalTime = phase === 'focus' ? focusMinutes * 60 : phase === 'short-break' ? shortBreakMinutes * 60 : longBreakMinutes * 60;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  const config = PHASE_CONFIG[phase];
  const PhaseIcon = config.icon;

  // Format total focus time
  const formatFocusTime = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Timer className="size-6" />
              Pomodoro Timer
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Stay focused, study smarter</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="size-5" />
          </Button>
        </div>

        {/* Settings panel */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card>
                <CardContent className="p-4 space-y-4">
                  <h3 className="font-semibold text-sm">Timer Settings</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Focus (min)</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={focusMinutes}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(120, parseInt(e.target.value) || 25));
                          setFocusMinutes(v);
                          if (phase === 'focus' && !isRunning) setTimeLeft(v * 60);
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Short Break (min)</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={shortBreakMinutes}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(30, parseInt(e.target.value) || 5));
                          setShortBreakMinutes(v);
                          if (phase === 'short-break' && !isRunning) setTimeLeft(v * 60);
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Long Break (min)</label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={longBreakMinutes}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(60, parseInt(e.target.value) || 15));
                          setLongBreakMinutes(v);
                          if (phase === 'long-break' && !isRunning) setTimeLeft(v * 60);
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Long Break After</label>
                      <input
                        type="number"
                        min={2}
                        max={10}
                        value={longBreakInterval}
                        onChange={(e) => setLongBreakInterval(Math.max(2, Math.min(10, parseInt(e.target.value) || 4)))}
                        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Sound notification</span>
                    <Button variant="ghost" size="icon" onClick={() => setSoundEnabled(!soundEnabled)}>
                      {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase selector */}
        <div className="flex gap-2 justify-center">
          {(Object.keys(PHASE_CONFIG) as PomodoroPhase[]).map((p) => {
            const cfg = PHASE_CONFIG[p];
            const Icon = cfg.icon;
            return (
              <Button
                key={p}
                variant={phase === p ? 'default' : 'outline'}
                size="sm"
                className={cn('gap-1.5', phase === p && cfg.bg)}
                onClick={() => switchPhase(p)}
              >
                <Icon className="size-4" />
                {cfg.label}
              </Button>
            );
          })}
        </div>

        {/* Main timer circle */}
        <motion.div
          className="flex flex-col items-center gap-6 py-6"
          animate={{ scale: isRunning ? 1 : 0.98 }}
          transition={{ duration: 0.3 }}
        >
          <div className="relative w-64 h-64 sm:w-72 sm:h-72">
            {/* Background circle */}
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted/30" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 45}`}
                strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
                className={cn(
                  phase === 'focus' ? 'stroke-primary' : phase === 'short-break' ? 'stroke-mindmap-emerald' : 'stroke-summarize-violet'
                )}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>
            {/* Time display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center mb-2', config.bg)}>
                <PhaseIcon className={cn('size-6', config.color)} />
              </div>
              <span className="text-5xl sm:text-6xl font-bold tabular-nums tracking-tight">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
              <span className="text-sm text-muted-foreground mt-1">{config.label} Time</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={reset}
            >
              <RotateCcw className="size-5" />
            </Button>
            <Button
              size="lg"
              className={cn(
                'h-16 w-16 rounded-full btn-glow',
                phase === 'focus' ? 'bg-primary' : phase === 'short-break' ? 'bg-mindmap-emerald' : 'bg-summarize-violet'
              )}
              onClick={() => setIsRunning(!isRunning)}
            >
              {isRunning ? <Pause className="size-7" /> : <Play className="size-7 ml-1" />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={skipPhase}
            >
              <SkipForward className="size-5" />
            </Button>
          </div>
        </motion.div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="size-5 text-primary mx-auto mb-1" />
              <p className="text-2xl font-bold">{sessionsCompleted}</p>
              <p className="text-xs text-muted-foreground">Sessions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Flame className="size-5 text-mcq-amber mx-auto mb-1" />
              <p className="text-2xl font-bold">{formatFocusTime(totalFocusTime)}</p>
              <p className="text-xs text-muted-foreground">Focus Time</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Trophy className="size-5 text-summarize-violet mx-auto mb-1" />
              <p className="text-2xl font-bold">{Math.floor(totalFocusTime / focusMinutes)}</p>
              <p className="text-xs text-muted-foreground">Full Cycles</p>
            </CardContent>
          </Card>
        </div>

        {/* Session history dots */}
        <Card>
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Today&apos;s Sessions</h3>
            <div className="flex gap-2 flex-wrap">
              {Array.from({ length: Math.max(sessionsCompleted, 8) }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium',
                    i < sessionsCompleted
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {i < sessionsCompleted ? <CheckCircle2 className="size-4" /> : i + 1}
                </div>
              ))}
            </div>
            {sessionsCompleted === 0 && (
              <p className="text-xs text-muted-foreground mt-2">Complete a focus session to start tracking!</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
