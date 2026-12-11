import { useEffect } from "react";
import { useNavigate } from "react-router";

export function Index() {
  const nav = useNavigate();
  useEffect(() => {
    nav("/login");
  }, [nav]);

  return null;
}
