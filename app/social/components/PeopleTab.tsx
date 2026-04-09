'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface JoinRequest {
  id: number;
  userId: number;
  userName: string;
  status: 'pending' | 'approved' | 'rejected';
  message: string | null;
  createdAt: string;
}

interface PeopleTabProps {
  socialId: number;
  currentUserId: number;
  isHost: boolean;
}

const STATUS_STYLES: Record<string, string> = {
  approved: 'bg-green-500/15 text-green-400 border-green-500/20',
  pending: 'bg-secondary/15 text-secondary border-secondary/20',
  rejected: 'bg-red-500/15 text-red-400 border-red-500/20',
};

const STATUS_LABELS: Record<string, string> = {
  approved: 'Approved',
  pending: 'Pending',
  rejected: 'Rejected',
};

export function PeopleTab({ socialId, currentUserId, isHost }: PeopleTabProps) {
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const fetchJoins = async () => {
    try {
      const res = await fetch(`/api/socials/${socialId}/joins`);
      const data = await res.json();
      if (data.success) setRequests(data.data);
    } catch {
      /* handled silently */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJoins();
  }, [socialId]);

  const handleAction = async (joinId: number, status: 'approved' | 'rejected') => {
    setActionLoading(joinId);
    try {
      const res = await fetch(`/api/socials/${socialId}/joins/${joinId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests((prev) => prev.map((r) => (r.id === joinId ? { ...r, status } : r)));
      }
    } catch {
      /* handled silently */
    } finally {
      setActionLoading(null);
    }
  };

  const approved = requests.filter((r) => r.status === 'approved');
  const pending = requests.filter((r) => r.status === 'pending');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="w-8 h-8 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin" />
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-10 px-4">
        <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-3">
          <Users className="w-5 h-5 text-secondary opacity-50" />
        </div>
        <p className="text-text-tertiary text-sm">No one has joined yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 py-1">
      {/* Pending — host only */}
      {isHost && pending.length > 0 && (
        <section>
          <p className="text-xs uppercase tracking-wider font-semibold text-text-tertiary mb-3 px-1">
            Pending Requests ({pending.length})
          </p>
          <div className="space-y-2">
            {pending.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 p-3 rounded-xl border border-secondary/10 bg-surface/30"
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary/40 to-accent/30 flex items-center justify-center flex-shrink-0">
                  <span className="text-bg-primary font-bold text-sm">
                    {r.userName[0].toUpperCase()}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-text-primary text-sm truncate">{r.userName}</p>
                  {r.message && (
                    <p className="text-xs text-text-tertiary truncate mt-0.5">"{r.message}"</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleAction(r.id, 'approved')}
                    disabled={actionLoading === r.id}
                    className="p-1.5 rounded-full bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors disabled:opacity-50"
                    title="Approve"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleAction(r.id, 'rejected')}
                    disabled={actionLoading === r.id}
                    className="p-1.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors disabled:opacity-50"
                    title="Reject"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Approved */}
      {approved.length > 0 && (
        <section>
          <p className="text-xs uppercase tracking-wider font-semibold text-text-tertiary mb-3 px-1">
            Going ({approved.length})
          </p>
          <div className="space-y-2">
            {approved.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 p-3 rounded-xl border border-green-500/10 bg-green-500/5"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center flex-shrink-0">
                  <span className="text-bg-primary font-bold text-sm">
                    {r.userName[0].toUpperCase()}
                  </span>
                </div>
                <p className="font-semibold text-text-primary text-sm flex-1 truncate">
                  {r.userName}
                </p>
                {r.userId === currentUserId && (
                  <span className="text-[10px] text-secondary font-semibold uppercase tracking-wide">
                    You
                  </span>
                )}
                <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* All requests with status — host only */}
      {isHost && requests.filter((r) => r.status === 'rejected').length > 0 && (
        <section>
          <p className="text-xs uppercase tracking-wider font-semibold text-text-tertiary mb-3 px-1">
            Rejected
          </p>
          <div className="space-y-2">
            {requests
              .filter((r) => r.status === 'rejected')
              .map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-red-500/10 bg-red-500/5 opacity-60"
                >
                  <div className="w-9 h-9 rounded-full bg-surface flex items-center justify-center flex-shrink-0">
                    <span className="text-text-tertiary font-bold text-sm">
                      {r.userName[0].toUpperCase()}
                    </span>
                  </div>
                  <p className="font-semibold text-text-secondary text-sm flex-1 truncate">
                    {r.userName}
                  </p>
                  <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
