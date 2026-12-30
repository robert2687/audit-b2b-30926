/// <reference types="vite/client" />
import { readLanguage, translator } from '../i18n';
export class HttpError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function safeFetchJson<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const t = translator(readLanguage());
  const headers = new Headers(init?.headers);
  headers.set('x-ui-language', readLanguage());
  const backendUrl = import.meta.env?.VITE_BACKEND_URL || '';
  if (typeof window !== 'undefined' && window.origin === 'null' && window.parent !== window) {
    throw new Error(readLanguage() === 'en'
      ? 'Sign-in needs the standalone app. The isolated preview cannot reach the server.'
      : 'Prihlásenie vyžaduje samostatnú aplikáciu. Izolovaný náhľad nemá prístup k serveru.');
  }
  const url = typeof input === 'string' && input.startsWith('/api/') ? `${backendUrl}${input}` : input;
  const response = await fetch(url, { credentials: "include", ...init, headers });
  const text = await response.text();

  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    const msg = readLanguage() === 'en'
      ? `Invalid server response (HTTP ${response.status}). Please try again.`
      : `Neplatná odpoveď zo servera (HTTP ${response.status}). Skúste znova.`;
    throw new HttpError(msg, response.status);
  }

  if (!response.ok) {
    const msg =
      data?.error ||
      data?.message ||
      (readLanguage() === 'en' ? `Server error (HTTP ${response.status})` : `Server vrátil chybu (HTTP ${response.status})`);
    throw new HttpError(t(msg), response.status);
  }

  return data as T;
}
