import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

export interface Sitter {
  id: string;
  name: string;
  phone: string;
  note: string;
  addedAt: number;
}

interface RosterContextType {
  sitters: Sitter[];
  isLoading: boolean;
  addSitter: (sitter: Omit<Sitter, 'id' | 'addedAt'>) => Promise<void>;
  removeSitter: (id: string) => Promise<void>;
}

const RosterContext = createContext<RosterContextType | null>(null);

const STORAGE_KEY = '@ff_roster';

export function RosterProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [sitters, setSitters] = useState<Sitter[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const storageKey = user ? `${STORAGE_KEY}_${user.uid}` : null;

  // Load roster on mount / user change
  useEffect(() => {
    if (!storageKey) {
      setSitters([]);
      setIsLoading(false);
      return;
    }
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored) setSitters(JSON.parse(stored));
      } catch {
        // fail silently
      } finally {
        setIsLoading(false);
      }
    })();
  }, [storageKey]);

  const persist = async (updated: Sitter[]) => {
    setSitters(updated);
    if (storageKey) {
      await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    }
  };

  const addSitter = async (data: Omit<Sitter, 'id' | 'addedAt'>) => {
    const newSitter: Sitter = {
      ...data,
      id: Date.now().toString(),
      addedAt: Date.now(),
    };
    await persist([newSitter, ...sitters]);
  };

  const removeSitter = async (id: string) => {
    await persist(sitters.filter((s) => s.id !== id));
  };

  return (
    <RosterContext.Provider value={{ sitters, isLoading, addSitter, removeSitter }}>
      {children}
    </RosterContext.Provider>
  );
}

export function useRoster() {
  const ctx = useContext(RosterContext);
  if (!ctx) throw new Error('useRoster must be used within RosterProvider');
  return ctx;
}
