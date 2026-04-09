'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: number;
  userId: number;
  userName: string;
  message: string;
  createdAt: string;
}

interface ChatTabProps {
  socialId: number;
  currentUserId: number;
  currentUserName: string;
  isAllowed: boolean; // host or approved member
}

function formatTime(ts: string): string {
  return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

const POLL_INTERVAL = 5000;

export function ChatTab({ socialId, currentUserId, currentUserName, isAllowed }: ChatTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const lastIdRef = useRef<number>(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const fetchMessages = useCallback(
    async (initial = false) => {
      if (!isAllowed) return;
      try {
        const url = initial
          ? `/api/socials/${socialId}/chat`
          : `/api/socials/${socialId}/chat?after=${lastIdRef.current}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.success && data.data.length > 0) {
          setMessages((prev) => {
            const newMsgs = initial ? data.data : [...prev, ...data.data];
            if (data.data.length > 0) {
              lastIdRef.current = data.data[data.data.length - 1].id;
            }
            return newMsgs;
          });
          setTimeout(scrollToBottom, 50);
        }
      } catch {
        /* handled silently */
      } finally {
        if (initial) setLoading(false);
      }
    },
    [socialId, isAllowed, scrollToBottom]
  );

  // Initial load
  useEffect(() => {
    if (!isAllowed) {
      setLoading(false);
      return;
    }
    fetchMessages(true);
  }, [isAllowed, fetchMessages]);

  // Poll for new messages
  useEffect(() => {
    if (!isAllowed) return;
    pollRef.current = setInterval(() => fetchMessages(false), POLL_INTERVAL);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [isAllowed, fetchMessages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || sending) return;

    setSending(true);
    setInput('');

    // Optimistic update
    const optimistic: ChatMessage = {
      id: Date.now(), // temp
      userId: currentUserId,
      userName: currentUserName,
      message: msg,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setTimeout(scrollToBottom, 50);

    try {
      const res = await fetch(`/api/socials/${socialId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      });
      const data = await res.json();
      if (data.success) {
        // Replace optimistic with real message
        setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? data.data : m)));
        lastIdRef.current = data.data.id;
      } else {
        // Rollback
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
        setInput(msg);
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setInput(msg);
    } finally {
      setSending(false);
    }
  };

  if (!isAllowed) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-3">
          <Lock className="w-5 h-5 text-secondary opacity-60" />
        </div>
        <p className="font-semibold text-text-primary text-sm mb-1">Chat is locked</p>
        <p className="text-text-tertiary text-xs">
          Only approved members can view and send messages
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[340px]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-2">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-6 h-6 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-text-tertiary text-sm">No messages yet. Say hello!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.userId === currentUserId;
            return (
              <div
                key={msg.id}
                className={cn('flex gap-2.5', isMe ? 'flex-row-reverse' : 'flex-row')}
              >
                {/* Avatar */}
                {!isMe && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-secondary/40 to-accent/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-bg-primary font-bold text-[10px]">
                      {msg.userName[0].toUpperCase()}
                    </span>
                  </div>
                )}

                <div
                  className={cn(
                    'max-w-[72%]',
                    isMe ? 'items-end' : 'items-start',
                    'flex flex-col gap-0.5'
                  )}
                >
                  {!isMe && (
                    <span className="text-[10px] text-text-tertiary font-medium px-1">
                      {msg.userName}
                    </span>
                  )}
                  <div
                    className={cn(
                      'px-3.5 py-2 rounded-2xl text-sm leading-relaxed',
                      isMe
                        ? 'bg-gradient-to-br from-secondary to-accent text-bg-primary rounded-tr-sm'
                        : 'bg-surface/60 border border-secondary/10 text-text-primary rounded-tl-sm'
                    )}
                  >
                    {msg.message}
                  </div>
                  <span className="text-[10px] text-text-tertiary px-1">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={sendMessage}
        className="flex items-center gap-2 mt-3 border-t border-secondary/10 pt-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          maxLength={1000}
          className="flex-1 px-3.5 py-2.5 rounded-full bg-surface/50 border border-secondary/20 text-text-primary placeholder-text-tertiary text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40 transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="p-2.5 rounded-full bg-gradient-to-br from-secondary to-accent text-bg-primary disabled:opacity-40 hover:shadow-glow transition-all active:scale-95 flex-shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
