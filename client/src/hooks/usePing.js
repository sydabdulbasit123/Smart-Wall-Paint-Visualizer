import { useEffect } from "react";
import { pingServer } from "../services/meta.service";

// Heartbeat while a logged-in user has the tab open (feeds the average session duration KPI)
const usePing = (enabled) => {
  useEffect(() => {
    if (!enabled) return undefined;

    const send = () => {
      if (document.visibilityState === "visible") {
        pingServer().catch(() => {});
      }
    };

    send();
    const timer = setInterval(send, 60 * 1000);
    return () => clearInterval(timer);
  }, [enabled]);
};

export default usePing;
