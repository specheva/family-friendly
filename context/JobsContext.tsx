import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

export interface Job {
  id: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  date: string;       // ISO date string
  startTime: string;  // ISO datetime string
  endTime: string;    // ISO datetime string
  numKids: number;
  rate: string;
  notes: string;
  status: 'open' | 'filled' | 'cancelled';
  responses: { sitterName: string; sitterPhone: string; interested: boolean }[];
  createdAt: number;
}

interface JobsContextType {
  jobs: Job[];
  isLoading: boolean;
  postJob: (job: Omit<Job, 'id' | 'parentId' | 'parentName' | 'parentPhone' | 'status' | 'responses' | 'createdAt'>) => Promise<void>;
  cancelJob: (jobId: string) => Promise<void>;
  respondToJob: (jobId: string, sitterName: string, sitterPhone: string, interested: boolean) => Promise<void>;
}

const JobsContext = createContext<JobsContextType | null>(null);

const STORAGE_KEYS = {
  JOBS: '@ff_jobs',
  BROADCAST: '@ff_jobs_broadcast',
};

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isParent = user?.role === 'parent';
  const storageKey = user
    ? isParent
      ? `${STORAGE_KEYS.JOBS}_${user.uid}`
      : STORAGE_KEYS.BROADCAST
    : null;

  useEffect(() => {
    if (!storageKey) {
      setJobs([]);
      setIsLoading(false);
      return;
    }
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored) setJobs(JSON.parse(stored));
      } catch {
        // fail silently
      } finally {
        setIsLoading(false);
      }
    })();
  }, [storageKey]);

  const persist = async (updated: Job[]) => {
    setJobs(updated);
    if (!user) return;

    if (isParent) {
      // Save to parent's key and broadcast key
      const parentKey = `${STORAGE_KEYS.JOBS}_${user.uid}`;
      await AsyncStorage.setItem(parentKey, JSON.stringify(updated));

      // Merge into broadcast (all parents' jobs)
      try {
        const existing = await AsyncStorage.getItem(STORAGE_KEYS.BROADCAST);
        const allJobs: Job[] = existing ? JSON.parse(existing) : [];
        // Remove this parent's old jobs and add updated
        const otherJobs = allJobs.filter((j) => j.parentId !== user.uid);
        await AsyncStorage.setItem(
          STORAGE_KEYS.BROADCAST,
          JSON.stringify([...updated, ...otherJobs])
        );
      } catch {
        // fail silently
      }
    } else if (storageKey) {
      await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    }
  };

  const postJob = async (
    jobData: Omit<Job, 'id' | 'parentId' | 'parentName' | 'parentPhone' | 'status' | 'responses' | 'createdAt'>
  ) => {
    if (!user) return;
    const newJob: Job = {
      ...jobData,
      id: Date.now().toString(),
      parentId: user.uid,
      parentName: user.phone, // Will be replaced with real name when profile is richer
      parentPhone: user.phone,
      status: 'open',
      responses: [],
      createdAt: Date.now(),
    };
    await persist([newJob, ...jobs]);
  };

  const cancelJob = async (jobId: string) => {
    const updated = jobs.map((j) =>
      j.id === jobId ? { ...j, status: 'cancelled' as const } : j
    );
    await persist(updated);
  };

  const respondToJob = async (
    jobId: string,
    sitterName: string,
    sitterPhone: string,
    interested: boolean
  ) => {
    const updated = jobs.map((j) => {
      if (j.id !== jobId) return j;
      const filtered = j.responses.filter((r) => r.sitterPhone !== sitterPhone);
      return {
        ...j,
        responses: [...filtered, { sitterName, sitterPhone, interested }],
      };
    });
    await persist(updated);
  };

  return (
    <JobsContext.Provider value={{ jobs, isLoading, postJob, cancelJob, respondToJob }}>
      {children}
    </JobsContext.Provider>
  );
}

export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error('useJobs must be used within JobsProvider');
  return ctx;
}
