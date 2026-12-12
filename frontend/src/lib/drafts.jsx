import React, { createContext, useContext, useRef, useState } from "react";
const Context = createContext(null);

export async function workspaceKey(token, base) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(base + "\n" + token),
  );
  return (
    "briefready.drafts." +
    Array.from(new Uint8Array(bytes), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("")
  );
}

export function DraftProvider({ storageKey, children }) {
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  });
  const [keep, setKeep] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) !== null;
    } catch {
      return false;
    }
  });
  const [storageError, setStorageError] = useState("");
  function persist(values, enabled) {
    try {
      if (enabled) sessionStorage.setItem(storageKey, JSON.stringify(values));
      else sessionStorage.removeItem(storageKey);
      setStorageError("");
    } catch {
      setStorageError(
        "Browser storage is unavailable. Drafts are held in memory for this visit.",
      );
    }
  }
  const latest = useRef(drafts);
  const recovery = useRef(keep);
  function update(next) {
    latest.current = next;
    setDrafts(next);
    persist(next, recovery.current);
  }
  function clear(prefix) {
    update(
      Object.fromEntries(
        Object.entries(latest.current).filter(
          ([key]) => !key.startsWith(prefix),
        ),
      ),
    );
  }
  const value = {
    drafts,
    set: (key, val) => update({ ...latest.current, [key]: val }),
    clear,
    remove: (key) => {
      const next = { ...latest.current };
      delete next[key];
      update(next);
    },
    keep,
    storageError,
    toggle: () => {
      recovery.current = !keep;
      persist(latest.current, !keep);
      setKeep(!keep);
    },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useDrafts = () => useContext(Context);
export function useDraft(key, initial = "") {
  const { drafts, set, remove } = useDrafts();
  return [
    drafts[key] ?? initial,
    (value) => set(key, value),
    () => remove(key),
  ];
}
