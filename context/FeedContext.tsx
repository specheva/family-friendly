import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

export type FeedEventType =
  | 'sitter_added'
  | 'job_posted'
  | 'job_filled'
  | 'neighbor_joined'
  | 'roster_shared';

export interface FeedEvent {
  id: string;
  type: FeedEventType;
  actorName: string;
  actorPhone: string;
  detail: string;
  timestamp: number;
}

interface FeedContextType {
  events: FeedEvent[];
  addEvent: (event: Omit<FeedEvent, 'id' | 'timestamp'>) => Promise<void>;
}

const FeedContext = createContext<FeedContextType | null>(null);

const STORAGE_KEY = '@ff_feed';

export function FeedProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [events, setEvents] = useState<FeedEvent[]>([]);

  // Feed is shared across all users on this device (simulates a community feed)
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setEvents(JSON.parse(stored));
      } catch {}
    })();
  }, []);

  const persist = async (updated: FeedEvent[]) => {
    // Keep last 50 events
    const trimmed = updated.slice(0, 50);
    setEvents(trimmed);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  };

  const addEvent = async (event: Omit<FeedEvent, 'id' | 'timestamp'>) => {
    const newEvent: FeedEvent = {
      ...event,
      id: Date.now().toString(),
      timestamp: Date.now(),
    };
    await persist([newEvent, ...events]);
  };

  return (
    <FeedContext.Provider value={{ events, addEvent }}>
      {children}
    </FeedContext.Provider>
  );
}

export function useFeed() {
  const ctx = useContext(FeedContext);
  if (!ctx) throw new Error('useFeed must be used within FeedProvider');
  return ctx;
}
