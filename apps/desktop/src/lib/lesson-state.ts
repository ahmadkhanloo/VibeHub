import { useEffect, useState } from 'react';

// Local exercise state. Only non-sensitive exercise answers are stored, under a
// key scoped to the lesson, so a reload returns the same exercise answer and a
// reset clears only this exercise. Lesson completion lives in progress.ts.

const PREFIX = 'vibehub.exercise.v1.';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key, initial));
  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage may be unavailable; the exercise still works in memory */
    }
  }, [key, value]);
  const reset = () => {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
    setValue(initial);
  };
  return [value, setValue, reset] as const;
}
