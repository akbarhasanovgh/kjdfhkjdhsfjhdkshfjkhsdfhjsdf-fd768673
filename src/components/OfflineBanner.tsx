import { useOnlineStatus } from '@/hooks/useOffline';
import { WifiOff, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const [showReconnected, setShowReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
    } else if (wasOffline) {
      setShowReconnected(true);
      const t = setTimeout(() => {
        setShowReconnected(false);
        setWasOffline(false);
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !showReconnected) return null;

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold uppercase tracking-wide transition-all ${
        isOnline
          ? 'bg-green-600 text-white'
          : 'bg-destructive text-destructive-foreground'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="h-4 w-4" />
          <span>Internet qayta ulandi</span>
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4" />
          <span>Oflayn rejim — ma'lumotlar mahalliy saqlanmoqda</span>
        </>
      )}
    </div>
  );
}
