/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'demandante' | 'ofertante' | 'admin';

export type SubscriptionStatus = 'activo' | 'gracia' | 'bloqueado';

export interface Ofertante {
  id: string;
  name: string;
  rubro: string;
  plan: 'Básico' | 'Premium';
  status: SubscriptionStatus;
  viewsToday: number;
  newOrders: number;
  avatar: string;
  location: string;
  mapsLink?: string;
  email: string;
  registeredAt: string;
}

export interface Demand {
  id: string;
  title: string;
  location: string;
  createdBy: string;
  createdAt: string; // ISO String representation
  daysAgoSimulated: number; // dynamically computed offset to demonstrate 5-day expiration!
}

export interface Offer {
  id: string;
  oId: string; // reference to Ofertante id
  title: string;
  price: string; // e.g., "$12.500" or "Consultar" or "$4.500/h"
  imageUrl: string;
  category: string;
  isPaused: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  colorBg: string;
  colorText: string;
}

export interface SystemLog {
  id: string;
  timestamp: string; // e.g., "08:30:15"
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}
