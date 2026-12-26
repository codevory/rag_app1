"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  fetchRouteStatus,
  type RouteStatusResponse,
} from "../app/navigate/action";

interface RouteStatusContextValue {
  data: RouteStatusResponse | null;
  error: string | null;
  loading: boolean;
  refresh: () => void;
}

const RouteStatusContext = createContext<RouteStatusContextValue | null>(null);

export function RouteStatusProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RouteStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const updateResult = useCallback(
    (result: Awaited<ReturnType<typeof fetchRouteStatus>>) => {
      setData(result.data ?? null);
      setError(result.error ?? null);
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchRouteStatus("Jammu", "Srinagar", controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) {
          updateResult(result);
        }
      },
    ).catch((err: unknown) => {
      if (!controller.signal.aborted) {
        setData(null);
        setError("Could not load corridor status. Please try again.");
        setLoading(false);
      }
      if (!(err instanceof Error && err.name === "AbortError")) {
        console.error("Could not load corridor status:", err);
      }
    });
    return () => controller.abort();
  }, [updateResult]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    void fetchRouteStatus("Jammu", "Srinagar", undefined, true)
      .then(updateResult)
      .catch((err: unknown) => {
        setData(null);
        setError("Could not load corridor status. Please try again.");
        setLoading(false);
        console.error("Could not refresh corridor status:", err);
      });
  }, [updateResult]);

  return (
    <RouteStatusContext.Provider value={{ data, error, loading, refresh }}>
      {children}
    </RouteStatusContext.Provider>
  );
}

export function useRouteStatus(): RouteStatusContextValue {
  const context = useContext(RouteStatusContext);
  if (!context) {
    throw new Error("useRouteStatus must be used within RouteStatusProvider");
  }
  return context;
}
