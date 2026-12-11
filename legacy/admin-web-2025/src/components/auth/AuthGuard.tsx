import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AdminAuthContext } from "../contexts/admin-context";

export function AuthGuard() {
  const nav = useNavigate();

  const adminAuthContext = useContext(AdminAuthContext);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeAuth = async () => {
      console.log("adminAuthContext.isLoggedIn", adminAuthContext.isLoggedIn);

      if (adminAuthContext && !adminAuthContext.isLoggedIn) {
        nav("/login");
        return;
      }

      setIsInitialized(true);
    };

    initializeAuth();
  }, [nav, adminAuthContext]);

  // Don't render children until auth is initialized
  if (!isInitialized) {
    return <div>Initializing...</div>;
  }

  return null;
}
