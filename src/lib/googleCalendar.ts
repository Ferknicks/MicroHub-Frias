/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User, signOut } from 'firebase/auth';

// In-memory cache for the Access Token
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Scopes required for managing calendar turnos
export const CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly'
];

/**
 * Dynamically fetches Firebase Applet Config and initializes Firebase Auth
 */
export async function getFirebaseAuth() {
  try {
    if (getApps().length > 0) {
      return getAuth(getApp());
    }

    const res = await fetch('/firebase-applet-config.json');
    if (!res.ok) {
      throw new Error('Configuración de Firebase no disponible todavía. Configure OAuth primero.');
    }
    const config = await res.json();
    const app = initializeApp(config);
    return getAuth(app);
  } catch (err) {
    console.warn('Firebase init deferred:', err);
    return null;
  }
}

/**
 * Initiates the Google Sign-in Pop-up for Premium Merchant Calendar connection
 */
export async function connectGoogleCalendar(): Promise<{ user: User; accessToken: string } | null> {
  if (isSigningIn) return null;
  
  try {
    isSigningIn = true;
    const auth = await getFirebaseAuth();
    if (!auth) {
      throw new Error('No se pudo inicializar la autenticación de Firebase.');
    }

    const provider = new GoogleAuthProvider();
    // Add specific calendar scopes
    CALENDAR_SCOPES.forEach(scope => provider.addScope(scope));

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    
    if (!credential?.accessToken) {
      throw new Error('No se recibió el token de acceso de Google.');
    }

    cachedAccessToken = credential.accessToken;
    // Store in session storage temporarily to persist page refreshes during merchant workspace sessions
    sessionStorage.setItem('google_cal_access_token', cachedAccessToken);
    
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Error connecting Google Calendar:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
}

/**
 * Retreives active access token from memory or session storage
 */
export function getCalendarAccessToken(): string | null {
  if (cachedAccessToken) return cachedAccessToken;
  const stored = sessionStorage.getItem('google_cal_access_token');
  if (stored) {
    cachedAccessToken = stored;
    return stored;
  }
  return null;
}

/**
 * Disconnects Calendar/Google account
 */
export async function disconnectGoogleCalendar(): Promise<void> {
  try {
    const auth = await getFirebaseAuth();
    if (auth) {
      await signOut(auth);
    }
  } catch (err) {
    console.error(err);
  }
  cachedAccessToken = null;
  sessionStorage.removeItem('google_cal_access_token');
}

export interface CalendarEventInput {
  patientName: string;
  serviceDescription: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
}

/**
 * Creates a real Google Calendar Event on the merchant's calendar
 */
export async function createCalendarEvent(event: CalendarEventInput): Promise<any> {
  const token = getCalendarAccessToken();
  if (!token) {
    throw new Error('No conectado con Google Calendar. Inicie sesión primero.');
  }

  // Construct date strings
  const startDateTime = `${event.date}T${event.time}:00`;
  const startDate = new Date(startDateTime);
  const endDate = new Date(startDate.getTime() + event.durationMinutes * 60 * 1000);

  // ISO date format for Google API
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const body = {
    summary: `Turno MicroHub: ${event.patientName}`,
    description: `Servicio agendado vía cartelera MicroHub.\nDetalle: ${event.serviceDescription}`,
    start: {
      dateTime: startIso,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Argentina/Buenos_Aires',
    },
    end: {
      dateTime: endIso,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Argentina/Buenos_Aires',
    },
    reminders: {
      useDefault: true
    }
  };

  const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || 'Error al crear evento en Google Calendar');
  }

  return await response.json();
}

/**
 * Fetches upcoming scheduled events from the connected Calendar
 */
export async function fetchUpcomingEvents(): Promise<any[]> {
  const token = getCalendarAccessToken();
  if (!token) return [];

  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(now)}&singleEvents=true&orderBy=startTime&maxResults=10`;

  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired
        sessionStorage.removeItem('google_cal_access_token');
        cachedAccessToken = null;
      }
      return [];
    }

    const data = await response.json();
    return data.items || [];
  } catch (err) {
    console.error('Error fetching calendar events:', err);
    return [];
  }
}
