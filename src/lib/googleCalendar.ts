import type { SyllabusEvent } from '@/types';

const SCOPES = 'https://www.googleapis.com/auth/calendar.events';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';

let tokenClient: any = null;
let gapiReady = false;
let accessToken: string | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export function getClientId(): string {
  return localStorage.getItem('s2c-google-client-id') || (import.meta.env.VITE_GOOGLE_CLIENT_ID as string) || '';
}

export function getApiKey(): string {
  return localStorage.getItem('s2c-google-api-key') || (import.meta.env.VITE_GOOGLE_API_KEY as string) || '';
}

export function setGoogleCredentials(clientId: string, apiKey: string): void {
  localStorage.setItem('s2c-google-client-id', clientId);
  localStorage.setItem('s2c-google-api-key', apiKey);
  // Force re-init with new credentials
  gapiReady = false;
  tokenClient = null;
  accessToken = null;
}

export function isGoogleConfigured(): boolean {
  return Boolean(getClientId() && getApiKey());
}

export async function initGoogle(): Promise<void> {
  if (gapiReady) return;
  const clientId = getClientId();
  const apiKey = getApiKey();
  if (!clientId || !apiKey) {
    throw new Error('Google credentials are not configured yet. Click "Connect Google Calendar" to set them up.');
  }

  await loadScript('https://apis.google.com/js/api.js');
  await loadScript('https://accounts.google.com/gsi/client');

  await new Promise<void>((resolve, reject) => {
    (window as any).gapi.load('client', async () => {
      try {
        await (window as any).gapi.client.init({
          apiKey,
          discoveryDocs: [DISCOVERY_DOC],
        });
        gapiReady = true;
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  });

  tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: SCOPES,
    callback: () => {},
  });
}

export function isSignedIn(): boolean {
  return accessToken !== null;
}

export function signIn(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!tokenClient) return reject(new Error('Google not initialized. Set up your credentials first.'));
    tokenClient.callback = (resp: any) => {
      if (resp.error) {
        reject(new Error(resp.error_description || resp.error));
        return;
      }
      accessToken = resp.access_token;
      resolve();
    };
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

export function signOut(): void {
  if (accessToken && (window as any).google?.accounts?.oauth2) {
    (window as any).google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
}

function toGCalDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(iso);
  if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  return iso;
}

export async function syncToGoogleCalendar(events: SyllabusEvent[]): Promise<{ synced: number; failed: number }> {
  if (!gapiReady) await initGoogle();
  if (!accessToken) throw new Error('Not signed in to Google. Click "Connect Google Calendar" first.');

  let synced = 0;
  let failed = 0;

  for (const ev of events) {
    const body: any = {
      summary: ev.title,
      description: `${ev.type}\n\n${ev.description}`.trim(),
      start: { dateTime: toGCalDate(ev.startDate) },
      end: { dateTime: toGCalDate(ev.endDate) },
    };
    try {
      await (window as any).gapi.client.calendar.events.insert({
        calendarId: 'primary',
        resource: body,
      });
      synced++;
    } catch {
      failed++;
    }
  }
  return { synced, failed };
}

export function pad(n: number): string {
  return String(n).padStart(2, '0');
}
