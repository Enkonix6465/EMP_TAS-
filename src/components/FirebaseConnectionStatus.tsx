import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { checkFirebaseConnection } from '../lib/firebase';

const FirebaseConnectionStatus: React.FC = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    let mounted = true;
    let checkInterval: NodeJS.Timeout;

    const checkConnection = async () => {
      try {
        const connected = await checkFirebaseConnection();
        if (mounted) {
          setIsConnected(connected);
          setShowStatus(!connected); // Only show when disconnected
        }
      } catch (error) {
        if (mounted) {
          setIsConnected(false);
          setShowStatus(true);
        }
      }
    };

    // Check immediately
    checkConnection();

    // Check every 30 seconds
    checkInterval = setInterval(checkConnection, 30000);

    // Check when online/offline
    const handleOnline = () => checkConnection();
    const handleOffline = () => {
      if (mounted) {
        setIsConnected(false);
        setShowStatus(true);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      mounted = false;
      clearInterval(checkInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!showStatus || isConnected === null) {
    return null;
  }

  return (
    <AnimatePresence>
      {showStatus && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 right-4 z-50"
        >
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg shadow-lg backdrop-blur-sm border ${
            isConnected 
              ? 'bg-green-100/90 dark:bg-green-900/90 border-green-300 dark:border-green-600 text-green-800 dark:text-green-200'
              : 'bg-red-100/90 dark:bg-red-900/90 border-red-300 dark:border-red-600 text-red-800 dark:text-red-200'
          }`}>
            {isConnected ? (
              <>
                <Wifi className="w-4 h-4" />
                <span className="text-sm font-medium">Connected</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span className="text-sm font-medium">Offline Mode</span>
                <AlertTriangle className="w-4 h-4" />
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FirebaseConnectionStatus;
