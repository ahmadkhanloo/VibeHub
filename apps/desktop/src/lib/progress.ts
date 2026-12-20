// Lesson progress marks. Progress describes what this person finished and
// never leaves the device: it lives in localStorage next to the other local
// preferences and is not synced or reported anywhere.

import { persianPath } from './learning-curriculum';
import { useCallback, useState } from "react";

const ENROLLED = "vibehub.course.enrolled";
const STORAGE_KEY = "vibehub.progress.v1";

type ProgressMap = Record<string, boolean>;

function load(): ProgressMap {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const marks = Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        ([, value]) => value === true,
      ),
    ) as ProgressMap;
    if (localStorage.getItem(ENROLLED) !== '1' && !marks['zero-enrolled'] && !marks['llm-zero'] && Object.keys(marks).some(id => persianPath.includes(id))) marks['zero-legacy'] = true;
    return marks;
  } catch {
    return {};
  }
}

export function useLessonProgress() {
  const [done, setDone] = useState<ProgressMap>(load);
  const mark = useCallback((id: string, value: boolean, parts: string[] = []) => {
    setDone((current) => {
      const next = { ...current, [id]: value };
      for (const key of [id,...parts]) {
        if (value) next[key] = true;
        else delete next[key];
      }
      delete next['zero-enrolled'];
      if (id === 'llm-zero' && value) {
        delete next['zero-legacy'];
        delete next['zero-skipped'];

      }
      try {
        if (!next['zero-legacy'] && (current['zero-enrolled'] || persianPath.includes(id))) localStorage.setItem(ENROLLED, '1');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* Progress still works for the session when persistence is unavailable. */
      }
      return next;
    });
  }, []);
  return { done, mark };
}
