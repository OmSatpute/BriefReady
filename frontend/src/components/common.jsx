import React, { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "./ui/button";
export { Button };
export function Header({ title, children }) {
  return (
    <header className="pageHeader">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}
export function CopyButton({ value, children }) {
  const [message, setMessage] = useState("");
  return (
    <div className="copy">
      <Button
        disabled={!value}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setMessage("Copied.");
          } catch {
            setMessage(
              "Clipboard unavailable. Select and copy the text manually.",
            );
          }
        }}
      >
        <Copy size={15} />
        {children}
      </Button>
      <small role="status">{message}</small>
    </div>
  );
}
export function useRead(api, path, revision, options) {
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([path, revision, options, attempt]);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { ...options, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setResult({ key, error: e.message });
      });
    return () => controller.abort();
  }, [api, key]);
  return {
    ...(result.key === key ? result : {}),
    retry: () => setAttempt((n) => n + 1),
  };
}
export function ReadStatus({ result }) {
  if (result.error)
    return (
      <div className="notice" role="alert">
        {result.error} <Button onClick={result.retry}>Retry</Button>
      </div>
    );
  if (!result.data) return <p role="status">Loading…</p>;
  return null;
}
export function List({ items, empty = "None recorded." }) {
  return items.length ? (
    <ul className="items">
      {items.map((text, index) => (
        <li key={index}>{text}</li>
      ))}
    </ul>
  ) : (
    <p className="muted">{empty}</p>
  );
}
