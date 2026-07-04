'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
  BookOpen,
  HelpCircle,
  Key,
} from 'lucide-react';
import { toast } from 'sonner';

export function ProfileDropdown() {
  const { user, logout, setActiveFeature } = useAppStore();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = user.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user.email
    ? user.email[0].toUpperCase()
    : 'U';

  const displayName = user.name || user.email.split('@')[0] || 'User';

  const handleLogout = () => {
    logout();
    setOpen(false);
    toast.success('Logged out successfully');
    // Reload to go back to landing page
    window.location.reload();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Avatar button */}
      <button
        className="flex items-center gap-1.5 rounded-full hover:bg-accent/50 transition-colors px-1.5 py-1"
        onClick={() => setOpen(!open)}
      >
        <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-primary/10 flex items-center justify-center relative">
          <span className="text-[10px] sm:text-xs font-bold text-primary">{initials}</span>
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-mindmap-emerald rounded-full border-2 border-background" />
        </div>
        <ChevronDown className={`size-3 text-muted-foreground transition-transform hidden sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-border/50 bg-background/95 backdrop-blur-xl shadow-xl z-50 overflow-hidden"
          >
            {/* User info */}
            <div className="p-3 border-b border-border/50 bg-accent/20">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-primary">{initials}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>
            </div>

            {/* Menu items */}
            <div className="p-1.5">
              <button
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent/50 transition-colors text-left"
                onClick={() => { setActiveFeature('dashboard'); setOpen(false); }}
              >
                <BookOpen className="size-4 text-muted-foreground" />
                My Dashboard
              </button>
              <button
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent/50 transition-colors text-left"
                onClick={() => { setActiveFeature('settings'); setOpen(false); }}
              >
                <Settings className="size-4 text-muted-foreground" />
                Settings
              </button>
              <button
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent/50 transition-colors text-left"
                onClick={() => { toast.info('API Key management coming soon!'); setOpen(false); }}
              >
                <Key className="size-4 text-muted-foreground" />
                API Keys
              </button>
              <button
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-accent/50 transition-colors text-left"
                onClick={() => { toast.info('Help center coming soon!'); setOpen(false); }}
              >
                <HelpCircle className="size-4 text-muted-foreground" />
                Help & Support
              </button>
            </div>

            {/* Logout */}
            <div className="p-1.5 border-t border-border/50">
              <button
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-destructive/10 transition-colors text-destructive text-left"
                onClick={handleLogout}
              >
                <LogOut className="size-4" />
                Log out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
