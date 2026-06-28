import {
  ServiceCategory,
  BookingStatus,
  PaymentStatus,
  PaymentProvider,
  UserRole,
  Currency,
} from './enums';

// A monetary amount. Stored as an integer in the smallest unit (e.g. paisa for
// NPR, cents for USD) to avoid floating-point errors. Never use a float here.
export interface Money {
  amount: number;     // integer, smallest currency unit
  currency: Currency;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  createdAt: string;  // ISO 8601, UTC
  updatedAt: string;
}

// A geographic point, used for map display and (later) PostGIS proximity search.
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface TourPackage {
  id: string;
  title: string;
  slug: string;
  category: ServiceCategory;
  description: string;
  location: string;          // human-readable, e.g. "Pokhara, Nepal"
  coordinates?: GeoPoint;
  durationDays: number;
  price: Money;
  maxGroupSize: number;
  images: string[];          // URLs
  highlights: string[];
  isActive: boolean;
  operatorId?: string;       // User with OPERATOR role
  createdAt: string;
  updatedAt: string;
}

// A specific dated instance of a package that can be booked, with its own
// availability. This is what prevents double-booking.
export interface Departure {
  id: string;
  packageId: string;
  startDate: string;         // ISO date
  endDate: string;
  totalSlots: number;
  bookedSlots: number;       // never exceed totalSlots
  price: Money;              // can override package base price
}

export interface Booking {
  id: string;
  userId: string;
  packageId: string;
  departureId: string;
  numberOfTravelers: number;
  totalAmount: Money;
  status: BookingStatus;
  contactEmail: string;
  contactPhone: string;
  notes?: string;
  externalReference?: string;
  holdExpiredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  provider: PaymentProvider;
  status: PaymentStatus;
  amount: Money;
  providerReference?: string; // transaction id from the gateway
  createdAt: string;
  updatedAt: string;
}
