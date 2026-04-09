'use client';

import { useState, useEffect } from 'react';
import { X, MapPin, Clock, Users, Banknote, ArrowLeft, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PeopleTab } from './PeopleTab';
import { ChatTab } from './ChatTab';

interface Social {
  id: number;
  venue: string;
  location: string;
  eventDate: string;
  eventTime: string;
  totalSpots: number;
  approvedCount?: number;
  price: number;
  description: string | null;
  bookingProofUrl: string;
  createdBy: number;
  hostName: string;
}

interface SocialDetailModalProps {
  social: Social;
  currentUser?: { id: number; name: string; role: string } | null;
  onClose: () => void;
  onDelete?: (id: number) => void;
}

type Tab = 'details' | 'people' | 'chat';
type JoinStatus = 'none' | 'pending' | 'approved' | 'rejected';

function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

function formatDateDisplay(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(time: string): string {
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${m} ${ampm}`;
}

export function SocialDetailModal({
  social,
  currentUser,
  onClose,
  onDelete,
}: SocialDetailModalProps) {
  const [tab, setTab] = useState<Tab>('details');
  const [joinStatus, setJoinStatus] = useState<JoinStatus>('none');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinChecked, setJoinChecked] = useState(false);
  const [approvedCount, setApprovedCount] = useState(social.approvedCount ?? 0);

  const isHost = currentUser?.id === social.createdBy;
  const canDelete = isHost || currentUser?.role === 'Admin';
  const isApproved = isHost || joinStatus === 'approved';

  // Lock scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // Fetch current user's join status
  useEffect(() => {
    if (!currentUser || isHost) {
      setJoinChecked(true);
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/socials/${social.id}/joins`);
        const data = await res.json();
        if (data.success) {
          const myJoin = data.data.find((r: any) => r.userId === currentUser.id);
          setJoinStatus(myJoin ? myJoin.status : 'none');
          setApprovedCount(data.data.filter((r: any) => r.status === 'approved').length);
        }
      } catch {
        /* noop */
      } finally {
        setJoinChecked(true);
      }
    })();
  }, [social.id, currentUser, isHost]);

  const handleJoin = async () => {
    if (!currentUser) {
      window.location.href = `/login?redirect=/social`;
      return;
    }
    setJoinLoading(true);
    try {
      if (joinStatus === 'none' || joinStatus === 'rejected') {
        const res = await fetch(`/api/socials/${social.id}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (data.success) setJoinStatus(data.data.status);
      } else if (joinStatus === 'pending') {
        const res = await fetch(`/api/socials/${social.id}/join`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) setJoinStatus('none');
      }
    } catch {
      /* noop */
    } finally {
      setJoinLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this social meet?')) return;
    try {
      const res = await fetch(`/api/socials/${social.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success && onDelete) {
        onDelete(social.id);
        onClose();
      }
    } catch {
      /* noop */
    }
  };

  const spotsLeft = social.totalSpots - approvedCount;
  const spotsPercent = Math.max(5, (spotsLeft / social.totalSpots) * 100);

  const TABS: { key: Tab; label: string }[] = [
    { key: 'details', label: 'Details' },
    { key: 'people', label: 'People' },
    { key: 'chat', label: 'Chat' },
  ];

  // Join button config
  const joinBtn = (() => {
    if (!currentUser)
      return {
        label: 'Login to Join',
        style: 'border border-secondary/50 text-secondary',
        disabled: false,
      };
    if (isHost) return null;
    if (!joinChecked)
      return { label: '...', style: 'bg-surface/50 text-text-tertiary', disabled: true };
    if (joinStatus === 'approved')
      return {
        label: '✓ Joined',
        style: 'bg-green-500/20 text-green-400 border border-green-500/30',
        disabled: true,
      };
    if (joinStatus === 'pending')
      return {
        label: 'Requested',
        style: 'bg-secondary/15 text-secondary border border-secondary/30',
        disabled: false,
      };
    return {
      label: 'Join Meet',
      style: 'bg-gradient-to-r from-secondary to-accent text-bg-primary hover:shadow-glow',
      disabled: false,
    };
  })();

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" onClick={onClose} />

      {/* Sheet */}
      <div
        className={cn(
          'fixed z-50 bg-bg-primary flex flex-col',
          'bottom-0 left-0 right-0 rounded-t-2xl max-h-[92dvh]',
          'md:bottom-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2',
          'md:w-full md:max-w-lg md:rounded-2xl md:max-h-[88dvh]'
        )}
      >
        {/* Scrollable area */}
        <div className="overflow-y-auto flex-1">
          {/* Hero */}
          <div className="relative h-52 sm:h-60 overflow-hidden rounded-t-2xl flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={social.bookingProofUrl}
              alt={social.venue}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-bg-primary" />
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 to-accent/5" />

            <button
              onClick={onClose}
              className="absolute top-4 left-4 p-2 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {canDelete && (
              <button
                onClick={handleDelete}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/40 backdrop-blur-sm text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Content */}
          <div className="px-5 pt-3 pb-2">
            {/* Host */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center flex-shrink-0 ring-2 ring-bg-primary">
                <span className="text-bg-primary font-bold text-xs">
                  {(social.hostName || 'A')[0].toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Hosted by</p>
                <p className="font-bold text-text-primary text-sm">
                  {social.hostName || 'Anonymous'}
                </p>
              </div>
            </div>

            {/* Venue + Price */}
            <div className="flex items-start justify-between gap-3 mb-1">
              <h2 className="text-2xl sm:text-3xl font-black text-text-primary uppercase leading-tight tracking-wide">
                {social.venue}
              </h2>
              <span
                className={cn(
                  'text-xl font-black flex-shrink-0',
                  social.price === 0 ? 'text-green-400' : 'text-secondary'
                )}
              >
                {formatPrice(social.price)}
              </span>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-secondary/15 mt-4 mb-5">
              {TABS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={cn(
                    'flex-1 py-2.5 text-sm font-semibold transition-colors relative',
                    tab === key ? 'text-secondary' : 'text-text-tertiary hover:text-text-secondary'
                  )}
                >
                  {label}
                  {tab === key && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-secondary to-accent rounded-full" />
                  )}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {tab === 'details' && (
              <div className="space-y-5">
                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-surface/40 border border-secondary/10 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <MapPin className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-text-tertiary">
                        Location
                      </span>
                    </div>
                    <p className="font-bold text-text-primary text-sm leading-snug">
                      {social.location}
                    </p>
                  </div>

                  <div className="bg-surface/40 border border-secondary/10 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Clock className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-text-tertiary">
                        Date & Time
                      </span>
                    </div>
                    <p className="font-bold text-text-primary text-sm">
                      {formatDateDisplay(social.eventDate)}
                    </p>
                    <p className="text-text-secondary text-sm">{formatTime(social.eventTime)}</p>
                  </div>

                  <div className="bg-surface/40 border border-secondary/10 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Users className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-text-tertiary">
                        Spots
                      </span>
                    </div>
                    <p className="font-bold text-text-primary text-sm">
                      {spotsLeft} of {social.totalSpots} left
                    </p>
                    <div className="mt-2 h-1.5 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-secondary to-accent"
                        style={{ width: `${spotsPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-surface/40 border border-secondary/10 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Banknote className="w-3.5 h-3.5 text-secondary" />
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-text-tertiary">
                        Price / person
                      </span>
                    </div>
                    <p
                      className={cn(
                        'font-black text-base',
                        social.price === 0 ? 'text-green-400' : 'text-secondary'
                      )}
                    >
                      {formatPrice(social.price)}
                    </p>
                  </div>
                </div>

                {/* Booking Proof */}
                <div>
                  <p className="font-bold text-text-primary mb-2 text-sm">Booking Proof</p>
                  <details className="group">
                    <summary className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full border border-secondary/30 text-text-primary text-xs font-medium hover:border-secondary/60 hover:bg-secondary/5 transition-all select-none list-none">
                      <span className="group-open:hidden">Tap to view booking proof</span>
                      <span className="hidden group-open:inline">Hide booking proof</span>
                    </summary>
                    <div className="mt-3 rounded-xl overflow-hidden border border-secondary/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={social.bookingProofUrl}
                        alt="Booking proof"
                        className="w-full object-cover max-h-64"
                      />
                    </div>
                  </details>
                </div>

                {/* Description */}
                {social.description && (
                  <div>
                    <p className="font-bold text-text-primary mb-2 text-sm">About this meet</p>
                    <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                      {social.description}
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === 'people' && currentUser && (
              <PeopleTab socialId={social.id} currentUserId={currentUser.id} isHost={isHost} />
            )}

            {tab === 'people' && !currentUser && (
              <div className="text-center py-8 text-text-tertiary text-sm">
                Login to see who's going
              </div>
            )}

            {tab === 'chat' && currentUser && (
              <ChatTab
                socialId={social.id}
                currentUserId={currentUser.id}
                currentUserName={currentUser.name}
                isAllowed={isApproved}
              />
            )}

            {tab === 'chat' && !currentUser && (
              <div className="text-center py-8 text-text-tertiary text-sm">
                Login to access chat
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div className="border-t border-secondary/10 bg-bg-primary/95 backdrop-blur-sm px-5 py-4 flex items-center justify-between gap-4 flex-shrink-0">
          <div>
            <p className="text-xs text-text-tertiary">{spotsLeft} spots left</p>
            <p
              className={cn(
                'font-black text-lg',
                social.price === 0 ? 'text-green-400' : 'text-secondary'
              )}
            >
              {formatPrice(social.price)}
            </p>
          </div>

          {joinBtn && (
            <button
              onClick={handleJoin}
              disabled={joinBtn.disabled || joinLoading}
              className={cn(
                'px-5 py-2.5 rounded-full font-bold text-sm transition-all active:scale-95 disabled:cursor-default',
                joinBtn.style
              )}
            >
              {joinLoading ? (
                <span className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  <span>Loading</span>
                </span>
              ) : (
                joinBtn.label
              )}
            </button>
          )}

          {isHost && (
            <span className="px-4 py-2 rounded-full text-xs font-semibold bg-secondary/15 text-secondary border border-secondary/20">
              Your Meet
            </span>
          )}
        </div>
      </div>
    </>
  );
}
