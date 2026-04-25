import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

export interface Neighbor {
  id: string;
  name: string;
  phone: string;
  sitterCount: number;
  addedAt: number;
}

interface NeighborsContextType {
  neighbors: Neighbor[];
  isLoading: boolean;
  addNeighbor: (data: Omit<Neighbor, 'id' | 'addedAt'>) => Promise<void>;
  removeNeighbor: (id: string) => Promise<void>;
}

const NeighborsContext = createContext<NeighborsContextType | null>(null);

const STORAGE_KEY = '@ff_neighbors';

export function NeighborsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [neighbors, setNeighbors] = useState<Neighbor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const storageKey = user ? `${STORAGE_KEY}_${user.uid}` : null;

  useEffect(() => {
    if (!storageKey) {
      setNeighbors([]);
      setIsLoading(false);
      return;
    }
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored) setNeighbors(JSON.parse(stored));
      } catch {} finally {
        setIsLoading(false);
      }
    })();
  }, [storageKey]);

  const persist = async (updated: Neighbor[]) => {
    setNeighbors(updated);
    if (storageKey) {
      await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    }
  };

  const addNeighbor = async (data: Omit<Neighbor, 'id' | 'addedAt'>) => {
    const entry: Neighbor = { ...data, id: Date.now().toString(), addedAt: Date.now() };
    await persist([entry, ...neighbors]);
  };

  const removeNeighbor = async (id: string) => {
    await persist(neighbors.filter((n) => n.id !== id));
  };

  return (
    <NeighborsContext.Provider value={{ neighbors, isLoading, addNeighbor, removeNeighbor }}>
      {children}
    </NeighborsContext.Provider>
  );
}

export function useNeighbors() {
  const ctx = useContext(NeighborsContext);
  if (!ctx) throw new Error('useNeighbors must be used within NeighborsProvider');
  return ctx;
}
