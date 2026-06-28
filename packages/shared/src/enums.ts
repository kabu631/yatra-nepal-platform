// Core domain enums shared across frontend and backend.

export enum ServiceCategory {
  TOUR_PACKAGE = 'TOUR_PACKAGE',
  FLIGHT = 'FLIGHT',
  EXPEDITION = 'EXPEDITION',
  SPIRITUAL_CULTURAL = 'SPIRITUAL_CULTURAL',
  ADVENTURE = 'ADVENTURE',
  TREKKING = 'TREKKING',
  TOUR_TRAVEL = 'TOUR_TRAVEL', // city tour, wildlife tour, lake tour, etc.
  HOTEL = 'HOTEL',
  BUS = 'BUS',
}

export enum BookingStatus {
  PENDING = 'PENDING',         // created, awaiting payment
  HELD = 'HELD',               // hold placed, awaiting payment, with expiry
  CONFIRMED = 'CONFIRMED',     // payment verified
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',     // trip finished
  REFUNDED = 'REFUNDED',
  FAILED_AFTER_PAYMENT = 'FAILED_AFTER_PAYMENT',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentProvider {
  ESEWA = 'ESEWA',
  KHALTI = 'KHALTI',
  STRIPE = 'STRIPE',           // international cards
}

export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  ADMIN = 'ADMIN',
  OPERATOR = 'OPERATOR',       // tour/trek operator managing their listings
}

export enum Currency {
  NPR = 'NPR',
  USD = 'USD',
}
