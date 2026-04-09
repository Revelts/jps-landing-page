'use client';

import { useState } from 'react';
import { MapPin, Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SocialDetailModal } from './SocialDetailModal';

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
}

interface SocialCardProps {
  social: Social;
  currentUser?: { id: number; name: string; role: string } | null;
  onDelete: (id: number) => void;
}

function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

function formatTime(time: string): string {
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
}

export function SocialCard({ social, currentUser, onDelete }: SocialCardProps) {
  const [detailOpen, setDetailOpen] = useState(false);
  const spotsLeft = social.totalSpots - social.approvedCount;
  const isFull = spotsLeft <= 0;

  return (
    <>
      <button
        onClick={() => setDetailOpen(true)}
        className={cn(
          'group relative w-full text-left overflow-hidden rounded-2xl',
          'border border-secondary/15 hover:border-secondary/40',
          'bg-surface/30 hover:bg-surface/50',
          'transition-all duration-300 hover:shadow-glow hover:-translate-y-0.5 active:scale-[0.98]',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50'
        )}
      >
        {/* Image */}
        <div className="relative h-36 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={social.bookingProofUrl}
            alt={social.venue}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary/90 via-bg-primary/10 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Price badge */}
          <div className="absolute top-2.5 right-2.5">
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[11px] font-bold backdrop-blur-sm',
                social.price === 0
                  ? 'bg-green-500/80 text-white'
                  : 'bg-secondary/90 text-bg-primary'
              )}
            >
              {formatPrice(social.price)}
            </span>
          </div>

          {/* Spots badge */}
          <div className="absolute top-2.5 left-2.5">
            <span
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-sm text-[11px] font-semibold',
                isFull ? 'bg-red-500/70 text-white' : 'bg-black/50 text-white'
              )}
            >
              <Users className="w-2.5 h-2.5" />
              {social.approvedCount}/{social.totalSpots} Spots
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="px-3.5 py-3">
          <h3 className="font-black text-text-primary text-sm uppercase tracking-wide leading-tight group-hover:text-secondary transition-colors truncate mb-1">
            {social.venue}
          </h3>
          <p className="text-[11px] text-text-tertiary truncate mb-2">
            by{' '}
            <span className="text-secondary font-semibold">{social.hostName || 'Anonymous'}</span>
          </p>

          <div className="flex items-center gap-3 text-[11px] text-text-tertiary">
            <span className="flex items-center gap-1">
              <MapPin className="w-2.5 h-2.5 text-secondary flex-shrink-0" />
              <span className="truncate max-w-[90px]">{social.location}</span>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 text-secondary flex-shrink-0" />
              {formatTime(social.eventTime)}
            </span>
          </div>
        </div>

        {/* Bottom accent line */}
        <div className="h-0.5 w-0 group-hover:w-full bg-gradient-to-r from-secondary to-accent transition-all duration-500 rounded-full" />
      </button>

      {detailOpen && (
        <SocialDetailModal
          social={social}
          currentUser={currentUser}
          onClose={() => setDetailOpen(false)}
          onDelete={(id) => {
            onDelete(id);
            setDetailOpen(false);
          }}
        />
      )}
    </>
  );
}
