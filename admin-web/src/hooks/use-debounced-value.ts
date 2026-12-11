import { useEffect, useState } from "react";

/**
 * Returns a debounced copy of a value after the specified delay in milliseconds.
 * @param value Input value to debounce.
 * @param delayMs Delay duration in milliseconds.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delayMs]);

  return debounced;
}
