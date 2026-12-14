
"use client";

import { useSyncExternalStore } from "react";

type Language = "en" | "ar";

const STORAGE_KEY = "rexos-language";
const CHANGE_EVENT = "rexos-language-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);

  return saved === "ar" ? "ar" : "en";
}

function getServerSnapshot(): Language {
  return "en";
}

function setLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language);

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useLanguage() {
  const language = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return [language, setLanguage] as const;
}
