'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Users, AlertCircle, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { SocialCard } from './SocialCard';

interface Social {
  id: number;
  venue: string;
  location: string;
  eventDate: string;
  eventTime: string;
  totalSpots: number;
  approvedCount: number;
  price: number;
  description: string | null;
  bookingProofUrl: string;
  createdBy: number;
  hostName: string;
  createdAt: string;
}

// Build a list of the next N days starting from today
function buildDateRange(days = 30): string[] {
  const dates: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

interface DateLabel {
  iso: string; // YYYY-MM-DD
  day: string; // e.g. "Mon"
  num: string; // e.g. "14"
  month: string; // e.g. "Apr"
  isToday: boolean;
}

function buildDateLabels(dates: string[]): DateLabel[] {
  const today = new Date().toISOString().split('T')[0];
  return dates.map((iso) => {
    const d = new Date(iso + 'T00:00:00');
    return {
      iso,
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: d.toLocaleDateString('en-US', { day: 'numeric' }),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      isToday: iso === today,
    };
  });
}

function formatSelectedDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  if (iso === today) return 'Today';
  if (iso === tomorrowStr) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function SocialList() {
  const { user } = useAuth();
  const [socials, setSocials] = useState<Social[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dates = useMemo(() => buildDateRange(30), []);
  const dateLabels = useMemo(() => buildDateLabels(dates), [dates]);
  const [selectedDate, setSelectedDate] = useState<string>(dates[0]);

  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch('/api/socials');
        const data = await res.json();
        if (data.success) setSocials(data.data || []);
        else setError(data.message || 'Failed to load socials');
      } catch {
        setError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDelete = (id: number) => {
    setSocials((prev) => prev.filter((s) => s.id !== id));
  };

  // Group by date
  const byDate = useMemo(() => {
    const map: Record<string, Social[]> = {};
    for (const s of socials) {
      if (!map[s.eventDate]) map[s.eventDate] = [];
      map[s.eventDate].push(s);
    }
    return map;
  }, [socials]);

  // Dates that have meets
  const datesWithMeets = useMemo(() => new Set(Object.keys(byDate)), [byDate]);

  const meetsForSelected = byDate[selectedDate] ?? [];

  // Scroll selected date chip into center
  useEffect(() => {
    if (!stripRef.current) return;
    const idx = dates.indexOf(selectedDate);
    const chip = stripRef.current.children[idx] as HTMLElement | undefined;
    if (chip) {
      chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedDate, dates]);

  const scrollStrip = (dir: 'left' | 'right') => {
    if (!stripRef.current) return;
    stripRef.current.scrollBy({ left: dir === 'left' ? -160 : 160, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen relative overflow-hidden py-10 sm:py-14">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-bg-primary via-bg-secondary to-bg-primary" />
      <div className="absolute inset-0 bg-gradient-to-tr from-secondary/4 via-transparent to-accent/4" />

      <Container size="sm" className="relative z-10 max-w-2xl">
        {/* Header */}
        <div className="text-center mb-7 px-4">
          <h1 className="text-3xl sm:text-4xl font-black gradient-text leading-tight mb-1.5">
            Social Meets
          </h1>
          <p className="text-sm text-text-secondary max-w-xs mx-auto">
            Find a table or host your own
          </p>
          <div className="mt-4">
            {user ? (
              <Link
                href="/social/new"
                className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-gradient-to-r from-secondary to-accent text-bg-primary font-bold text-xs hover:shadow-glow transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                Host a Meet
              </Link>
            ) : (
              <Link
                href="/login?redirect=/social/new"
                className="inline-flex items-center gap-2 py-2 px-4 rounded-full border border-secondary/50 text-secondary font-semibold text-xs hover:bg-secondary/10 transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                Login to Host
              </Link>
            )}
          </div>
        </div>

        {/* Date Strip */}
        <div className="relative mb-6 px-1">
          {/* Left arrow */}
          <button
            onClick={() => scrollStrip('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-bg-primary/80 backdrop-blur-sm border border-secondary/15 text-text-tertiary hover:text-secondary transition-colors"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Right arrow */}
          <button
            onClick={() => scrollStrip('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-bg-primary/80 backdrop-blur-sm border border-secondary/15 text-text-tertiary hover:text-secondary transition-colors"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Scrollable strip */}
          <div
            ref={stripRef}
            className="flex gap-2 overflow-x-auto scrollbar-none px-7 scroll-smooth"
            style={{ scrollbarWidth: 'none' }}
          >
            {dateLabels.map((dl) => {
              const hasMeet = datesWithMeets.has(dl.iso);
              const isSelected = selectedDate === dl.iso;
              return (
                <button
                  key={dl.iso}
                  onClick={() => setSelectedDate(dl.iso)}
                  className={cn(
                    'flex-shrink-0 flex flex-col items-center gap-0.5 px-3 py-2.5 rounded-xl transition-all duration-200 min-w-[52px]',
                    isSelected
                      ? 'bg-gradient-to-b from-secondary to-accent text-bg-primary shadow-glow'
                      : 'bg-surface/30 border border-secondary/10 text-text-secondary hover:border-secondary/30 hover:bg-surface/50'
                  )}
                >
                  <span
                    className={cn(
                      'text-[10px] font-semibold uppercase',
                      isSelected ? 'opacity-80' : 'text-text-tertiary'
                    )}
                  >
                    {dl.isToday ? 'Today' : dl.day}
                  </span>
                  <span
                    className={cn(
                      'text-lg font-black leading-none',
                      isSelected ? '' : 'text-text-primary'
                    )}
                  >
                    {dl.num}
                  </span>
                  <span
                    className={cn('text-[10px]', isSelected ? 'opacity-70' : 'text-text-tertiary')}
                  >
                    {dl.month}
                  </span>
                  {/* Dot indicator */}
                  {hasMeet && !isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-0.5" />
                  )}
                  {!hasMeet && <span className="w-1.5 h-1.5 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected date label */}
        <div className="px-1 mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-text-primary">
            {formatSelectedDate(selectedDate)}
          </h2>
          <span className="text-xs text-text-tertiary">
            {meetsForSelected.length > 0
              ? `${meetsForSelected.length} meet${meetsForSelected.length !== 1 ? 's' : ''}`
              : 'No meets'}
          </span>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin mb-3" />
            <p className="text-text-secondary text-sm">Loading...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center rounded-2xl border border-red-500/20 bg-red-500/5">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-sm text-text-secondary">{error}</p>
          </div>
        ) : meetsForSelected.length === 0 ? (
          <div className="text-center py-14 px-4">
            <div className="w-12 h-12 rounded-full bg-secondary/8 border border-secondary/15 flex items-center justify-center mx-auto mb-3">
              <Users className="w-5 h-5 text-secondary opacity-50" />
            </div>
            <p className="font-semibold text-text-primary text-sm mb-1">No meets on this day</p>
            <p className="text-xs text-text-tertiary mb-5">Pick another date or host one!</p>
            {user ? (
              <Link
                href="/social/new"
                className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-gradient-to-r from-secondary to-accent text-bg-primary font-bold text-xs hover:shadow-glow transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                Host a Meet
              </Link>
            ) : (
              <Link
                href="/login?redirect=/social/new"
                className="inline-flex items-center gap-2 py-2 px-4 rounded-full border border-secondary/50 text-secondary font-semibold text-xs hover:bg-secondary/10 transition-all active:scale-95"
              >
                Login to Host
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {meetsForSelected.map((social) => (
              <SocialCard
                key={social.id}
                social={social}
                currentUser={user}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
