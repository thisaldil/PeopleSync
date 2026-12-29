import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import supabase from "../../supabase";

const ProtectedRoute = ({ element }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const INACTIVITY_LIMIT = 6 * 60 * 60 * 1000;

  useEffect(() => {
    let active = true;
    let inactivityTimer;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) setIsAuthenticated(Boolean(session));
    });

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        setIsSessionExpired(true);
        supabase.auth.signOut();
        localStorage.removeItem("authToken");
        localStorage.removeItem("empId");
        localStorage.removeItem("loginTimestamp");
      }, INACTIVITY_LIMIT);
    };

    // List of events to consider as activity
    const activityEvents = ['mousemove', 'keydown', 'scroll', 'click'];

    // Attach event listeners to reset the timer on user activity
    activityEvents.forEach(event => window.addEventListener(event, resetInactivityTimer));

    // Initialize the inactivity timer
    resetInactivityTimer();

    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach(event => window.removeEventListener(event, resetInactivityTimer));
      active = false;
    };
  }, []);

  if (isAuthenticated === null) return null;

  if (isSessionExpired) {
    alert("Session expired due to inactivity. You will be redirected to the login page.");
    return <Navigate to="/" />;
  }

  return isAuthenticated ? element : <Navigate to="/" />;
};

export default ProtectedRoute;
