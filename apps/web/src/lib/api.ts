const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  init?: RequestInit & { token?: string },
): Promise<T> {
  const { token, headers = {}, ...rest } = init ?? {};
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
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
}

export interface ProductDetail extends ProductCard {
  description: string;
  latitude: number | null;
  longitude: number | null;
  commissionPercent: number | null;
  supplier: { id: string; name: string; slug: string; phone: string | null };
  departures: DepartureSummary[];   // all active departures on detail view
  crossSells?: ProductCard[];       // complementary services (hotel/bus/adventure)
  similar?: ProductCard[];          // same category, different slug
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
  user: { email: string; fullName: string };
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
  getProducts(token: string) {
    return request<ProductCard[]>('/admin/products', { token });
  },
  getProduct(id: string, token: string) {
    return request<ProductDetail>(`/admin/products/${id}`, { token });
  },
  createProduct(data: CreateProductPayload, token: string) {
    return request<ProductDetail>('/admin/products', { method: 'POST', body: JSON.stringify(data), token });
  },
  updateProduct(id: string, data: Partial<CreateProductPayload>, token: string) {
    return request<ProductDetail>(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(data), token });
  },
  deleteProduct(id: string, token: string) {
    return request<void>(`/admin/products/${id}`, { method: 'DELETE', token });
  },

  // departures
  listDepartures(productId: string, token: string) {
    return request<DepartureSummary[]>(`/admin/products/${productId}/departures`, { token });
  },
  addDeparture(productId: string, data: { startDate: string; endDate: string; totalSlots: number; priceAmount?: number; priceCurrency?: string }, token: string) {
    return request<DepartureSummary>(`/admin/products/${productId}/departures`, { method: 'POST', body: JSON.stringify(data), token });
  },
  updateDeparture(departureId: string, data: Partial<{ startDate: string; endDate: string; totalSlots: number; priceAmount: number; priceCurrency: string }>, token: string) {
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
      return await request<CmsPage>(`/cms/${slug}`);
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
    return request<BlogPost[]>('/blog');
  },
  getBySlug(slug: string) {
    return request<BlogPost>(`/blog/${slug}`);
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
}

export const suppliersAdminApi = {
  list(token: string) { return request<Supplier[]>('/admin/suppliers', { token }); },
  getById(id: string, token: string) { return request<Supplier>(`/admin/suppliers/${id}`, { token }); },
  create(data: Partial<Supplier>, token: string) { return request<Supplier>('/admin/suppliers', { method: 'POST', body: JSON.stringify(data), token }); },
  update(id: string, data: Partial<Supplier>, token: string) { return request<Supplier>(`/admin/suppliers/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }); },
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
    return request<{ data: ProductCard[]; meta: PaginationMeta }>(`/catalog${qs}`, { token });
  },

  getBySlug(slug: string) {
    return request<ProductDetail>(`/catalog/${slug}`);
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
