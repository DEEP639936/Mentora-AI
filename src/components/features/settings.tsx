'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Key,
  Trash2,
  Save,
  Check,
  Camera,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function SettingsFeature() {
  const { user, language, setLanguage } = useAppStore();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [notifications, setNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [autoSave, setAutoSave] = useState(true);

  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : email
    ? email[0].toUpperCase()
    : 'U';

  const handleSaveProfile = () => {
    useAppStore.getState().setUser({ name, email, isLoggedIn: true });
    toast.success('Profile updated successfully');
  };

  const settingSections = [
    {
      id: 'profile',
      icon: User,
      title: 'Profile',
      description: 'Manage your personal information and account details',
      content: (
        <div className="space-y-6">
          {/* Avatar section */}
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
                {initials}
              </div>
              <button className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera className="size-5 text-white" />
              </button>
            </div>
            <div>
              <p className="font-semibold text-lg">{name || 'Student'}</p>
              <p className="text-sm text-muted-foreground">{email}</p>
              <Badge className="mt-1 bg-primary/10 text-primary border-primary/20 text-xs">
                Free Plan
              </Badge>
            </div>
          </div>

          {/* Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Full Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Email</label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" type="email" />
            </div>
          </div>

          <Button onClick={handleSaveProfile} className="gap-2">
            <Save className="size-4" />
            Save Changes
          </Button>
        </div>
      ),
    },
    {
      id: 'notifications',
      icon: Bell,
      title: 'Notifications',
      description: 'Control how and when you receive alerts',
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Push Notifications</p>
              <p className="text-xs text-muted-foreground">Receive alerts for study reminders and progress updates</p>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Study Reminders</p>
              <p className="text-xs text-muted-foreground">Get daily reminders based on your study plan schedule</p>
            </div>
            <Switch checked={studyReminders} onCheckedChange={setStudyReminders} />
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Auto-Save Progress</p>
              <p className="text-xs text-muted-foreground">Automatically save your chat history and study progress</p>
            </div>
            <Switch checked={autoSave} onCheckedChange={setAutoSave} />
          </div>
        </div>
      ),
    },
    {
      id: 'appearance',
      icon: Palette,
      title: 'Appearance',
      description: 'Customize how Mentora AI looks and feels',
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Dark Mode</p>
              <p className="text-xs text-muted-foreground">Toggle between light and dark themes</p>
            </div>
            <Switch checked={darkMode} onCheckedChange={(v) => { setDarkMode(v); toast.info(`Switched to ${v ? 'dark' : 'light'} mode`); }} />
          </div>
          <div>
            <p className="font-medium text-sm mb-3">Language</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {['English', 'Hindi', 'Spanish', 'French', 'Mandarin', 'Japanese'].map((lang) => (
                <button
                  key={lang}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm border transition-colors cursor-pointer',
                    language === lang.toLowerCase()
                      ? 'border-primary bg-primary/10 text-primary font-medium'
                      : 'border-border hover:border-primary/50 text-muted-foreground'
                  )}
                  onClick={() => setLanguage(lang.toLowerCase())}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'security',
      icon: Shield,
      title: 'Security & Privacy',
      description: 'Manage your data and security preferences',
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Two-Factor Authentication</p>
              <p className="text-xs text-muted-foreground">Add an extra layer of security to your account</p>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Key className="size-3.5" />
              Enable
            </Button>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div>
              <p className="font-medium text-sm">Export My Data</p>
              <p className="text-xs text-muted-foreground">Download all your study data and chat history</p>
            </div>
            <Button variant="outline" size="sm">Export</Button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium text-sm text-destructive">Delete Account</p>
              <p className="text-xs text-muted-foreground">Permanently delete your account and all associated data</p>
            </div>
            <Button variant="destructive" size="sm" className="gap-1.5">
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="size-6" />
            Settings
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your account preferences and application settings
          </p>
        </div>

        {/* Settings sections */}
        {settingSections.map((section, i) => (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 sm:p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <section.icon className="size-4 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">{section.title}</h3>
                <p className="text-xs text-muted-foreground">{section.description}</p>
              </div>
            </div>
            {section.content}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
