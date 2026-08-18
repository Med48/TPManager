import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/authStore';

const SessionManager: React.FC = () => {
  const { token, refreshTokens, logout, isAuthenticated } = useAuthStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      // Clear any existing interval if not authenticated
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Function to check token expiration and refresh if needed
    const checkAndRefreshToken = async () => {
      try {
        // Decode the JWT token to check expiration
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expirationTime = payload.exp * 1000; // Convert to milliseconds
        const currentTime = Date.now();
        const timeUntilExpiry = expirationTime - currentTime;

        // If token expires in less than 30 minutes, refresh it
        if (timeUntilExpiry < 30 * 60 * 1000) {
          console.log('SessionManager: Token expiring soon, refreshing...');
          await refreshTokens();
          console.log('SessionManager: Token refreshed successfully');
        }
      } catch (error) {
        console.error('SessionManager: Error checking/refreshing token:', error);
        // If refresh fails, logout the user
        logout();
      }
    };

    // Check token immediately
    checkAndRefreshToken();

    // Set up interval to check every 15 minutes
    intervalRef.current = setInterval(checkAndRefreshToken, 15 * 60 * 1000);

    // Cleanup interval on unmount or when dependencies change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [token, isAuthenticated, refreshTokens, logout]);

  // This component doesn't render anything visible
  return null;
};

export default SessionManager;