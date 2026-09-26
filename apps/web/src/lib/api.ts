const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
// Server-side requests can use a private address (e.g. http://api:4000 inside
// Docker) via API_INTERNAL_URL; browsers always use the public URL.
const API_BASE = typeof window === 'undefined' ? (process.env.API_INTERNAL_URL || PUBLIC_API) : PUBLIC_API;

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Server-side cache hints for public reads. Server Components cache these responses
 * and the API refreshes them by tag when content changes (see /api/revalidate);
 * browsers ignore the option.
 */
const CACHE = {
  catalog: { revalidate: 300, tags: ['catalog'] },
  content: (tag: 'cms' | 'blog') => ({ revalidate: 1800, tags: [tag] }),
  reviews: { revalidate: 600, tags: ['reviews'] },
  hero: { revalidate: 3600, tags: ['hero'] },
  settings: { revalidate: 3600, tags: ['settings'] },
} as const;

type CacheHint = { revalidate?: number | false; tags?: readonly string[] };

async function request<T>(
  path: string,
  init?: Omit<RequestInit, 'next'> & { token?: string; next?: CacheHint },
): Promise<T> {
  const { token, headers = {}, next, ...rest } = init ?? {};
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    ...(next ? { next: { revalidate: next.revalidate, tags: next.tags ? [...next.tags] : undefined } } : {}),
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers as Record<string, string>),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new ApiError(
      res.status,
      (body as { message?: string }).message ?? 'Request failed',
    );
  }
  return res.json() as Promise<T>;
}

// ── Response types ────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'CUSTOMER' | 'ADMIN' | 'OPERATOR' | 'EDITOR';
}

export interface DepartureSummary {
  id: string;
  startDate: string;    // ISO date string from JSON serialisation
  endDate: string;
  totalSlots: number;
  bookedSlots: number;
  priceAmount: number | null;         // null → use the package price (NPR paisa)
  priceCurrency: string;
  foreignPriceAmount: number | null;  // null → use the package foreignPriceAmount (USD cents)
}

export interface ProductRating {
  average: number | null; // 1–5, one decimal; null = no approved reviews yet
  count: number;
}

export interface ProductCard {
  id: string;
  title: string;
  slug: string;
  category: string;
  location: string;
  durationDays: number;
  priceAmount: number;            // NPR paisa — Nepali nationals
  priceCurrency: string;
  foreignPriceAmount: number | null; // USD cents — international visitors; null = not set
  permitFeePerDayAmount: number | null; // NPR paisa per person per day; null = no permit required
  maxGroupSize: number;
  images: string[];
  highlights: string[];
  isActive: boolean;
  supplier: { name: string; slug: string };
  departures: DepartureSummary[];   // only the next upcoming departure on list view
  rating?: ProductRating;           // public catalog responses only
  updatedAt?: string;
}

/** Why an item is suggested in "Frequently booked together". */
export type BundleReason = 'bought_together' | 'getting_there' | 'stay' | 'same_area' | 'popular';

/** A bookable add-on: departures are limited to ones with free space. */
export interface BundleItem extends ProductCard {
  bundleReason: BundleReason;
  bundleArea: string | null; // e.g. "Pokhara"
}

export interface ProductDetail extends ProductCard {
  description: string;
  latitude: number | null;
  longitude: number | null;
  commissionPercent: number | null;
  supplier: { id: string; name: string; slug: string; phone: string | null };
  departures: DepartureSummary[];   // all upcoming active departures on detail view
  crossSells?: BundleItem[];        // "frequently booked together" add-ons, best first
  similar?: ProductCard[];          // same category, different slug
}

/** A ready-made combo for the home page: anchor product first, then its partners. */
export interface PopularBundle {
  area: string;
  items: Array<ProductCard & Partial<Pick<BundleItem, 'bundleReason' | 'bundleArea'>>>;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  title: string;
  description: string;
  meals: string[];
  accommodation: string | null;
  distance: string | null;
  elevation: string | null;
}

export interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface ReviewPage {
  data: ReviewItem[];
  meta: { total: number; page: number; limit: number; totalPages: number };
  avgRating: number | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  register(data: { email: string; password: string; fullName: string; phone?: string }) {
    return request<AuthUser>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  login(data: { email: string; password: string }) {
    return request<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  me(token: string) {
    return request<AuthUser>('/auth/me', { token });
  },
  logout() {
    return request<void>('/auth/logout', { method: 'POST' });
  },
};

// ── Booking types ─────────────────────────────────────────────────────────────

export interface Booking {
  id: string;
  parentBookingId?: string | null;
  numberOfTravelers: number;
  totalAmount: number;
  totalCurrency: string;
  status: string;
  contactEmail: string;
  contactPhone: string;
  notes: string | null;
  permitFeeAmount: number;   // NPR paisa; 0 if no permit fee
  permitFeeDays: number;     // number of days the permit covers; 0 if none
  createdAt: string;
  departure: { id: string; startDate: string; endDate: string; priceAmount: number | null; priceCurrency: string };
  package: { id: string; title: string; slug: string; category: string; location: string };
  addons?: Booking[];
}

export interface PaymentInitResult {
  paymentId: string;
  providerReference: string | null;
  redirectUrl: string | null;
  submitUrl: string | null;
  formData: Record<string, string> | null;
  metadata: Record<string, unknown> | null;
}

// ── Bookings API ──────────────────────────────────────────────────────────────

export const bookingsApi = {
  create(
    data: {
      departureId: string;
      numberOfTravelers: number;
      contactEmail: string;
      contactPhone: string;
      notes?: string;
      pricingTier: 'NEPALI' | 'INTERNATIONAL';
      promoCode?: string;
      loyaltyPointsToRedeem?: number;
      selection?: any;
    },
    token: string,
  ) {
    return request<Booking>('/bookings', { method: 'POST', body: JSON.stringify(data), token });
  },

  getMyBookings(token: string) {
    return request<Booking[]>('/bookings/my', { token });
  },

  getById(id: string, token: string) {
    return request<Booking>(`/bookings/${id}`, { token });
  },

  cancel(id: string, token: string) {
    return request<Booking>(`/bookings/${id}/cancel`, { method: 'PATCH', token });
  },
};

// ── Payments API ──────────────────────────────────────────────────────────────

export const paymentsApi = {
  initiate(data: { bookingId: string; provider: string }, token: string) {
    return request<PaymentInitResult>('/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
      token,
    });
  },

  verify(data: { paymentId: string; providerReference: string; data?: string }, token: string) {
    return request<{ status: string; message?: string }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(data),
      token,
    });
  },
};

// ── Admin types & API ────────────────────────────────────────────────────────

export interface AdminBooking extends Booking {
  userId: string;
  commissionPercent: number;
  commissionAmount: number;
  discountAmount: number;
  externalReference: string | null;
  holdExpiredAt: string | null;
  parentBookingId: string | null; // set on add-ons booked alongside a main trip
  user: { email: string; fullName: string };
  payments: { id: string; provider: string; status: string; amount: number; currency: string; createdAt: string }[];
}

/** Admin product list rows also carry how many upcoming departures they have. */
export interface AdminProductRow extends ProductCard {
  _count?: { departures: number };
}

export interface MoneyTotal {
  currency: string;
  amount: number;     // smallest unit
  commission: number; // smallest unit
  bookings: number;
}

export interface AdminStats {
  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    last30Days: number;
    previous30Days: number;
  };
  revenue: MoneyTotal[];
  products: { total: number; tours: number; hotels: number; buses: number; flights: number; hidden: number };
  users: number;
  suppliers: number;
  unreadMessages: number;
  pendingReviews: number;
  recentBookings: {
    id: string;
    status: string;
    totalAmount: number;
    totalCurrency: string;
    createdAt: string;
    startDate: string;
    user: { fullName: string; email: string };
    productTitle: string;
    productCategory: string;
  }[];
  nextDepartures: {
    id: string;
    startDate: string;
    totalSlots: number;
    bookedSlots: number;
    product: { id: string; title: string; slug: string; category: string };
  }[];
}

export interface AdminAnalytics {
  from: string; // "YYYY-MM" — first month of the 12-month window
  monthly: { month: string; currency: string; revenue: number; bookings: number }[];
  byCategory: { category: string; currency: string; revenue: number; bookings: number }[];
  topPackages: { id: string; title: string; category: string; currency: string; revenue: number; bookings: number }[];
}

export interface DepartureInput {
  startDate: string; // YYYY-MM-DD
  endDate: string;
  totalSlots: number;
  priceAmount?: number;        // smallest unit; omit to use the product price
  priceCurrency?: string;
  foreignPriceAmount?: number; // USD cents; omit to use the product's USD price
}

export interface CreateProductPayload {
  supplierId: string;
  title: string;
  slug?: string;
  category: string;
  description: string;
  location: string;
  durationDays: number;
  priceAmount: number;
  priceCurrency?: string;
  foreignPriceAmount?: number;      // USD cents; omit to show "Contact us" to international visitors
  permitFeePerDayAmount?: number;   // NPR paisa per person per day; omit if no permit required
  maxGroupSize: number;
  images: string[];
  highlights: string[];
  commissionPercent?: number;
  latitude?: number;
  longitude?: number;
}

export const adminApi = {
  getBookings(token: string) {
    return request<AdminBooking[]>('/admin/bookings', { token });
  },
  confirmBooking(id: string, token: string) {
    return request<AdminBooking>(`/admin/bookings/${id}/confirm`, { method: 'PATCH', token });
  },
  completeBooking(id: string, token: string) {
    return request<AdminBooking>(`/admin/bookings/${id}/complete`, { method: 'PATCH', token });
  },
  cancelBooking(id: string, token: string) {
    return request<AdminBooking>(`/admin/bookings/${id}/cancel`, { method: 'PATCH', token });
  },
  deleteBooking(id: string, token: string) {
    return request<{ deleted: boolean }>(`/admin/bookings/${id}`, { method: 'DELETE', token });
  },
  stats(token: string) {
    return request<AdminStats>('/admin/stats', { token });
  },
  analytics(token: string) {
    return request<AdminAnalytics>('/admin/analytics', { token });
  },
  getProducts(token: string) {
    return request<AdminProductRow[]>('/admin/products', { token });
  },
  getProduct(id: string, token: string) {
    return request<ProductDetail>(`/admin/products/${id}`, { token });
  },
  createProduct(data: CreateProductPayload, token: string) {
    return request<ProductDetail>('/admin/products', { method: 'POST', body: JSON.stringify(data), token });
  },
  updateProduct(id: string, data: Partial<CreateProductPayload> & { isActive?: boolean }, token: string) {
    return request<ProductDetail>(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  deleteProduct(id: string, token: string) {
    return request<void>(`/admin/products/${id}`, { method: 'DELETE', token });
  },

  // departures
  listDepartures(productId: string, token: string) {
    return request<DepartureSummary[]>(`/admin/products/${productId}/departures`, { token });
  },
  addDeparture(productId: string, data: DepartureInput, token: string) {
    return request<DepartureSummary>(`/admin/products/${productId}/departures`, { method: 'POST', body: JSON.stringify(data), token });
  },
  /** Send null for a price to clear the override and fall back to the product price. */
  updateDeparture(departureId: string, data: Partial<DepartureInput> | { [K in keyof DepartureInput]?: DepartureInput[K] | null }, token: string) {
    return request<DepartureSummary>(`/admin/products/departures/${departureId}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  deleteDeparture(departureId: string, token: string) {
    return request<void>(`/admin/products/departures/${departureId}`, { method: 'DELETE', token });
  },
};

// ── CMS types & API ───────────────────────────────────────────────────────────

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export const cmsApi = {
  async getBySlug(slug: string): Promise<CmsPage | null> {
    try {
      return await request<CmsPage>(`/cms/${slug}`, { next: CACHE.content('cms') });
    } catch {
      return null;
    }
  },
};

export const cmsAdminApi = {
  list(token: string) {
    return request<CmsPage[]>('/admin/cms', { token });
  },
  getById(id: string, token: string) {
    return request<CmsPage>(`/admin/cms/${id}`, { token });
  },
  getBySlug(slug: string, token: string) {
    return request<CmsPage>(`/admin/cms/by-slug/${slug}`, { token });
  },
  seedDefaults(token: string) {
    return request<{ seeded: string[] }>('/admin/cms/seed-defaults', { method: 'POST', token });
  },
  create(data: Omit<CmsPage, 'id' | 'createdAt' | 'updatedAt'>, token: string) {
    return request<CmsPage>('/admin/cms', { method: 'POST', body: JSON.stringify(data), token });
  },
  updateBySlug(slug: string, data: Partial<Omit<CmsPage, 'id' | 'createdAt' | 'updatedAt'>>, token: string) {
    return request<CmsPage>(`/admin/cms/by-slug/${slug}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  update(id: string, data: Partial<Omit<CmsPage, 'id' | 'createdAt' | 'updatedAt'>>, token: string) {
    return request<CmsPage>(`/admin/cms/${id}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  remove(id: string, token: string) {
    return request<void>(`/admin/cms/${id}`, { method: 'DELETE', token });
  },
};

// ── Blog types & API ──────────────────────────────────────────────────────────

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  category: string | null;
  tags: string[];
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  author: { fullName: string };
}

export const blogApi = {
  list() {
    return request<BlogPost[]>('/blog', { next: CACHE.content('blog') });
  },
  getBySlug(slug: string) {
    return request<BlogPost>(`/blog/${slug}`, { next: CACHE.content('blog') });
  },
};

export const blogAdminApi = {
  list(token: string) {
    return request<BlogPost[]>('/admin/blog', { token });
  },
  getById(id: string, token: string) {
    return request<BlogPost>(`/admin/blog/${id}`, { token });
  },
  create(data: Partial<BlogPost>, token: string) {
    return request<BlogPost>('/admin/blog', { method: 'POST', body: JSON.stringify(data), token });
  },
  update(id: string, data: Partial<BlogPost>, token: string) {
    return request<BlogPost>(`/admin/blog/${id}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  remove(id: string, token: string) {
    return request<void>(`/admin/blog/${id}`, { method: 'DELETE', token });
  },
};

// ── Users admin API ───────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  createdAt: string;
  _count: { bookings: number };
}

export const usersAdminApi = {
  list(token: string) {
    return request<AdminUser[]>('/admin/users', { token });
  },
  updateRole(id: string, role: string, token: string) {
    return request<AdminUser>(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
      token,
    });
  },
  remove(id: string, token: string) {
    return request<{ deleted: boolean }>(`/admin/users/${id}`, { method: 'DELETE', token });
  },
};

// ── Suppliers types & API ─────────────────────────────────────────────────────

export interface Supplier {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string | null;
  description: string | null;
  commissionPercent: number;
  isActive: boolean;
  createdAt: string;
  _count?: { products: number };
}

/** Fields the API accepts when creating or editing a supplier. */
export interface SupplierInput {
  name: string;
  slug?: string;
  email: string;
  phone?: string;
  description?: string;
  commissionPercent: number;
  isActive?: boolean; // edit only
}

export const suppliersAdminApi = {
  list(token: string) { return request<Supplier[]>('/admin/suppliers', { token }); },
  getById(id: string, token: string) { return request<Supplier>(`/admin/suppliers/${id}`, { token }); },
  create(data: Omit<SupplierInput, 'isActive'>, token: string) { return request<Supplier>('/admin/suppliers', { method: 'POST', body: JSON.stringify(data), token }); },
  update(id: string, data: Partial<SupplierInput>, token: string) { return request<Supplier>(`/admin/suppliers/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }); },
  remove(id: string, token: string) { return request<void>(`/admin/suppliers/${id}`, { method: 'DELETE', token }); },
};

// ── Catalog API ───────────────────────────────────────────────────────────────

export const catalogApi = {
  list(
    params?: {
      q?: string;
      category?: string;
      location?: string;
      minPrice?: number;
      maxPrice?: number;
      minDays?: number;
      maxDays?: number;
      departureFrom?: string;
      departureTo?: string;
      sort?: string;
      page?: number;
      limit?: number;
    },
    token?: string,
  ) {
    const search = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) search.set(k, String(v));
      }
    }
    const qs = search.size ? `?${search.toString()}` : '';
    return request<{ data: ProductCard[]; meta: PaginationMeta }>(`/catalog${qs}`, {
      token,
      ...(token ? { cache: 'no-store' as const } : { next: CACHE.catalog }),
    });
  },

  getBySlug(slug: string) {
    return request<ProductDetail>(`/catalog/${encodeURIComponent(slug)}`, {
      next: { revalidate: CACHE.catalog.revalidate, tags: [...CACHE.catalog.tags, `product:${slug}`] },
    });
  },

  /** Ready-made "frequently booked together" combos for the home page. */
  popularBundles() {
    return request<PopularBundle[]>('/catalog/bundles/popular', { next: CACHE.catalog });
  },

  itinerary(packageId: string) {
    return request<ItineraryDay[]>(`/itinerary/${encodeURIComponent(packageId)}`, { next: CACHE.catalog });
  },

  reviews(packageId: string, page = 1, limit = 6) {
    return request<ReviewPage>(
      `/reviews/package/${encodeURIComponent(packageId)}?page=${page}&limit=${limit}`,
      { next: CACHE.reviews },
    );
  },

  getBusSeats(departureId: string) {
    return request<{ departureId: string; seats: Record<string, 'available' | 'occupied'> }>(
      `/catalog/buses/seats?departureId=${departureId}`
    );
  },
};

// ── Contact API ───────────────────────────────────────────────────────────────

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const contactApi = {
  submit(data: { name: string; email: string; subject: string; message: string }) {
    return request<ContactMessage>('/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// ── Upload API ────────────────────────────────────────────────────────────────

export const uploadsApi = {
  async uploadImage(file: File, token: string): Promise<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/admin/uploads/image`, {
      method:  'POST',
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
      body:    form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ message: 'Upload failed' }));
      throw new ApiError(res.status, (body as { message?: string }).message ?? 'Upload failed');
    }
    return res.json() as Promise<{ url: string }>;
  },
};

export const contactAdminApi = {
  list(token: string) {
    return request<ContactMessage[]>('/admin/contact', { token });
  },
  unreadCount(token: string) {
    return request<number>('/admin/contact/unread-count', { token });
  },
  markRead(id: string, token: string) {
    return request<ContactMessage>(`/admin/contact/${id}/read`, { method: 'PATCH', token });
  },
  remove(id: string, token: string) {
    return request<void>(`/admin/contact/${id}`, { method: 'DELETE', token });
  },
};

// ── Hero images (Admin → Hero images) ────────────────────────────────────────

export type HeroSlot = 'tours' | 'flights' | 'hotels' | 'buses';
/** Paths under the API's /uploads (null = the page's built-in image). */
export type HeroImages = Record<HeroSlot, string | null>;

export const heroApi = {
  current() {
    return request<HeroImages>('/hero', { next: CACHE.hero });
  },
  /** Admin screen: always fresh. */
  currentUncached() {
    return request<HeroImages>('/hero', { cache: 'no-store' });
  },
  async upload(slot: HeroSlot, file: File, token: string): Promise<{ url: string | null }> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/admin/hero/${slot}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, (body as { message?: string }).message ?? 'Upload failed');
    return body as { url: string | null };
  },
  reset(slot: HeroSlot, token: string) {
    return request<{ url: null }>(`/admin/hero/${slot}`, { method: 'DELETE', token });
  },
};

// ── Site settings (Admin → Pages → Contact → Map) ────────────────────────────

export interface ContactMap {
  enabled: boolean;
  location: string;        // address, place name or "lat,lng"
  embedUrl: string | null; // a Google Maps embed URL, or null to build one from location
  zoom: number;
}

export const settingsApi = {
  contactMap() {
    return request<ContactMap>('/settings/contact-map', { next: CACHE.settings });
  },
  contactMapUncached() {
    return request<ContactMap>('/settings/contact-map', { cache: 'no-store' });
  },
  saveContactMap(data: { enabled: boolean; location: string; embed?: string; zoom?: number }, token: string) {
    return request<ContactMap>('/admin/settings/contact-map', { method: 'PUT', body: JSON.stringify(data), token });
  },
};
