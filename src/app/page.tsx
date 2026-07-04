'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useAppStore, type FeaturePage } from '@/store/app-store';
import { useGamificationStore } from '@/store/gamification-store';
import { FeatureSidebar } from '@/components/shared/feature-sidebar';
import { AuthModal } from '@/components/shared/auth-modal';
import { MentoraLogo } from '@/components/shared/mentora-logo';
import { ProfileDropdown } from '@/components/shared/profile-dropdown';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { ChatFeature } from '@/components/features/chat';
import { SummarizeFeature } from '@/components/features/summarize';
import { MCQFeature } from '@/components/features/mcq';
import { MindMapFeature } from '@/components/features/mindmap';
import { CodeExplainerFeature } from '@/components/features/code-explainer';
import { URLFetchFeature } from '@/components/features/url-fetch';
import { FlashcardsFeature } from '@/components/features/flashcards';
import { StudyPlannerFeature } from '@/components/features/study-planner';
import { DashboardFeature } from '@/components/features/dashboard';
import { SettingsFeature } from '@/components/features/settings';
import { PomodoroFeature } from '@/components/features/pomodoro';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import {
  Sun,
  Moon,
  MessageSquare,
  FileText,
  HelpCircle,
  GitBranch,
  Code2,
  Link,
  Layers,
  LayoutDashboard,
  Brain,
  Sparkles,
  ArrowRight,
  BookOpen,
  Languages,
  Zap,
  Check,
  X,
  Star,
  Quote,
  Users,
  MessageCircle,
  Cpu,
  Globe,
  ChevronRight,
  ChevronDown,
  Mail,
  Heart,
  Twitter,
  Github,
  Youtube,
  Crown,
  Rocket,
  GraduationCap,
  Lightbulb,
  Target,
  ArrowUpRight,
  Shield,
  Headphones,
  CalendarDays,
  Menu,
  MoreHorizontal,
  Timer,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

/* ─────────── Data ─────────── */

const FEATURE_CARDS = [
  {
    id: 'chat' as FeaturePage,
    icon: MessageSquare,
    title: 'AI Chat + Voice & PDF',
    description: 'Chat with your AI tutor in 4 modes, upload PDFs to chat with documents, and use voice input for hands-free study.',
    accent: 'bg-primary/10 text-primary border-primary/20',
    iconColor: 'text-primary',
    previewEmoji: '💬',
  },
  {
    id: 'summarize' as FeaturePage,
    icon: FileText,
    title: 'Summarize',
    description: 'Paste text, upload files, or use URLs to get concise summaries with key takeaways. Export to PDF.',
    accent: 'bg-summarize-violet/10 text-summarize-violet border-summarize-violet/20',
    iconColor: 'text-summarize-violet',
    previewEmoji: '📄',
  },
  {
    id: 'mcq' as FeaturePage,
    icon: HelpCircle,
    title: 'MCQ Quiz',
    description: 'Generate quizzes on any topic with adjustable difficulty and instant feedback.',
    accent: 'bg-mcq-amber/10 text-mcq-amber border-mcq-amber/20',
    iconColor: 'text-mcq-amber',
    previewEmoji: '❓',
  },
  {
    id: 'mindmap' as FeaturePage,
    icon: GitBranch,
    title: 'Mind Maps',
    description: 'Visualize concepts as interactive, collapsible mind maps with color-coded nodes.',
    accent: 'bg-mindmap-emerald/10 text-mindmap-emerald border-mindmap-emerald/20',
    iconColor: 'text-mindmap-emerald',
    previewEmoji: '🧠',
  },
  {
    id: 'code-explainer' as FeaturePage,
    icon: Code2,
    title: 'Code Explainer',
    description: 'Generate or explain code with line-by-line breakdowns and real-world analogies.',
    accent: 'bg-code-teal/10 text-code-teal border-code-teal/20',
    iconColor: 'text-code-teal',
    previewEmoji: '💻',
  },
  {
    id: 'url-fetch' as FeaturePage,
    icon: Link,
    title: 'URL Fetch',
    description: 'Fetch content from any URL and analyze it — summarize, quiz, or create flashcards.',
    accent: 'bg-url-cyan/10 text-url-cyan border-url-cyan/20',
    iconColor: 'text-url-cyan',
    previewEmoji: '🔗',
  },
  {
    id: 'flashcards' as FeaturePage,
    icon: Layers,
    title: 'Flashcards',
    description: 'Create decks with spaced repetition. Flip, rate, master concepts, and export to PDF.',
    accent: 'bg-flashcard-rose/10 text-flashcard-rose border-flashcard-rose/20',
    iconColor: 'text-flashcard-rose',
    previewEmoji: '🃏',
  },
  {
    id: 'study-planner' as FeaturePage,
    icon: CalendarDays,
    title: 'Study Planner',
    description: 'AI-powered study schedules with daily plans, weekly breakdowns, revision reminders, and PDF export.',
    accent: 'bg-primary/10 text-primary border-primary/20',
    iconColor: 'text-primary',
    previewEmoji: '📅',
  },
  {
    id: 'pomodoro' as FeaturePage,
    icon: Timer,
    title: 'Pomodoro Timer',
    description: 'Stay focused with structured study/break cycles. Earn XP, track sessions, and build study streaks.',
    accent: 'bg-mcq-amber/10 text-mcq-amber border-mcq-amber/20',
    iconColor: 'text-mcq-amber',
    previewEmoji: '⏱️',
  },
  {
    id: 'dashboard' as FeaturePage,
    icon: LayoutDashboard,
    title: 'Streaks & Gamification',
    description: 'Track daily streaks, earn XP and badges, climb levels, and stay motivated with gamified study goals.',
    accent: 'bg-primary/10 text-primary border-primary/20',
    iconColor: 'text-primary',
    previewEmoji: '🔥',
  },
];

const TESTIMONIALS = [
  {
    name: 'Sarah Chen',
    role: 'Medical Student',
    avatar: 'SC',
    quote: 'Mentora AI transformed how I study for exams. The Socratic mode actually makes me think deeper instead of just memorizing.',
    rating: 5,
  },
  {
    name: 'James Rodriguez',
    role: 'CS Major',
    avatar: 'JR',
    quote: 'The code explainer is incredible. It breaks down complex algorithms with real-world analogies that finally make sense.',
    rating: 5,
  },
  {
    name: 'Aisha Patel',
    role: 'Law Student',
    avatar: 'AP',
    quote: 'I use the summarize feature daily. It condenses 50-page cases into digestible key points. Absolute game changer.',
    rating: 5,
  },
  {
    name: 'Marcus Kim',
    role: 'Engineering Student',
    avatar: 'MK',
    quote: 'The mind map feature helps me visualize complex systems. My study sessions are 3x more productive now.',
    rating: 4,
  },
  {
    name: 'Emma Thompson',
    role: 'Biology Major',
    avatar: 'ET',
    quote: 'Flashcards with spaced repetition are exactly what I needed. My retention rate has gone through the roof!',
    rating: 5,
  },
  {
    name: 'Liam O\'Brien',
    role: 'Physics Student',
    avatar: 'LO',
    quote: 'The MCQ quizzes adapt to my weak areas. It\'s like having a personal tutor who knows exactly what I need to work on.',
    rating: 5,
  },
];

const STATS = [
  { value: 50000, suffix: '+', label: 'Students', icon: Users },
  { value: 1000000, suffix: '+', label: 'Questions Answered', icon: MessageCircle },
  { value: 98, suffix: '%', label: 'Satisfaction', icon: Heart },
  { value: 7, suffix: '', label: 'Languages', icon: Globe },
];

const PRICING_TIERS = [
  {
    name: 'Free',
    price: 0,
    yearlyPrice: 0,
    description: 'Perfect for getting started with AI-powered studying.',
    badge: null,
    features: [
      { name: '50 AI messages/day', included: true },
      { name: 'Basic summarization', included: true },
      { name: '5 MCQ quizzes/day', included: true },
      { name: '3 flashcard decks', included: true },
      { name: '1 mind map/day', included: true },
      { name: '1 study plan/week', included: true },
      { name: 'Standard response speed', included: true },
      { name: 'Advanced summarization', included: false },
      { name: 'Code explainer with analogies', included: false },
      { name: 'Export to PDF', included: false },
      { name: 'Progress analytics', included: false },
      { name: 'Voice-to-text input', included: false },
      { name: 'API access', included: false },
    ],
    cta: 'Get Started',
    ctaVariant: 'outline' as const,
    popular: false,
  },
  {
    name: 'Pro',
    price: 9.99,
    yearlyPrice: 7.99,
    description: 'For serious students who want unlimited AI assistance.',
    badge: 'Most Popular',
    features: [
      { name: 'Unlimited AI messages', included: true },
      { name: 'Advanced summarization (all depths)', included: true },
      { name: 'Unlimited MCQ quizzes', included: true },
      { name: 'Unlimited flashcard decks', included: true },
      { name: 'Unlimited mind maps', included: true },
      { name: 'Unlimited study plans', included: true },
      { name: 'Priority response speed', included: true },
      { name: 'Code explainer with analogies', included: true },
      { name: 'Export to PDF', included: true },
      { name: 'Progress analytics', included: true },
      { name: 'Voice-to-text input', included: false },
      { name: 'Collaborative study rooms', included: false },
      { name: 'API access', included: false },
    ],
    cta: 'Start Pro Trial',
    ctaVariant: 'default' as const,
    popular: true,
  },
  {
    name: 'Premium',
    price: 19.99,
    yearlyPrice: 15.99,
    description: 'The ultimate study companion with all features unlocked.',
    badge: null,
    features: [
      { name: 'Everything in Pro', included: true },
      { name: 'Voice-to-text input', included: true },
      { name: 'Collaborative study rooms', included: true },
      { name: 'Custom AI tutor personality', included: true },
      { name: 'API access', included: true },
      { name: 'Priority support', included: true },
      { name: 'Early access to new features', included: true },
      { name: 'Unlimited exports', included: true },
      { name: 'Advanced analytics dashboard', included: true },
      { name: 'Custom study plans', included: true },
      { name: 'Whiteboard mode', included: true },
      { name: 'Team collaboration tools', included: true },
    ],
    cta: 'Go Premium',
    ctaVariant: 'outline' as const,
    popular: false,
  },
];

/* ─────────── Animated Counter ─────────── */

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const duration = 2000;
          const steps = 60;
          const stepTime = duration / steps;
          let current = 0;
          const increment = value / steps;
          const timer = setInterval(() => {
            current += increment;
            if (current >= value) {
              setCount(value);
              clearInterval(timer);
            } else {
              setCount(Math.floor(current));
            }
          }, stepTime);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  const formatNumber = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(0)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
    return n.toString();
  };

  return (
    <span ref={ref} className="tabular-nums">
      {formatNumber(count)}{suffix}
    </span>
  );
}

/* ─────────── Typewriter ─────────── */

function TypewriterText({ text, delay = 0 }: { text: string; delay?: number }) {
  const [displayed, setDisplayed] = useState('');
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
      }
    }, 30);
    return () => clearInterval(interval);
  }, [text, started]);

  return (
    <span>
      {displayed}
      {started && displayed.length < text.length && (
        <span className="inline-block w-[2px] h-[1em] bg-primary ml-0.5 animate-pulse align-middle" />
      )}
    </span>
  );
}

/* ─────────── Theme Toggle ─────────── */

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-9 w-9 relative">
        <Sun className="size-4" />
        <span className="sr-only">Toggle theme</span>
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9 relative"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      <motion.div
        initial={false}
        animate={{ rotate: theme === 'dark' ? 180 : 0, scale: theme === 'dark' ? 0 : 1 }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className="absolute"
      >
        <Sun className="size-4" />
      </motion.div>
      <motion.div
        initial={false}
        animate={{ rotate: theme === 'dark' ? 0 : -180, scale: theme === 'dark' ? 1 : 0 }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className="absolute"
      >
        <Moon className="size-4" />
      </motion.div>
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}

/* ─────────── Floating Orbs ─────────── */

function FloatingOrbs() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      <motion.div
        animate={{ y: [0, -20, 0], x: [0, 10, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[15%] left-[10%] w-72 h-72 bg-primary/20 rounded-full blur-[120px]"
      />
      <motion.div
        animate={{ y: [0, 15, 0], x: [0, -15, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="absolute bottom-[20%] right-[15%] w-96 h-96 bg-summarize-violet/15 rounded-full blur-[120px]"
      />
      <motion.div
        animate={{ y: [0, -12, 0], x: [0, 12, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute top-[50%] left-[50%] w-64 h-64 bg-mindmap-emerald/10 rounded-full blur-[100px]"
      />
      <motion.div
        animate={{ y: [0, 10, 0], x: [0, -8, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        className="absolute top-[30%] right-[30%] w-48 h-48 bg-mcq-amber/10 rounded-full blur-[80px]"
      />
    </div>
  );
}

/* ─────────── Pricing Section ─────────── */

function PricingSection({ onGetStarted, compact = false }: { onGetStarted: (feature?: FeaturePage) => void; compact?: boolean }) {
  const [yearly, setYearly] = useState(false);

  return (
    <section id="pricing" className={cn('px-4 py-16 sm:py-24', compact ? '' : 'bg-muted/30')}>
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-muted-foreground text-lg mb-8">
            Start free. Upgrade when you&apos;re ready to supercharge your studying.
          </p>
          {/* Yearly/Monthly toggle */}
          <div className="flex items-center justify-center gap-3">
            <span className={cn('text-sm font-medium', !yearly && 'text-foreground', yearly && 'text-muted-foreground')}>Monthly</span>
            <Switch checked={yearly} onCheckedChange={setYearly} />
            <span className={cn('text-sm font-medium', yearly && 'text-foreground', !yearly && 'text-muted-foreground')}>Yearly</span>
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
              Save 20%
            </Badge>
          </div>
        </motion.div>

        <div className={cn('grid gap-6', compact ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-3')}>
          {PRICING_TIERS.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.5 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className={cn(
                'relative rounded-2xl p-6 sm:p-8 transition-all duration-300',
                tier.popular
                  ? 'gradient-border shadow-xl ring-1 ring-primary/20'
                  : 'bg-card border border-border hover:shadow-lg'
              )}
            >
              {tier.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground shadow-lg px-3 py-1 text-xs font-semibold">
                    <Crown className="size-3 mr-1" />
                    {tier.badge}
                  </Badge>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold mb-1">{tier.name}</h3>
                <p className="text-sm text-muted-foreground">{tier.description}</p>
              </div>

              <div className="mb-6">
                <span className="text-4xl font-bold">
                  ${yearly ? tier.yearlyPrice : tier.price}
                </span>
                <span className="text-muted-foreground text-sm">/month</span>
                {yearly && tier.price > 0 && (
                  <p className="text-xs text-primary mt-1">
                    Billed annually (${((yearly ? tier.yearlyPrice : tier.price) * 12).toFixed(0)}/year)
                  </p>
                )}
              </div>

              <ul className="space-y-3 mb-8">
                {tier.features.map((feature) => (
                  <li key={feature.name} className="flex items-center gap-2.5 text-sm">
                    {feature.included ? (
                      <Check className="size-4 text-primary shrink-0" />
                    ) : (
                      <X className="size-4 text-muted-foreground/40 shrink-0" />
                    )}
                    <span className={cn(!feature.included && 'text-muted-foreground/50')}>
                      {feature.name}
                    </span>
                  </li>
                ))}
              </ul>

              <Button
                variant={tier.ctaVariant}
                className={cn(
                  'w-full h-11',
                  tier.popular && 'btn-glow'
                )}
                onClick={() => onGetStarted()}
              >
                {tier.cta}
                <ArrowRight className="size-4 ml-1" />
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── Navbar ─────────── */

function Navbar({ onOpenAuth }: { onOpenAuth: () => void }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        scrolled
          ? 'glass-strong shadow-lg'
          : 'bg-background/60 backdrop-blur-md border-b border-border/50'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <MentoraLogo size={32} showText />

        {/* Nav links - desktop */}
        <nav className="hidden md:flex items-center gap-1">
          {['Features', 'Pricing', 'FAQ', 'About'].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="relative px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
            >
              {item}
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-primary rounded-full transition-all duration-300 group-hover:w-3/4" />
            </a>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <ThemeToggle />
          <button
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:inline-flex cursor-pointer"
            onClick={() => onOpenAuth()}
          >
            Sign In
          </button>
          <Button
            size="sm"
            className="btn-glow gap-1.5 hidden sm:inline-flex"
            onClick={() => onOpenAuth()}
          >
            <Sparkles className="size-4" />
            Get Started
          </Button>
        </div>
      </div>
    </motion.header>
  );
}

/* ─────────── Hero Section ─────────── */

function HeroSection({ onOpenAuth }: { onOpenAuth: () => void }) {
  const heroWords = ['Study', 'Smarter', 'with', 'AI'];

  return (
    <section className="relative flex-1 flex items-center justify-center px-4 py-20 sm:py-32 overflow-hidden">
      <FloatingOrbs />

      <div className="max-w-5xl mx-auto text-center space-y-8 relative z-10">
        {/* Animated headline */}
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-tight">
          {heroWords.map((word, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 40, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                delay: i * 0.2,
                duration: 0.6,
                type: 'spring',
                stiffness: 100,
                damping: 12,
              }}
              className={cn(
                'inline-block mr-3 sm:mr-4',
                i === 0 && 'text-primary',
                i === 1 && 'gradient-text',
                i >= 2 && 'text-foreground'
              )}
            >
              {word}
            </motion.span>
          ))}
        </h1>

        {/* Typewriter subtitle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed min-h-[3rem]"
        >
          <TypewriterText
            text="Your AI-powered study companion that chats, summarizes, quizzes, explains code, builds mind maps, creates flashcards, and plans your study schedule — all in your language."
            delay={1200}
          />
        </motion.div>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Button
            size="lg"
            className="btn-glow gap-2 text-lg px-8 h-13 rounded-xl shadow-lg shadow-primary/20"
            onClick={() => onOpenAuth()}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            asChild
          >
            <motion.button>
              <Sparkles className="size-5" />
              Start Learning Free
            </motion.button>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="gap-2 text-lg px-8 h-13 rounded-xl group"
            onClick={() => {
              document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Explore Features
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </Button>
        </motion.div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 0.8 }}
          className="flex items-center justify-center gap-6 sm:gap-8 text-sm text-muted-foreground pt-4"
        >
          <span className="flex items-center gap-1.5">
            <Zap className="size-4 text-primary" /> 8 AI Features
          </span>
          <span className="flex items-center gap-1.5">
            <Languages className="size-4 text-primary" /> 7 Languages
          </span>
          <span className="flex items-center gap-1.5">
            <BookOpen className="size-4 text-primary" /> Free & Open
          </span>
        </motion.div>

        {/* Animated trust line */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.3, duration: 0.6 }}
          className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
        >
          <div className="flex -space-x-2">
            {['🧑‍🎓', '👩‍🎓', '🧑‍💻', '👩‍🔬'].map((emoji, i) => (
              <div
                key={i}
                className="w-7 h-7 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs"
              >
                {emoji}
              </div>
            ))}
          </div>
          <span>Trusted by <strong className="text-foreground">10,000+</strong> students worldwide</span>
        </motion.div>

        {/* Feature preview cards - properly separated */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mt-10 max-w-3xl mx-auto">
          {/* Chat preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.2, duration: 0.6 }}
            whileHover={{ y: -6, scale: 1.02 }}
            className="glass rounded-2xl p-4 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="flex items-center gap-2 mb-3">
              <div className="size-8 rounded-lg bg-primary/15 flex items-center justify-center">
                <MessageSquare className="size-4 text-primary" />
              </div>
              <span className="text-sm font-semibold">AI Chat</span>
            </div>
            <div className="space-y-2">
              <div className="bg-primary/10 rounded-lg p-2.5 text-xs text-left">How do neurons communicate?</div>
              <div className="bg-muted/60 rounded-lg p-2.5 text-xs text-left text-muted-foreground">
                Neurons communicate through electrochemical signals...
              </div>
            </div>
          </motion.div>

          {/* Quiz preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.5, duration: 0.6 }}
            whileHover={{ y: -6, scale: 1.02 }}
            className="glass rounded-2xl p-4 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="flex items-center gap-2 mb-3">
              <div className="size-8 rounded-lg bg-mcq-amber/15 flex items-center justify-center">
                <HelpCircle className="size-4 text-mcq-amber" />
              </div>
              <span className="text-sm font-semibold">MCQ Quiz</span>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-left">What is the powerhouse of the cell?</div>
              <div className="grid grid-cols-2 gap-1.5">
                {['Mitochondria', 'Nucleus', 'Ribosome', 'Golgi'].map((opt) => (
                  <div
                    key={opt}
                    className={cn(
                      'text-[10px] p-1.5 rounded-md border text-center',
                      opt === 'Mitochondria' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-muted/50 border-border'
                    )}
                  >
                    {opt}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Flashcard preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.8, duration: 0.6 }}
            whileHover={{ y: -6, scale: 1.02 }}
            className="glass rounded-2xl p-4 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="flex items-center gap-2 mb-3">
              <div className="size-8 rounded-lg bg-flashcard-rose/15 flex items-center justify-center">
                <Layers className="size-4 text-flashcard-rose" />
              </div>
              <span className="text-sm font-semibold">Flashcards</span>
            </div>
            <div className="space-y-2">
              <div className="bg-flashcard-rose/10 rounded-lg p-2.5 text-xs text-left border border-flashcard-rose/20">
                <div className="text-[10px] text-muted-foreground mb-1">Front</div>
                What is photosynthesis?
              </div>
              <div className="bg-muted/60 rounded-lg p-2.5 text-xs text-left">
                <div className="text-[10px] text-muted-foreground mb-1">Back</div>
                The process by which plants...
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ─────────── Features Section ─────────── */

function FeaturesSection({ onGetStarted }: { onGetStarted: (feature?: FeaturePage) => void }) {
  return (
    <section id="features" className="px-4 py-16 sm:py-24 bg-muted/30 relative overflow-hidden">
      {/* Animated gradient line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Everything You Need to{' '}
            <span className="gradient-text">Study</span>
          </h2>
          <p className="text-muted-foreground text-lg">One app, eight powerful AI features — all free.</p>
          {/* Animated underline */}
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="h-1 bg-gradient-to-r from-primary to-mindmap-emerald rounded-full mx-auto mt-4"
          />
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {FEATURE_CARDS.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                whileHover={{
                  y: -6,
                  scale: 1.03,
                  rotateY: 5,
                  transition: { duration: 0.2 },
                }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onGetStarted(card.id)}
                className={`p-6 rounded-2xl border ${card.accent} text-left transition-all duration-300 hover:shadow-xl cursor-pointer group relative overflow-hidden`}
                style={{ perspective: 1000 }}
              >
                {/* Hover gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                <motion.div
                  whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                  transition={{ duration: 0.4 }}
                >
                  <Icon className={`size-8 mb-3 ${card.iconColor} relative z-10`} />
                </motion.div>
                <h3 className="font-semibold text-lg mb-2 relative z-10">{card.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed relative z-10">{card.description}</p>

                <div className="mt-3 flex items-center text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300 relative z-10">
                  Try now <ArrowRight className="size-3 ml-1" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─────────── How It Works Section ─────────── */

function HowItWorksSection() {
  const steps = [
    {
      number: '01',
      icon: Lightbulb,
      title: 'Ask Anything',
      description: 'Type your question, paste your notes, or share a URL. Our AI handles all formats.',
    },
    {
      number: '02',
      icon: Cpu,
      title: 'AI Understands',
      description: 'Advanced AI analyzes your input, identifies key concepts, and creates personalized study materials.',
    },
    {
      number: '03',
      icon: Target,
      title: 'Learn Smarter',
      description: 'Get interactive quizzes, mind maps, summaries, and flashcards tailored to your learning style.',
    },
  ];

  return (
    <section className="px-4 py-16 sm:py-24 relative">
      {/* Animated gradient line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="text-muted-foreground text-lg">Three simple steps to transform your study sessions.</p>
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="h-1 bg-gradient-to-r from-primary to-mindmap-emerald rounded-full mx-auto mt-4"
          />
        </motion.div>

        <div className="relative">
          {/* Connecting line */}
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20 -translate-y-1/2" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {steps.map((step, i) => {
              const StepIcon = step.icon;
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2, duration: 0.5 }}
                  className="relative text-center"
                >
                  {/* Step circle */}
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6 relative z-10"
                  >
                    <StepIcon className="size-8 text-primary" />
                    <span className="absolute -top-2 -right-2 w-7 h-7 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-bold">
                      {step.number}
                    </span>
                  </motion.div>

                  <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed max-w-xs mx-auto">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────── Testimonials Section ─────────── */

function TestimonialsSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    let animationId: number;
    let start: number | null = null;
    const speed = 0.5;

    const animate = (timestamp: number) => {
      if (!start) start = timestamp;
      if (!isPaused) {
        container.scrollLeft += speed;
        if (container.scrollLeft >= container.scrollWidth / 2) {
          container.scrollLeft = 0;
        }
      }
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [isPaused]);

  const duplicatedTestimonials = [...TESTIMONIALS, ...TESTIMONIALS];

  return (
    <section className="py-16 sm:py-24 bg-muted/30 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className="max-w-6xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Loved by <span className="gradient-text">Students</span>
          </h2>
          <p className="text-muted-foreground text-lg">See what students around the world are saying.</p>
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="h-1 bg-gradient-to-r from-primary to-mindmap-emerald rounded-full mx-auto mt-4"
          />
        </motion.div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto scrollbar-none px-4"
        style={{ scrollbarWidth: 'none' }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {duplicatedTestimonials.map((testimonial, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="min-w-[300px] sm:min-w-[340px] bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-shadow duration-300 flex-shrink-0"
          >
            <Quote className="size-8 text-primary/20 mb-4" />
            <p className="text-sm leading-relaxed mb-4">{testimonial.quote}</p>
            <div className="flex items-center gap-1 mb-4">
              {Array.from({ length: 5 }).map((_, si) => (
                <Star
                  key={si}
                  className={cn(
                    'size-3.5',
                    si < testimonial.rating
                      ? 'text-mcq-amber fill-mcq-amber'
                      : 'text-muted-foreground/30'
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                {testimonial.avatar}
              </div>
              <div>
                <div className="text-sm font-semibold">{testimonial.name}</div>
                <div className="text-xs text-muted-foreground">{testimonial.role}</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ─────────── Stats Section ─────────── */

function StatsSection() {
  return (
    <section className="px-4 py-16 sm:py-24 relative">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat, i) => {
            const StatIcon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                whileHover={{ y: -4, scale: 1.03 }}
                className="glass rounded-2xl p-6 text-center hover:shadow-lg transition-shadow duration-300"
              >
                <StatIcon className="size-8 text-primary mx-auto mb-3" />
                <div className="text-2xl sm:text-3xl font-bold mb-1">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─────────── CTA Section ─────────── */

function CTASection({ onGetStarted }: { onGetStarted: (feature?: FeaturePage) => void }) {
  return (
    <section className="px-4 py-16 sm:py-24 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Gradient mesh background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-summarize-violet/10 rounded-full blur-[150px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="max-w-2xl mx-auto text-center space-y-6 relative z-10"
      >
        <motion.div
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4"
        >
          <Rocket className="size-8 text-primary" />
        </motion.div>

        <h2 className="text-3xl sm:text-4xl font-bold">
          Ready to Transform Your Study?
        </h2>
        <p className="text-muted-foreground text-lg">
          Join thousands of students already learning smarter with AI.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <Input
            type="email"
            placeholder="Enter your email"
            className="h-12 rounded-xl bg-background/80 border-border"
          />
          <Button
            size="lg"
            className="btn-glow h-12 px-6 rounded-xl shrink-0"
            onClick={() => onGetStarted()}
          >
            Get Started
            <ArrowRight className="size-4 ml-1" />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Free forever. No credit card required.
        </p>
      </motion.div>
    </section>
  );
}

/* ─────────── FAQ Section ─────────── */

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-border/50 rounded-xl overflow-hidden transition-all duration-300 hover:border-primary/30">
      <button
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <span className="font-medium text-sm sm:text-base">{question}</span>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className="shrink-0"
        >
          <ChevronDown className="size-4 text-muted-foreground" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FAQSection() {
  const faqs = [
    {
      question: 'What is Mentora AI?',
      answer: 'Mentora AI is an AI-powered study companion designed to help students learn more effectively. It offers features like AI chat with multiple tutoring modes, text summarization, MCQ quiz generation, interactive mind maps, code explanation, flashcards with spaced repetition, and AI-powered study planning — all in one platform.',
    },
    {
      question: 'Is Mentora AI free to use?',
      answer: 'Yes! Mentora AI offers a generous free tier that includes 50 AI messages per day, basic summarization, 5 MCQ quizzes per day, 3 flashcard decks, 1 mind map per day, and 1 study plan per week. For unlimited access to all features, you can upgrade to our Pro or Premium plans.',
    },
    {
      question: 'How does the AI Chat tutoring work?',
      answer: 'The AI Chat offers four distinct modes to match your learning style: Default mode for general Q&A, ELI5 (Explain Like I\'m 5) mode for simple breakdowns of complex topics, Socratic mode that asks guiding questions to help you think critically, and Exam Prep mode that simulates test conditions with targeted practice questions.',
    },
    {
      question: 'Can I upload my own study materials?',
      answer: 'Absolutely! You can paste text directly, upload documents (PDF, DOCX, TXT), or provide a URL — Mentora AI will fetch and analyze the content. From there, you can summarize it, generate quizzes, create flashcards, or build a mind map from your own materials.',
    },
    {
      question: 'What languages does Mentora AI support?',
      answer: 'Mentora AI currently supports 7+ languages including English, Hindi, Spanish, French, Mandarin, Japanese, and more. The AI adapts its responses to your selected language and cultural context, making it a truly multilingual study companion.',
    },
    {
      question: 'How does the Flashcards feature work?',
      answer: 'Our flashcards use a spaced repetition system (SRS) that automatically schedules cards based on how well you know each concept. You can flip cards to reveal answers, rate your confidence level, and the AI adjusts the review schedule to maximize your long-term retention. You can also generate flashcard decks from any topic or uploaded content.',
    },
    {
      question: 'Is my data private and secure?',
      answer: 'Yes, your privacy is our top priority. We never sell your personal data, use end-to-end encryption for sensitive information, and are fully GDPR and SOC 2 compliant. Your study data is used only to improve your learning experience — nothing more. You can also export or delete your data at any time from Settings.',
    },
    {
      question: 'Can I use Mentora AI on my phone?',
      answer: 'Yes! Mentora AI is fully responsive and works beautifully on mobile devices. The interface is optimized for touch interactions with a mobile-friendly sidebar, bottom navigation bar, and responsive layouts that adapt to any screen size.',
    },
  ];

  return (
    <section id="faq" className="px-4 py-16 sm:py-24 bg-muted/30">
      <div className="max-w-3xl mx-auto">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <HelpCircle className="size-3 mr-1" />
            FAQ
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground text-lg">
            Everything you need to know about Mentora AI. Can&apos;t find the answer you&apos;re looking for? Reach out to our support team.
          </p>
        </motion.div>

        {/* FAQ items */}
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
            >
              <FAQItem question={faq.question} answer={faq.answer} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── About Section ─────────── */

function AboutSection() {
  const values = [
    {
      icon: GraduationCap,
      title: 'Student-First Design',
      description: 'Every feature is built around how students actually learn — from active recall to spaced repetition, we apply proven cognitive science principles to make studying more effective and engaging for learners at every level.',
    },
    {
      icon: Brain,
      title: 'AI with Purpose',
      description: 'Our AI doesn\'t just answer questions — it teaches. The Socratic mode challenges you to think deeper, the ELI5 mode breaks down complex topics, and Exam Prep mode simulates real test conditions so you walk in confident.',
    },
    {
      icon: Shield,
      title: 'Privacy & Trust',
      description: 'Your study data belongs to you. We never sell personal information, use end-to-end encryption for sensitive data, and provide full transparency on how your data powers your learning experience. GDPR and SOC 2 compliant.',
    },
    {
      icon: Globe,
      title: 'Learning Without Borders',
      description: 'Mentora AI supports 7+ languages and counting. Whether you\'re studying in English, Hindi, Spanish, or Mandarin, our AI adapts to your language and cultural context to deliver a truly personalized learning experience.',
    },
    {
      icon: Zap,
      title: 'Instant, Accurate Answers',
      description: 'Powered by state-of-the-art language models, Mentora AI delivers fast, accurate responses with source verification. Our RAG pipeline ensures answers are grounded in real educational content, not hallucinations.',
    },
    {
      icon: Heart,
      title: 'Built with Passion',
      description: 'We\'re a team of educators, engineers, and lifelong learners who believe every student deserves a personal AI tutor. Mentora AI is our answer to making world-class education accessible to everyone, everywhere.',
    },
  ];

  const founder = {
    name: 'Deep Butani',
    role: 'CEO & Co-Founder Of Mentora AI',
    image: '/deep-butani.png',
  };

  return (
    <section id="about" className="px-4 py-16 sm:py-24 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-1/4 left-0 w-72 h-72 bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-summarize-violet/5 rounded-full blur-[150px]" />
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <Sparkles className="size-3 mr-1" />
            About Mentora AI
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Empowering Every Student with{' '}
            <span className="gradient-text">AI-Powered Learning</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            We believe every student deserves a personal AI tutor — one that adapts to their learning style,
            speaks their language, and is available 24/7. Mentora AI makes that a reality.
          </p>
        </motion.div>

        {/* Mission statement */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto mb-16"
        >
          <div className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 sm:p-10 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Target className="size-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-3">Our Mission</h3>
                <p className="text-muted-foreground leading-relaxed">
                  To democratize access to world-class education by building an AI study companion that understands
                  how you learn, adapts to your pace, and helps you master any subject. We combine cutting-edge
                  natural language processing, retrieval-augmented generation, and cognitive science research to
                  create a tool that doesn\'t just answer questions — it teaches you how to think critically,
                  retain knowledge long-term, and approach problems with confidence.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Values grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {values.map((value, i) => (
            <motion.div
              key={value.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              whileHover={{ y: -4 }}
              className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 hover:shadow-lg transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <value.icon className="size-5 text-primary" />
              </div>
              <h4 className="font-semibold mb-2">{value.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{value.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Founder section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-lg mx-auto mb-16"
        >
          <div className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
            <div className="w-28 h-28 rounded-full mx-auto mb-4 overflow-hidden ring-4 ring-primary/20 shadow-lg">
              <Image
                src={founder.image}
                alt={founder.name}
                width={112}
                height={112}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <h3 className="text-xl font-bold">{founder.name}</h3>
            <p className="text-sm text-primary font-medium mt-1">{founder.role}</p>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
              Passionate about making world-class education accessible to every student through the power of AI.
              Building Mentora AI to transform how millions learn, study, and grow.
            </p>
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-8"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-primary">50K+</p>
              <p className="text-sm text-muted-foreground mt-1">Active Students</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-summarize-violet">150+</p>
              <p className="text-sm text-muted-foreground mt-1">Countries Reached</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-mindmap-emerald">1M+</p>
              <p className="text-sm text-muted-foreground mt-1">Questions Answered</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-mcq-amber">4.9</p>
              <p className="text-sm text-muted-foreground mt-1">Average Rating</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ─────────── Footer ─────────── */

function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <MentoraLogo size={28} showText />
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Built for students, powered by AI. Making learning accessible to everyone.
            </p>
            <div className="flex items-center gap-3">
              {[Twitter, Github, Youtube].map((Icon, i) => (
                <button
                  key={i}
                  className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Product */}
          <div>
            <h4 className="font-semibold text-sm mb-4">Product</h4>
            <ul className="space-y-2.5">
              {['AI Chat', 'Summarize', 'MCQ Quiz', 'Mind Maps', 'Flashcards', 'Study Planner'].map((item) => (
                <li key={item}>
                  <a href="#features" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-sm mb-4">Company</h4>
            <ul className="space-y-2.5">
              {['About', 'Blog', 'Careers', 'Press', 'Contact'].map((item) => (
                <li key={item}>
                  <a href={item === 'About' ? '#about' : '#'} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-sm mb-4">Legal</h4>
            <ul className="space-y-2.5">
              {['Privacy', 'Terms', 'Security', 'GDPR'].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; 2025 Mentora AI. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Made with <Heart className="size-3 inline text-primary" /> for students everywhere
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ─────────── Landing View ─────────── */

function LandingView({ onGetStarted, onOpenAuth }: { onGetStarted: (feature?: FeaturePage) => void; onOpenAuth: () => void }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />
      <HeroSection onOpenAuth={onOpenAuth} />
      <FeaturesSection onGetStarted={onGetStarted} />
      <HowItWorksSection />
      <StatsSection />
      <TestimonialsSection />
      <PricingSection onGetStarted={onGetStarted} />
      <CTASection onGetStarted={onGetStarted} />
      <FAQSection />
      <AboutSection />
      <Footer />
    </div>
  );
}

/* ─────────── Feature Content Router ─────────── */

function FeatureContent({ feature }: { feature: FeaturePage }) {
  switch (feature) {
    case 'chat':
      return <ChatFeature />;
    case 'summarize':
      return <SummarizeFeature />;
    case 'mcq':
      return <MCQFeature />;
    case 'mindmap':
      return <MindMapFeature />;
    case 'code-explainer':
      return <CodeExplainerFeature />;
    case 'url-fetch':
      return <URLFetchFeature />;
    case 'flashcards':
      return <FlashcardsFeature />;
    case 'study-planner':
      return <StudyPlannerFeature />;
    case 'dashboard':
      return <DashboardFeature />;
    case 'settings':
      return <SettingsFeature />;
    case 'pomodoro':
      return <PomodoroFeature />;
    default:
      return <ChatFeature />;
  }
}

/* ─────────── XP Display ─────────── */

function XPDisplay() {
  const { xp, level } = useGamificationStore();
  return <span>{xp} XP · Lv.{level}</span>;
}

/* ─────────── App Shell ─────────── */

function AppShell() {
  const { activeFeature, sidebarCollapsed, toggleSidebar } = useAppStore();
  const featureLabel = FEATURE_CARDS.find((f) => f.id === activeFeature)?.title || 'Dashboard';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <FeatureSidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 z-50 md:hidden"
            >
              <FeatureSidebar onNavigate={() => setMobileMenuOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar — mobile optimized */}
        <header className="h-12 sm:h-14 glass-strong border-b border-border/50 flex items-center justify-between px-2 sm:px-4 shrink-0 z-10">
          <div className="flex items-center gap-2">
            {/* Mobile hamburger */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden size-9 shrink-0"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <MentoraLogo size={18} />
            <span className="font-semibold text-xs sm:text-sm">
              <span className="hidden sm:inline">Mentora AI</span>
              <span className="sm:hidden">Mentora</span>
            </span>
            <span className="text-muted-foreground text-sm hidden sm:inline">/</span>
            <span className="text-sm text-muted-foreground hidden sm:inline">{featureLabel}</span>
            <Badge variant="secondary" className="text-[10px] sm:hidden">{featureLabel}</Badge>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium">
              <Zap className="size-3" />
              <XPDisplay />
            </div>
            <LanguageSwitcher />
            <ThemeToggle />
            <ProfileDropdown />
          </div>
        </header>

        {/* Feature content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFeature}
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="h-full"
            >
              <FeatureContent feature={activeFeature} />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-lg safe-bottom shrink-0">
          <div className="flex items-center justify-around py-1">
            {FEATURE_CARDS.slice(0, 5).map((f) => {
              const Icon = f.icon;
              const isActive = activeFeature === f.id;
              return (
                <button
                  key={f.id}
                  className={cn(
                    'flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg transition-colors min-w-0',
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  )}
                  onClick={() => { useAppStore.getState().setActiveFeature(f.id); }}
                >
                  <Icon className="size-4" />
                  <span className="text-[9px] leading-tight truncate max-w-[48px]">{f.title}</span>
                </button>
              );
            })}
            {/* More button */}
            <button
              className={cn(
                'flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg transition-colors',
                !FEATURE_CARDS.slice(0, 5).some(f => f.id === activeFeature) && activeFeature !== 'chat'
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
              onClick={() => setMobileMenuOpen(true)}
            >
              <MoreHorizontal className="size-4" />
              <span className="text-[9px] leading-tight">More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

/* ─────────── Main Page ─────────── */

export default function Home() {
  const [showApp, setShowApp] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const { setActiveFeature, setUser, user } = useAppStore();

  // Auto-login if user is already logged in
  useEffect(() => {
    if (user.isLoggedIn) {
      setShowApp(true);
    }
  }, []);

  const handleGetStarted = useCallback((feature?: FeaturePage, userData?: { name: string; email: string }) => {
    if (feature) {
      setActiveFeature(feature);
    }
    if (userData) {
      setUser({ name: userData.name, email: userData.email, isLoggedIn: true });
    }
    setShowApp(true);
    setShowAuth(false);
  }, [setActiveFeature, setUser]);

  if (showApp) {
    return <AppShell />;
  }

  if (showAuth) {
    return (
      <AuthModal
        onLogin={(userData) => handleGetStarted(undefined, userData)}
        onBack={() => setShowAuth(false)}
      />
    );
  }

  return <LandingView onGetStarted={handleGetStarted} onOpenAuth={() => setShowAuth(true)} />;
}
