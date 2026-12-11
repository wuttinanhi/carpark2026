import { useEffect } from "react";
import { useNavigate } from "react-router";

export function DashboardIndex() {
  const nav = useNavigate();

  useEffect(() => {
    nav("/dashboard/parking_lot");
  }, [nav]);

  return null;
}
