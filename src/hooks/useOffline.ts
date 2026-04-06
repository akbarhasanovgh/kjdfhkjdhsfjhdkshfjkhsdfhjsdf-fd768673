import { useState, useEffect, useCallback } from 'react';

const SYNC_QUEUE_KEY = 'edupath-offline-sync-queue';

interface QueuedAction {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}

export function useOfflineSyncQueue() {
  const isOnline = useOnlineStatus();

  const enqueue = useCallback((type: string, payload: Record<string, unknown>) => {
    const queue = getQueue();
    queue.push({
      id: crypto.randomUUID(),
      type,
      payload,
      timestamp: Date.now(),
    });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  }, []);

  const getQueue = (): QueuedAction[] => {
    try {
      return JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  };

  const clearQueue = useCallback(() => {
    localStorage.removeItem(SYNC_QUEUE_KEY);
  }, []);

  const pendingCount = getQueue().length;

  return { isOnline, enqueue, getQueue, clearQueue, pendingCount };
}
