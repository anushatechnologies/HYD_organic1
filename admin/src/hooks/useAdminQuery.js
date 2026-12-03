import { useCallback, useEffect, useRef, useState } from "react";

export function useAdminQuery(fetcher, initialData) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reqIdRef = useRef(0);

  useEffect(() => {
    const reqId = ++reqIdRef.current;
    Promise.resolve()
      .then(() => fetcher())
      .then((result) => {
        if (reqId === reqIdRef.current) {
          setData(result);
          setError("");
        }
      })
      .catch((err) => {
        if (reqId === reqIdRef.current) {
          setError(err?.message || "Failed to load data.");
        }
      })
      .finally(() => {
        if (reqId === reqIdRef.current) {
          setLoading(false);
        }
      });
  }, [fetcher]);

  const reload = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    try {
      const result = await fetcher();
      if (reqId === reqIdRef.current) {
        setData(result);
      }
      return result;
    } catch (err) {
      if (reqId === reqIdRef.current) {
        setError(err?.message || "Failed to load data.");
      }
      return null;
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, [fetcher]);

  return { data, setData, loading, error, setError, reload };
}

