'use client';

import { Suspense } from 'react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useNationality } from '@/context/nationality';
import { catalogApi, bookingsApi, paymentsApi, type ProductDetail, type Booking, type PaymentInitResult, ApiError } from '@/lib/api';
import { formatPrice, formatDate, availableSlots } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import SmartImage from '@/components/ui/smart-image';
import { PaymentLogo, type PaymentBrand } from '@/components/payment-logos';
import FieldError from '@/components/ui/field-error';
import { addDays, dateError, dateOrderError, emailError, isValidDate, phoneError, requiredText, type Errors } from '@/lib/validation';
import { useToday, useValidation } from '@/lib/use-validation';

/** Longest hotel stay bookable in one go. */
const MAX_NIGHTS = 30;
/** Passport numbers are 6–9 letters and digits in every common format. */
const PASSPORT_RE = /^[A-Z0-9]{6,9}$/i;

function stayOrderError(checkIn: string, checkOut: string): string | undefined {
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) return undefined;
  return (
    dateOrderError(checkIn, checkOut, { strict: true, message: 'Check-out must be after check-in.' }) ??
    (checkOut > addDays(checkIn, MAX_NIGHTS) ? `Stays can be up to ${MAX_NIGHTS} nights.` : undefined)
  );
}

type Step = 'form' | 'payment' | 'mock-gateway' | 'verifying' | 'done';

/** Payment methods, by the currency they can settle. Wallets and bank transfer are rupees only. */
const PROVIDERS: { id: string; label: string; desc: string; logos: PaymentBrand[]; currencies: string[] }[] = [
  ...(process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_FAKE_PAYMENTS === 'true'
    ? [{ id: 'FAKE', label: 'Test payment', desc: 'Sandbox — no real money moves', logos: [], currencies: ['NPR', 'USD'] }]
    : []),
  { id: 'STRIPE',     label: 'Credit or debit card', desc: 'Visa, Mastercard and more — secure checkout by Stripe', logos: ['Visa', 'Mastercard'], currencies: ['USD', 'NPR'] },
  { id: 'ESEWA',      label: 'eSewa',      desc: 'Pay from your eSewa wallet',                logos: ['eSewa'], currencies: ['NPR'] },
  { id: 'KHALTI',     label: 'Khalti',     desc: 'Pay from your Khalti wallet',               logos: ['Khalti'], currencies: ['NPR'] },
  { id: 'CONNECTIPS', label: 'ConnectIPS', desc: 'Pay straight from your Nepali bank account', logos: ['ConnectIPS'], currencies: ['NPR'] },
];

const providersFor = (currency: string) => PROVIDERS.filter((p) => p.currencies.includes(currency));

interface CheckedAddonState {
  checked: boolean;
  departureId: string;
  guestNames?: string[];
  checkIn?: string;
  checkOut?: string;
  selectedSeats?: string[];
  boardingPoint?: string;
  dropoffPoint?: string;
  busSeats?: Record<string, 'available' | 'occupied'>;
  loadingSeats?: boolean;
}

function BookingNewInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { user, token, loading: authLoading } = useAuth();
  const { visitorType } = useNationality();
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const departureIdParam = searchParams.get('departure') ?? '';
  const productSlug      = searchParams.get('slug') ?? '';
  const prefillDate      = searchParams.get('date') ?? '';
  // From the booking widget / bundle picker on the product page.
  const prefillTravelers = Math.min(50, Math.max(1, parseInt(searchParams.get('travelers') ?? '1', 10) || 1));
  const prefillCheckIn   = searchParams.get('checkin') ?? '';
  const prefillCheckOut  = searchParams.get('checkout') ?? '';
  const prefillAddonIds  = (searchParams.get('addons') ?? '').split(',').filter(Boolean);
  // "Complete payment" on a booking that was created earlier.
  const resumeBookingId  = searchParams.get('booking') ?? '';

  // Departure can be pre-selected via URL param or chosen on-page
  const [selectedDepId, setSelectedDepId] = useState(departureIdParam);
  const departureId = selectedDepId;

  const [product,  setProduct]  = useState<ProductDetail | null>(null);
  const [pageError, setPageError] = useState('');

  // Form fields
  const [travelers, setTravelers] = useState(prefillTravelers);
  const [email,     setEmail]     = useState('');
  const [phone,     setPhone]     = useState('');
  const [notes,     setNotes]     = useState('');

  // Promo code
  const [promoInput,   setPromoInput]   = useState('');
  const [promoStatus,  setPromoStatus]  = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [promoMsg,     setPromoMsg]     = useState('');
  const [promoDiscount,setPromoDiscount]= useState(0);  // paisa
  const [appliedCode,  setAppliedCode]  = useState(''); // the validated code to send to API

  // Loyalty points redemption
  const [loyaltyBalance,   setLoyaltyBalance]   = useState<number | null>(null);
  const [pointsInput,      setPointsInput]      = useState('');
  const [loyaltyDiscount,  setLoyaltyDiscount]  = useState(0);   // paisa
  const [loyaltyApplied,   setLoyaltyApplied]   = useState(0);   // points committed
  const [loyaltyMsg,       setLoyaltyMsg]       = useState('');
  const [loyaltyStatus,    setLoyaltyStatus]    = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');

  // Multi-step state
  const [step,       setStep]       = useState<Step>('form');
  const [booking,    setBooking]    = useState<Booking | null>(null);
  const [payResult,  setPayResult]  = useState<PaymentInitResult | null>(null);
  const [provider,   setProvider]   = useState('ESEWA');
  const [formError,  setFormError]  = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Cross-sells state
  const [selectedAddons, setSelectedAddons] = useState<Record<string, CheckedAddonState>>({});

  // Hidden eSewa/ConnectIPS form ref
  const esewaFormRef = useRef<HTMLFormElement>(null);
  // The banner sits above the form; bring it into view when a message appears.
  const formErrorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (formError) formErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [formError]);

  const today = useToday();
  function nextDay(date: string) {
    return date ? addDays(date, 1) : today;
  }
  const { errors, check, clear, invalid, formRef } = useValidation<string>();
  // Shows the message under a field; ids double as the error-message ids.
  const fieldProps = (key: string) => ({ id: `bk-${key}`, ...invalid(key, `bk-${key}`) });
  const errorFor = (key: string) => <FieldError id={`bk-${key}`} message={errors[key]} />;

  // Hotel states
  const [hotelCheckIn, setHotelCheckIn] = useState(prefillCheckIn);
  const [hotelCheckOut, setHotelCheckOut] = useState(prefillCheckOut);
  const [guestNames, setGuestNames] = useState<string[]>(['']);

  // Flight states
  const [flightInternational, setFlightInternational] = useState(false);
  const [flightCabin, setFlightCabin] = useState('economy');
  const [passengers, setPassengers] = useState<Array<{
    fullName: string;
    gender: 'male' | 'female' | 'other';
    dateOfBirth: string;
    passportNumber?: string;
    passportExpiry?: string;
    nationality?: string;
  }>>([{ fullName: '', gender: 'male', dateOfBirth: '' }]);

  // Bus states
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [boardingPoint, setBoardingPoint] = useState('Kalanki');
  const [dropoffPoint, setDropoffPoint] = useState('Lakeside Pokhara');
  const [busSeats, setBusSeats] = useState<Record<string, 'available' | 'occupied'>>({});
  const [loadingSeats, setLoadingSeats] = useState(false);

  const departure = product?.departures.find((d) => d.id === departureId);
  const localPrice = departure?.priceAmount ?? product?.priceAmount ?? 0;
  const localCurrency = departure?.priceAmount != null
    ? departure.priceCurrency
    : product?.priceCurrency ?? 'NPR';
  const foreignPrice = departure?.foreignPriceAmount ?? product?.foreignPriceAmount ?? null;
  const useForeignPrice = visitorType === 'international' && foreignPrice !== null;
  const pricePerPerson = useForeignPrice ? foreignPrice : localPrice;
  const currency = useForeignPrice ? 'USD' : localCurrency;

  // Permit fee estimate — mirrors server logic: only applies to NPR bookings
  const permitFeePerDay = product?.permitFeePerDayAmount ?? null;
  const permitDaysEstimate = departure
    ? Math.max(1, Math.round(
        (new Date(departure.endDate).getTime() - new Date(departure.startDate).getTime()) / (24 * 60 * 60 * 1000),
      ))
    : 0;
  const estimatedPermitFee = permitFeePerDay && currency === 'NPR' && departure
    ? permitFeePerDay * permitDaysEstimate * travelers
    : 0;

  const totalAmount    = pricePerPerson * travelers;
  const slots          = departure ? availableSlots(departure.totalSlots, departure.bookedSlots) : 0;

  // A promo discount is worked out on the main trip's subtotal. If that changes
  // (more travellers, another date, other currency) the old figure is stale, so
  // drop it and let the traveller re-apply rather than show the wrong total.
  const promoBase = totalAmount + estimatedPermitFee;
  const promoBaseRef = useRef({ promoBase, currency });
  useEffect(() => {
    const prev = promoBaseRef.current;
    promoBaseRef.current = { promoBase, currency };
    if (!appliedCode || (prev.promoBase === promoBase && prev.currency === currency)) return;
    setAppliedCode('');
    setPromoDiscount(0);
    setPromoStatus('idle');
    setPromoMsg('Your trip changed — apply the promo code again.');
  }, [promoBase, currency, appliedCode]);

  const toggleAddon = (addonId: string, checked: boolean) => {
    const addonProduct = product?.crossSells?.find(p => p.id === addonId);
    const defaultDepartureId = addonProduct?.departures?.[0]?.id ?? '';

    setSelectedAddons((prev) => ({
      ...prev,
      [addonId]: {
        checked,
        departureId: defaultDepartureId,
        guestNames: Array.from({ length: travelers }, () => ''),
        checkIn: addonProduct?.category === 'HOTEL' && addonProduct?.departures?.[0]
          ? new Date(addonProduct.departures[0].startDate).toISOString().split('T')[0]
          : '',
        checkOut: addonProduct?.category === 'HOTEL' && addonProduct?.departures?.[0]
          ? new Date(addonProduct.departures[0].endDate).toISOString().split('T')[0]
          : '',
        selectedSeats: [],
        boardingPoint: 'Kalanki',
        dropoffPoint: 'Lakeside Pokhara',
        busSeats: {},
        loadingSeats: false,
      }
    }));

    if (checked && addonProduct?.category === 'BUS' && defaultDepartureId) {
      loadAddonBusSeats(addonId, defaultDepartureId);
    }
  };

  const loadAddonBusSeats = (addonId: string, depId: string) => {
    setSelectedAddons((prev) => {
      const next = { ...prev };
      if (next[addonId]) {
        next[addonId] = { ...next[addonId], loadingSeats: true };
      }
      return next;
    });

    catalogApi.getBusSeats(depId)
      .then((res) => {
        setSelectedAddons((prev) => {
          const next = { ...prev };
          if (next[addonId]) {
            next[addonId] = {
              ...next[addonId],
              busSeats: res.seats,
              loadingSeats: false,
            };
          }
          return next;
        });
      })
      .catch((err) => {
        console.error('Failed to load add-on bus seats:', err);
        setSelectedAddons((prev) => {
          const next = { ...prev };
          if (next[addonId]) {
            next[addonId] = { ...next[addonId], loadingSeats: false };
          }
          return next;
        });
      });
  };

  const handleAddonDepartureChange = (addonId: string, depId: string) => {
    setSelectedAddons((prev) => {
      const next = { ...prev };
      if (next[addonId]) {
        next[addonId] = {
          ...next[addonId],
          departureId: depId,
          selectedSeats: [], // Reset seats
        };
      }
      return next;
    });

    const addonProduct = product?.crossSells?.find(p => p.id === addonId);
    if (addonProduct?.category === 'BUS') {
      loadAddonBusSeats(addonId, depId);
    }
  };

  const handleAddonSeatClick = (addonId: string, seat: string) => {
    setSelectedAddons((prev) => {
      const next = { ...prev };
      const state = next[addonId];
      if (!state) return prev;

      let seats = state.selectedSeats || [];
      if (seats.includes(seat)) {
        seats = seats.filter((s) => s !== seat);
      } else {
        seats = [...seats, seat];
      }

      next[addonId] = {
        ...state,
        selectedSeats: seats,
      };
      return next;
    });
  };

  /** What one traveller pays for an add-on departure, in the visitor's pricing (mirrors the API). */
  const addonUnitPrice = (item: { priceAmount: number; priceCurrency: string; foreignPriceAmount: number | null }, dep?: { priceAmount: number | null; priceCurrency: string; foreignPriceAmount: number | null }) => {
    const foreignPrice = dep?.foreignPriceAmount ?? item.foreignPriceAmount ?? null;
    if (visitorType === 'international' && foreignPrice !== null) return { amount: foreignPrice, currency: 'USD' };
    return dep?.priceAmount != null
      ? { amount: dep.priceAmount, currency: dep.priceCurrency }
      : { amount: item.priceAmount ?? 0, currency: item.priceCurrency ?? 'NPR' };
  };

  const getAddonsTotal = () => {
    let sum = 0;
    if (!product?.crossSells) return 0;
    for (const item of product.crossSells) {
      const state = selectedAddons[item.id];
      if (state?.checked) {
        const dep = item.departures.find((d: any) => d.id === state.departureId);
        const localPrice = dep?.priceAmount ?? item.priceAmount ?? 0;
        const localCurrency = dep?.priceAmount != null ? dep.priceCurrency : item.priceCurrency ?? 'NPR';
        const foreignPrice = dep?.foreignPriceAmount ?? item.foreignPriceAmount ?? null;
        const useForeign = visitorType === 'international' && foreignPrice !== null;
        const addonPrice = useForeign ? foreignPrice : localPrice;
        const addonCurrency = useForeign ? 'USD' : localCurrency;

        if (addonCurrency === currency) {
          sum += addonPrice * travelers;
        }
      }
    }
    return sum;
  };

  const displayTotalAmount = totalAmount + getAddonsTotal();
  const consolidatedBookingAmount = booking
    ? booking.totalAmount + (booking.addons?.reduce((sum: number, addon: any) => {
        // Only sum addon amounts if the currencies match (backend constraint)
        if (addon.totalCurrency === booking.totalCurrency) {
          return sum + addon.totalAmount;
        }
        return sum;
      }, 0) || 0)
    : 0;

  const handleSeatClick = (seat: string) => {
    setSelectedSeats((prev) => {
      let next;
      if (prev.includes(seat)) {
        next = prev.filter((s) => s !== seat);
      } else {
        next = [...prev, seat];
      }
      setTravelers(next.length || 1);
      return next;
    });
  };

  // Sync travelers count with passenger lists
  useEffect(() => {
    setGuestNames((prev) => {
      const copy = [...prev];
      if (copy.length < travelers) {
        while (copy.length < travelers) copy.push('');
      } else if (copy.length > travelers) {
        copy.splice(travelers);
      }
      return copy;
    });

    setPassengers((prev) => {
      const copy = [...prev];
      if (copy.length < travelers) {
        while (copy.length < travelers) copy.push({ fullName: '', gender: 'male', dateOfBirth: '' });
      } else if (copy.length > travelers) {
        copy.splice(travelers);
      }
      return copy;
    });
  }, [travelers]);

  // Sync travelers count with checked add-on custom inputs
  useEffect(() => {
    setSelectedAddons((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const addonId of Object.keys(next)) {
        const state = next[addonId];
        if (state.checked) {
          const names = state.guestNames || [];
          if (names.length !== travelers) {
            const newNames = [...names];
            if (newNames.length < travelers) {
              while (newNames.length < travelers) newNames.push('');
            } else {
              newNames.splice(travelers);
            }
            state.guestNames = newNames;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [travelers]);

  // Pre-initialize flightInternational based on location
  useEffect(() => {
    if (product?.category === 'FLIGHT') {
      const isInt = product.location.toLowerCase().includes('doh') || product.location.toLowerCase().includes('international');
      setFlightInternational(isInt);
      const cabin = searchParams.get('cabinClass') ?? 'economy';
      setFlightCabin(cabin);
    }
  }, [product?.category, product?.location, searchParams]);

  // Pre-fill hotel check-in / check-out from departure dates
  useEffect(() => {
    if (departure && product?.category === 'HOTEL') {
      const checkInStr = new Date(departure.startDate).toISOString().split('T')[0];
      const checkOutStr = new Date(departure.endDate).toISOString().split('T')[0];
      setHotelCheckIn(checkInStr);
      setHotelCheckOut(checkOutStr);
    }
  }, [departure, product?.category]);

  // Load seats for bus departures
  useEffect(() => {
    if (product?.category === 'BUS' && departureId) {
      setLoadingSeats(true);
      catalogApi.getBusSeats(departureId)
        .then((res) => {
          setBusSeats(res.seats);
        })
        .catch((err) => {
          console.error('Failed to load bus seats:', err);
        })
        .finally(() => {
          setLoadingSeats(false);
        });
    }
  }, [product?.category, departureId]);



  // Redirect to login when not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      const here = `${window.location.pathname}${window.location.search}`;
      router.push(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [authLoading, user, router]);

  // Pre-fill email from auth
  useEffect(() => {
    if (user) setEmail(user.email);
  }, [user]);

  // Resume payment for an existing booking (from My bookings → Complete payment).
  useEffect(() => {
    if (!resumeBookingId || !token) return;
    bookingsApi
      .getById(resumeBookingId, token)
      .then((b) => {
        if (b.parentBookingId) {
          router.replace(`/bookings/new?booking=${encodeURIComponent(b.parentBookingId)}`);
        } else if (b.status === 'PENDING' || b.status === 'HELD') {
          setBooking(b);
          setStep('payment');
        } else if (b.status === 'CONFIRMED' || b.status === 'COMPLETED') {
          router.replace(`/bookings/${b.id}`);
        } else {
          setPageError('This booking can no longer be paid — it may have expired or been cancelled.');
        }
      })
      .catch(() => setPageError('We couldn’t find that booking.'));
  }, [resumeBookingId, token, router]);

  // Each step replaces the page, so start it at the top (the form is long).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [step]);

  // Offer only methods that can take this booking's currency.
  useEffect(() => {
    if (!booking) return;
    const available = providersFor(booking.totalCurrency);
    setProvider((current) => (available.some((p) => p.id === current) ? current : available[0]?.id ?? ''));
  }, [booking]);

  // Fetch product & departure info
  useEffect(() => {
    if (!productSlug) return;
    catalogApi.getBySlug(productSlug)
      .then(setProduct)
      .catch(() => setPageError('Could not load tour details. Please go back and try again.'));
  }, [productSlug]);

  // Pre-tick add-ons chosen in "Frequently booked together" (once, after the product loads).
  const addonsPrefilled = useRef(false);
  useEffect(() => {
    if (!product?.crossSells || addonsPrefilled.current || prefillAddonIds.length === 0) return;
    addonsPrefilled.current = true;
    for (const id of prefillAddonIds) {
      if (product.crossSells.some((c) => c.id === id)) toggleAddon(id, true);
    }
    // toggleAddon only reads the product we just checked; run once per load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  // Fetch loyalty balance once user is authenticated
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/loyalty/my`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setLoyaltyBalance(d.balance ?? 0))
      .catch(() => { /* non-critical */ });
  }, [token, API_BASE]);



  // ── Step 1: submit booking ─────────────────────────────────────────────────
  async function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!token) { router.push(`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`); return; }
    if (!departure) { setFormError('Departure not found.'); return; }
    if (travelers > slots) { setFormError(`Only ${slots} slot(s) available.`); return; }

    // Field checks first — each problem is shown under its own field, and focus
    // moves to the first one.
    const travelDay = departure.startDate.slice(0, 10);
    const stayRule = { required: true, min: today, minMessage: 'Choose today or a later date.' };
    const fieldErrors: Errors = { email: emailError(email), phone: phoneError(phone) };
    if (product?.category === 'HOTEL') {
      fieldErrors.checkIn = dateError(hotelCheckIn, 'a check-in date', stayRule);
      fieldErrors.checkOut = dateError(hotelCheckOut, 'a check-out date', stayRule) ?? stayOrderError(hotelCheckIn, hotelCheckOut);
      guestNames.forEach((name, i) => {
        fieldErrors[`guest-${i}`] = requiredText(name, `guest ${i + 1}’s full name`, { min: 2, max: 100 });
      });
    }
    if (product?.category === 'FLIGHT') {
      passengers.forEach((p, i) => {
        fieldErrors[`pax-${i}-name`] = requiredText(p.fullName, 'the passenger’s full name', { min: 2, max: 100 });
        fieldErrors[`pax-${i}-dob`] = dateError(p.dateOfBirth, 'a date of birth', {
          required: true,
          min: '1900-01-01',
          max: today,
          maxMessage: 'The date of birth can’t be in the future.',
        });
        if (flightInternational) {
          const passport = (p.passportNumber ?? '').trim();
          fieldErrors[`pax-${i}-passport`] = !passport
            ? 'Enter the passport number.'
            : PASSPORT_RE.test(passport) ? undefined : 'Passport numbers are 6–9 letters and digits.';
          fieldErrors[`pax-${i}-expiry`] = dateError(p.passportExpiry ?? '', 'the passport expiry date', {
            required: true,
            min: addDays(travelDay, 1),
            minMessage: 'The passport must still be valid after the travel date.',
          });
          fieldErrors[`pax-${i}-nationality`] = requiredText(p.nationality ?? '', 'the nationality', { min: 2, max: 60 });
        }
      });
    }
    for (const addon of product?.crossSells ?? []) {
      const state = selectedAddons[addon.id];
      if (!state?.checked || addon.category !== 'HOTEL') continue;
      fieldErrors[`addon-${addon.id}-checkIn`] = dateError(state.checkIn ?? '', 'a check-in date', stayRule);
      fieldErrors[`addon-${addon.id}-checkOut`] =
        dateError(state.checkOut ?? '', 'a check-out date', stayRule) ?? stayOrderError(state.checkIn ?? '', state.checkOut ?? '');
      for (let i = 0; i < travelers; i++) {
        fieldErrors[`addon-${addon.id}-guest-${i}`] = requiredText(state.guestNames?.[i] ?? '', `guest ${i + 1}’s full name`, { min: 2, max: 100 });
      }
    }
    if (!check(fieldErrors)) return;

    let selection: any = null;
    if (product?.category === 'FLIGHT') {
      const isInt = flightInternational;
      selection = {
        optionRef: `MOCK_YetiAirlines_YT-100_${pricePerPerson}_${currency}_${isInt ? 'true' : 'false'}`,
        passengers: passengers.map(p => ({
          fullName: p.fullName.trim(),
          gender: p.gender,
          dateOfBirth: p.dateOfBirth,
          ...(isInt ? {
            passportNumber: p.passportNumber?.trim().toUpperCase(),
            passportExpiry: p.passportExpiry,
            nationality: p.nationality?.trim()
          } : {})
        })),
        ...(isInt ? { cabinClass: flightCabin } : {}),
      };
    } else if (product?.category === 'HOTEL') {
      selection = {
        optionRef: `MOCK_${product.title.replace(/\s+/g, '')}_DeluxeRoom_${pricePerPerson * travelers}_${currency}_true`,
        property: product.title,
        roomType: 'Deluxe Room',
        checkIn: hotelCheckIn,
        checkOut: hotelCheckOut,
        guestNames: guestNames.map((n) => n.trim()),
        boardType: 'Bed & Breakfast',
        cancellationPolicy: 'Free Cancellation',
      };
    } else if (product?.category === 'BUS') {
      if (selectedSeats.length === 0) {
        setFormError('Please select at least one seat.');
        return;
      }
      if (selectedSeats.length !== travelers) {
        setFormError(`Please select exactly ${travelers} seat(s).`);
        return;
      }
      if (!boardingPoint || !dropoffPoint) {
        setFormError('Please select boarding and dropoff points.');
        return;
      }
      selection = {
        optionRef: `MOCK_NepalExpressBusLines_BA-PA-9988_${pricePerPerson * travelers}_${currency}`,
        operatorName: 'Nepal Express Bus Lines',
        busClass: 'Deluxe AC',
        seatNumbers: selectedSeats,
        boardingPoint,
        dropoffPoint,
        travelDateTime: departure.startDate,
      };
    }
    const addonsPayload: any[] = [];
    if (product?.crossSells) {
      for (const addon of product.crossSells) {
        const state = selectedAddons[addon.id];
        if (state && state.checked) {
          const addonDep = addon.departures.find((d: any) => d.id === state.departureId);
          if (!addonDep) {
            setFormError(`Please select a departure date for add-on ${addon.title}`);
            return;
          }

          const addonLocalPrice = addonDep.priceAmount ?? addon.priceAmount ?? 0;
          const addonLocalCurrency = addonDep.priceCurrency ?? 'NPR';
          const addonForeignPrice = addonDep.foreignPriceAmount ?? addon.foreignPriceAmount ?? null;
          const addonUseForeign = visitorType === 'international' && addonForeignPrice !== null;
          const addonPrice = addonUseForeign ? addonForeignPrice : addonLocalPrice;
          const addonCurrency = addonUseForeign ? 'USD' : addonLocalCurrency;

          if (addonCurrency !== currency) {
            setFormError(`Cannot combine ${addonCurrency} add-on ${addon.title} with a ${currency} booking. Please match currencies.`);
            return;
          }

          let addonSelection: any = null;
          if (addon.category === 'HOTEL') {
            addonSelection = {
              optionRef: `MOCK_${addon.title.replace(/\s+/g, '')}_DeluxeRoom_${addonPrice * travelers}_${addonCurrency}_true`,
              property: addon.title,
              roomType: 'Deluxe Room',
              checkIn: state.checkIn,
              checkOut: state.checkOut,
              guestNames: (state.guestNames ?? []).slice(0, travelers).map((n: string) => n.trim()),
              boardType: 'Bed & Breakfast',
              cancellationPolicy: 'Free Cancellation',
            };
          } else if (addon.category === 'BUS') {
            if (!state.selectedSeats || state.selectedSeats.length === 0) {
              setFormError(`Please select at least one seat for bus add-on ${addon.title}`);
              return;
            }
            if (state.selectedSeats.length !== travelers) {
              setFormError(`Please select exactly ${travelers} seat(s) for bus add-on ${addon.title}`);
              return;
            }
            addonSelection = {
              optionRef: `MOCK_NepalExpressBusLines_BA-PA-9988_${addonPrice * travelers}_${addonCurrency}`,
              operatorName: 'Nepal Express Bus Lines',
              busClass: 'Deluxe AC',
              seatNumbers: state.selectedSeats,
              boardingPoint: state.boardingPoint,
              dropoffPoint: state.dropoffPoint,
              travelDateTime: addonDep.startDate,
            };
          }

          addonsPayload.push({
            departureId: state.departureId,
            numberOfTravelers: travelers,
            selection: addonSelection,
          });
        }
      }
    }

    const finalSelection = {
      ...selection,
      addons: addonsPayload,
    };

    setSubmitting(true);
    try {
      const b = await bookingsApi.create(
        {
          departureId,
          numberOfTravelers: travelers,
          contactEmail: email.trim(),
          contactPhone: phone.trim(),
          notes: notes.trim() || undefined,
          pricingTier: visitorType === 'international' ? 'INTERNATIONAL' : 'NEPALI',
          promoCode: appliedCode || undefined,
          loyaltyPointsToRedeem: loyaltyApplied > 0 ? loyaltyApplied : undefined,
          selection: finalSelection,
        },
        token,
      );
      setBooking(b);
      setStep('payment');
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Step 2: initiate payment ───────────────────────────────────────────────
  async function handlePay() {
    if (!booking || !token) return;
    setFormError('');
    setSubmitting(true);
    try {
      const result = await paymentsApi.initiate({ bookingId: booking.id, provider }, token);
      setPayResult(result);

      if (provider === 'FAKE') {
        setStep('mock-gateway');
      } else if (result.redirectUrl) {
        // Khalti and card checkout: continue on the gateway's own page.
        localStorage.setItem('yatra_paymentId', result.paymentId);
        window.location.href = result.redirectUrl;
      } else if (result.submitUrl && result.formData) {
        // eSewa / ConnectIPS: submit hidden form
        localStorage.setItem('yatra_paymentId', result.paymentId);
        setTimeout(() => esewaFormRef.current?.submit(), 100);
      }
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Payment initiation failed.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Step 3: verify FAKE payment ───────────────────────────────────────────
  async function handleFakeVerify(succeed: boolean) {
    if (!payResult || !booking || !token) return;
    setStep('verifying');
    const ref = succeed ? (payResult.providerReference ?? '') : `FAIL_${payResult.providerReference}`;
    try {
      await paymentsApi.verify({ paymentId: payResult.paymentId, providerReference: ref }, token);
      router.push(`/bookings/${booking.id}?verified=1`);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Verification failed.');
      setStep('mock-gateway');
    }
  }

  // ── Loading / error states ────────────────────────────────────────────────

  if (authLoading) return <PageShell><Spinner /></PageShell>;
  if (!user)       return <PageShell><Spinner /></PageShell>; // redirect in progress

  if (pageError) {
    return (
      <PageShell>
        <div className="text-center py-20">
          <p className="text-brand-500 font-medium">{pageError}</p>
          <Link href="/catalog" className="mt-4 inline-block text-sm text-brand-500 hover:underline">← Back to catalog</Link>
        </div>
      </PageShell>
    );
  }

  if (resumeBookingId && !booking) {
    return <PageShell><Spinner /></PageShell>;
  }

  // Steps after the booking exists only need the booking itself.
  // ── STEP: verifying ────────────────────────────────────────────────────────
  if (step === 'verifying') {
    return (
      <PageShell>
        <div className="text-center py-20">
          <Spinner />
          <p className="mt-4 text-navy-800/70">Verifying your payment…</p>
        </div>
      </PageShell>
    );
  }

  // ── STEP: mock-gateway ─────────────────────────────────────────────────────
  if (step === 'mock-gateway' && payResult) {
    return (
      <PageShell>
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-none shadow-card border-2 border-dashed border-sand-300 p-8 text-center">
            <p className="mb-4 inline-block bg-sand-200 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-navy-800">Test gateway</p>
            <h2 className="text-xl font-bold text-navy-800 mb-1">Test Payment Gateway</h2>
            <p className="text-sm text-navy-800/55 mb-2">Booking: {booking?.id}</p>
            <p className="text-lg font-semibold text-navy-800 mb-6">
              {booking && formatPrice(consolidatedBookingAmount, booking.totalCurrency)}
            </p>
            <p className="text-xs text-navy-800/45 mb-6">
              This is a sandbox. No real money is charged.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleFakeVerify(true)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-none transition-colors"
              >
                Simulate success
              </button>
              <button
                onClick={() => handleFakeVerify(false)}
                className="flex-1 bg-brand-500 hover:bg-brand-500 text-white font-semibold py-3 rounded-none transition-colors"
              >
                Simulate failure
              </button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  // ── STEP: payment selection ────────────────────────────────────────────────
  if (step === 'payment' && booking) {
    return (
      <PageShell>
        {/* eSewa hidden form — submitted programmatically */}
        {payResult?.submitUrl && payResult.formData && (
          <form ref={esewaFormRef} action={payResult.submitUrl} method="POST" className="hidden">
            {Object.entries(payResult.formData).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
          </form>
        )}

        <div className="max-w-lg mx-auto">
          {/* Booking summary card */}
          <div className="bg-green-50 border border-green-200 rounded-none p-5 mb-6">
            <p className="text-green-700 font-semibold text-sm mb-3">✓ Booking created</p>
            <div className="text-sm text-navy-800/80 space-y-1">
              <p><span className="font-medium">Tour:</span> {booking.package.title}</p>
              <p><span className="font-medium">Departure:</span> {formatDate(booking.departure.startDate)}</p>
              <p><span className="font-medium">Travelers:</span> {booking.numberOfTravelers}</p>
              {booking.permitFeeAmount > 0 && (
                <p className="text-amber-700">
                  <span className="font-medium">Permit fee</span> ({booking.permitFeeDays} day{booking.permitFeeDays > 1 ? 's' : ''}):
                  {' '}{formatPrice(booking.permitFeeAmount, 'NPR')}
                </p>
              )}
              <p className="text-lg font-bold text-navy-800 mt-2">
                Total: {formatPrice(consolidatedBookingAmount, booking.totalCurrency)}
              </p>
              <p className="text-xs text-navy-800/45 mt-1">
                Computed server-side — ref: {booking.id.slice(0, 12)}…
              </p>
            </div>
          </div>

          {/* Provider selection */}
          <h2 className="text-lg font-bold text-navy-800 mb-3">Choose payment method</h2>
          <div className="space-y-2 mb-6">
            {providersFor(booking.totalCurrency).map((p) => (
              <label key={p.id} className={`flex items-center gap-3 p-4 rounded-none border-2 cursor-pointer transition-colors ${provider === p.id ? 'border-brand-500 bg-brand-50' : 'border-sand-200 hover:border-sand-300'}`}>
                <input
                  type="radio"
                  name="provider"
                  value={p.id}
                  checked={provider === p.id}
                  onChange={() => setProvider(p.id)}
                  className="accent-brand-500"
                />
                <span className="flex w-[7.5rem] shrink-0 gap-1.5">
                  {p.logos.length ? (
                    p.logos.map((brand) => (
                      <span key={brand} className="min-w-0 flex-1">
                        <PaymentLogo brand={brand} size="compact" />
                      </span>
                    ))
                  ) : (
                    <span className="flex h-9 flex-1 items-center justify-center bg-sand-200 text-[10px] font-extrabold uppercase tracking-wide text-navy-800">Test</span>
                  )}
                </span>
                <div>
                  <p className="font-semibold text-navy-800 text-sm">{p.label}</p>
                  <p className="text-xs text-navy-800/55">{p.desc}</p>
                </div>
              </label>
            ))}
          </div>

          {formError && (
            <div className="mb-4 px-4 py-3 bg-brand-50 border border-brand-500/30 rounded-none text-red-700 text-sm">
              {formError}
            </div>
          )}

          <button
            onClick={handlePay}
            disabled={submitting}
            className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-none transition-colors"
          >
            {submitting ? 'Initiating payment…' : `Pay with ${PROVIDERS.find(p => p.id === provider)?.label}`}
          </button>
        </div>
      </PageShell>
    );
  }

  if (!product) {
    return <PageShell><Spinner /></PageShell>;
  }

  // ── STEP: pick a departure (when none is pre-selected from URL) ────────────
  if (!departure) {
    const upcoming = product.departures
      .filter((d) => new Date(d.startDate) >= new Date())
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    // Auto-select if prefillDate is close to one departure
    const matchedDep = prefillDate
      ? upcoming.find((d) => d.startDate.slice(0, 10) >= prefillDate) ?? upcoming[0]
      : null;

    if (matchedDep && upcoming.length === 1) {
      setSelectedDepId(matchedDep.id);
      return <PageShell><Spinner /></PageShell>;
    }

    return (
      <PageShell>
        <div className="max-w-2xl mx-auto">
          <Link href={`/catalog/${product.slug}`} className="text-xs text-brand-500 hover:underline mb-4 block">
            ← Back to {product.title}
          </Link>

          <div className="bg-white rounded-none shadow-card border border-sand-100 p-6 mb-4">
            <h2 className="text-lg font-bold text-navy-800 mb-1">Select a departure date</h2>
            <p className="text-sm text-navy-800/55 mb-5">
              {prefillDate ? `Showing departures on or after ${prefillDate}` : 'Choose your preferred departure below'}
            </p>

            {upcoming.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-navy-800/55 text-sm">No upcoming departures available.</p>
                <p className="text-xs text-navy-800/45 mt-1">Please check back soon or contact us.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((dep) => {
                  const slots  = availableSlots(dep.totalSlots, dep.bookedSlots);
                  const price  = dep.priceAmount ?? product.priceAmount;
                  const cur    = dep.priceCurrency ?? product.priceCurrency;
                  const isFull = slots === 0;
                  const isMatch = matchedDep?.id === dep.id;

                  return (
                    <button
                      key={dep.id}
                      disabled={isFull}
                      onClick={() => setSelectedDepId(dep.id)}
                      className={`w-full text-left flex items-center justify-between p-4 rounded-none border-2 transition-all ${
                        isFull
                          ? 'border-sand-100 bg-sand-50 opacity-60 cursor-not-allowed'
                          : isMatch
                          ? 'border-brand-500 bg-brand-50 hover:border-brand-500'
                          : 'border-sand-200 bg-white hover:border-brand-500/50 hover:bg-brand-50/50'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-navy-800 text-sm">
                          {formatDate(dep.startDate)}
                          {isMatch && !isFull && (
                            <span className="ml-2 text-xs font-bold text-brand-500 bg-brand-50 px-2 py-0.5 rounded-none">Closest match</span>
                          )}
                        </p>
                        <p className="text-xs text-navy-800/55 mt-0.5">to {formatDate(dep.endDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-navy-800 text-sm">{formatPrice(price, cur)}</p>
                        <p className={`text-xs mt-0.5 ${isFull ? 'text-navy-800/45' : slots <= 3 ? 'text-red-600 font-semibold' : 'text-navy-800/45'}`}>
                          {isFull ? 'Fully booked' : slots <= 3 ? `${slots} spot${slots > 1 ? 's' : ''} left` : `${slots} spots`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </PageShell>
    );
  }

  // ── STEP: booking form ─────────────────────────────────────────────────────
  return (
    <PageShell>
      <div className="max-w-2xl mx-auto">
        {/* Trip summary */}
        <div className="bg-white rounded-none shadow-card border border-sand-100 p-5 mb-6">
          <Link href={`/catalog/${product.slug}`} className="text-xs text-brand-500 hover:underline mb-2 block">
            ← {product.title}
          </Link>
          <div className="flex flex-wrap gap-4 text-sm text-navy-800/80">
            <span>{formatDate(departure.startDate)} → {formatDate(departure.endDate)}</span>
            <span>{product.location}</span>
            <span>{slots} spots left</span>
          </div>
          <div className="mt-3">
            <span className="text-xs text-navy-800/45">Price per person</span>
            <p className="text-xl font-bold text-navy-800">{formatPrice(pricePerPerson, currency)}</p>
          </div>
        </div>

        {/* Booking form */}
        <div className="bg-white rounded-none shadow-card border border-sand-100 p-6">
          <h1 className="text-xl font-bold text-navy-800 mb-5">Complete your booking</h1>

          {formError && (
            <div ref={formErrorRef} role="alert" className="mb-4 px-4 py-3 bg-brand-50 border border-brand-500/30 rounded-none text-red-700 text-sm">
              {formError}
            </div>
          )}

          <form ref={formRef} onSubmit={handleBookingSubmit} noValidate className="space-y-6">
            {/* Travelers / Seat Selection */}
            {product.category !== 'BUS' ? (
              <div>
                <label className="block text-sm font-medium text-navy-800/80 mb-1">
                  Number of travelers
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTravelers(Math.max(1, travelers - 1))}
                    className="w-9 h-9 rounded-none border border-sand-300 text-navy-800/80 font-bold hover:bg-sand-50 transition-colors"
                  >
                    −
                  </button>
                  <span className="text-xl font-bold w-8 text-center">{travelers}</span>
                  <button
                    type="button"
                    onClick={() => setTravelers(Math.min(slots, travelers + 1))}
                    className="w-9 h-9 rounded-none border border-sand-300 text-navy-800/80 font-bold hover:bg-sand-50 transition-colors"
                  >
                    +
                  </button>
                  <span className="text-sm text-navy-800/55 ml-2">× {formatPrice(pricePerPerson, currency)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-b border-sand-100 pb-4">
                <div>
                  <label className="block text-sm font-medium text-navy-800/80 mb-2">
                    Select Seats (Selected: {selectedSeats.length})
                  </label>
                  {loadingSeats ? (
                    <Spinner />
                  ) : (
                    <div className="border border-sand-200 rounded-none p-6 bg-sand-50 max-w-sm mx-auto shadow-inner">
                      {/* Bus cabin driver side at front */}
                      <div className="flex justify-between items-center mb-6 pb-2 border-b border-sand-200">
                        <span className="text-xs font-bold text-navy-800/45 uppercase">Front</span>
                        <span className="text-sm font-bold text-navy-800/70">Driver</span>
                      </div>
                      
                      {/* 15 rows of 2 seats (Left column A, Right column B) */}
                      <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                        {Array.from({ length: 15 }, (_, i) => i + 1).map((row) => {
                          const seatA = `A${row}`;
                          const seatB = `B${row}`;
                          const statusA = busSeats[seatA] || 'available';
                          const statusB = busSeats[seatB] || 'available';

                          return (
                            <div key={row} className="flex justify-between items-center gap-4">
                              <button
                                type="button"
                                disabled={statusA === 'occupied'}
                                onClick={() => handleSeatClick(seatA)}
                                className={`w-12 h-10 rounded-none border text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                                  statusA === 'occupied'
                                    ? 'bg-sand-200 border-sand-200 text-navy-800/45 cursor-not-allowed'
                                    : selectedSeats.includes(seatA)
                                    ? 'bg-brand-500 border-brand-500 text-white shadow-card'
                                    : 'bg-white border-sand-300 text-navy-800/70 hover:border-brand-500 hover:text-brand-600'
                                }`}
                              >
                                {seatA}
                              </button>
                              <button
                                type="button"
                                disabled={statusB === 'occupied'}
                                onClick={() => handleSeatClick(seatB)}
                                className={`w-12 h-10 rounded-none border text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                                  statusB === 'occupied'
                                    ? 'bg-sand-200 border-sand-200 text-navy-800/45 cursor-not-allowed'
                                    : selectedSeats.includes(seatB)
                                    ? 'bg-brand-500 border-brand-500 text-white shadow-card'
                                    : 'bg-white border-sand-300 text-navy-800/70 hover:border-brand-500 hover:text-brand-600'
                                }`}
                              >
                                {seatB}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      
                      <div className="flex gap-4 justify-center mt-6 pt-4 border-t border-sand-200 text-xs text-navy-800/55">
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-none bg-white border border-sand-300 inline-block"></span> Available</span>
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-none bg-brand-500 inline-block"></span> Selected</span>
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-none bg-sand-200 inline-block"></span> Booked</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-navy-800/80 mb-1">Boarding Point</label>
                    <select
                      value={boardingPoint}
                      onChange={(e) => setBoardingPoint(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                    >
                      <option value="Kalanki">Kalanki (Kathmandu)</option>
                      <option value="Gongabu Bus Park">Gongabu Bus Park (Kathmandu)</option>
                      <option value="Swayambhu">Swayambhu (Kathmandu)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-navy-800/80 mb-1">Dropoff Point</label>
                    <select
                      value={dropoffPoint}
                      onChange={(e) => setDropoffPoint(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                    >
                      <option value="Lakeside Pokhara">Lakeside (Pokhara)</option>
                      <option value="Pokhara Bus Park">Tourist Bus Park (Pokhara)</option>
                      <option value="Mugling">Mugling</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Custom Hotel Fields */}
            {product.category === 'HOTEL' && (
              <div className="space-y-4 border-b border-sand-100 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-navy-800/80 mb-1">Check-In Date</label>
                    <input
                      type="date"
                      suppressHydrationWarning
                      value={hotelCheckIn}
                      onChange={(e) => { setHotelCheckIn(e.target.value); if (hotelCheckOut && hotelCheckOut <= e.target.value) setHotelCheckOut(''); clear('checkIn', 'checkOut'); }}
                      min={today}
                      required
                      className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                      {...fieldProps('checkIn')}
                    />
                    {errorFor('checkIn')}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-navy-800/80 mb-1">Check-Out Date</label>
                    <input
                      type="date"
                      suppressHydrationWarning
                      value={hotelCheckOut}
                      onChange={(e) => { setHotelCheckOut(e.target.value); clear('checkIn', 'checkOut'); }}
                      min={nextDay(hotelCheckIn)}
                      max={hotelCheckIn ? addDays(hotelCheckIn, MAX_NIGHTS) : undefined}
                      required
                      className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                      {...fieldProps('checkOut')}
                    />
                    {errorFor('checkOut')}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-sm font-medium text-navy-800/80">Guest Names</label>
                  {guestNames.map((name, i) => (
                    <div key={i}>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                          const next = [...guestNames];
                          next[i] = e.target.value;
                          setGuestNames(next);
                          clear(`guest-${i}`);
                        }}
                        placeholder={`Guest ${i + 1} Full Name`}
                        aria-label={`Guest ${i + 1} full name`}
                        required
                        maxLength={100}
                        autoComplete={i === 0 ? 'name' : 'off'}
                        className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                        {...fieldProps(`guest-${i}`)}
                      />
                      {errorFor(`guest-${i}`)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Flight Fields */}
            {product.category === 'FLIGHT' && (
              <div className="space-y-4 border-b border-sand-100 pb-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                  <label className="block text-sm font-bold text-navy-800">Passenger Information</label>
                  <div className="flex gap-4 border-b border-sand-100 pb-1">
                    <button
                      type="button"
                      onClick={() => setFlightInternational(false)}
                      className={`text-xs font-bold pb-1.5 transition-all relative cursor-pointer outline-none ${
                        !flightInternational
                          ? 'text-brand-500 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-500'
                          : 'text-navy-800/55 hover:text-navy-800/80'
                      }`}
                    >
                      Domestic Flight
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlightInternational(true)}
                      className={`text-xs font-bold pb-1.5 transition-all relative cursor-pointer outline-none ${
                        flightInternational
                          ? 'text-brand-500 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-brand-500'
                          : 'text-navy-800/55 hover:text-navy-800/80'
                      }`}
                    >
                      International Flight
                    </button>
                  </div>
                </div>

                {flightInternational && (
                  <div className="flex items-center gap-3 bg-brand-50/55 border border-brand-500/20/50 rounded-none px-4 py-2.5 text-left w-fit">
                    <label className="text-sm font-semibold text-navy-800/80">Cabin Class:</label>
                    <select
                      value={flightCabin}
                      onChange={(e) => setFlightCabin(e.target.value)}
                      className="text-xs font-semibold text-navy-800/70 bg-white border border-sand-300 rounded-none px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                    >
                      <option value="economy">Economy Class</option>
                      <option value="premium">Premium Class</option>
                      <option value="business">Business Class</option>
                      <option value="first">First Class</option>
                    </select>
                  </div>
                )}
                {passengers.map((p, i) => {
                  const isInt = flightInternational;
                  return (
                    <div key={i} className="border border-sand-200 rounded-none p-4 space-y-3 bg-sand-50 text-left">
                      <h3 className="text-sm font-bold text-navy-800">Passenger {i + 1}</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-navy-800/55 mb-1">Full Name</label>
                          <input
                            type="text"
                            value={p.fullName}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], fullName: e.target.value };
                              setPassengers(next);
                              clear(`pax-${i}-name`);
                            }}
                            required
                            maxLength={100}
                            placeholder="As in ID"
                            {...fieldProps(`pax-${i}-name`)}
                            className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                          />
                          {errorFor(`pax-${i}-name`)}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-navy-800/55 mb-1">Gender</label>
                          <select
                            value={p.gender}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], gender: e.target.value as any };
                              setPassengers(next);
                            }}
                            className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-navy-800/55 mb-1">Date of Birth</label>
                          <input
                            type="date"
                            value={p.dateOfBirth}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], dateOfBirth: e.target.value };
                              setPassengers(next);
                              clear(`pax-${i}-dob`);
                            }}
                            suppressHydrationWarning
                            min="1900-01-01"
                            max={today}
                            required
                            className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                            {...fieldProps(`pax-${i}-dob`)}
                          />
                          {errorFor(`pax-${i}-dob`)}
                        </div>
                      </div>
                      {isInt && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-navy-800/55 mb-1">Passport Number</label>
                            <input
                              type="text"
                              value={p.passportNumber || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], passportNumber: e.target.value.toUpperCase() };
                                setPassengers(next);
                                clear(`pax-${i}-passport`);
                              }}
                              required
                              maxLength={9}
                              autoCapitalize="characters"
                              placeholder="e.g. PA1234567"
                              className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm uppercase focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                              {...fieldProps(`pax-${i}-passport`)}
                            />
                            {errorFor(`pax-${i}-passport`)}
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-navy-800/55 mb-1">Passport Expiry</label>
                            <input
                              type="date"
                              value={p.passportExpiry || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], passportExpiry: e.target.value };
                                setPassengers(next);
                                clear(`pax-${i}-expiry`);
                              }}
                              suppressHydrationWarning
                              min={departure ? addDays(departure.startDate.slice(0, 10), 1) : today}
                              required
                              className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                              {...fieldProps(`pax-${i}-expiry`)}
                            />
                            {errorFor(`pax-${i}-expiry`)}
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-navy-800/55 mb-1">Nationality</label>
                            <input
                              type="text"
                              value={p.nationality || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], nationality: e.target.value };
                                setPassengers(next);
                                clear(`pax-${i}-nationality`);
                              }}
                              required
                              maxLength={60}
                              placeholder="e.g. Nepalese"
                              className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                              {...fieldProps(`pax-${i}-nationality`)}
                            />
                            {errorFor(`pax-${i}-nationality`)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Add-ons (Amazon-style) ── */}
            {product.crossSells && product.crossSells.length > 0 && (
              <div className="border-t border-sand-100 pt-6">
                {/* Header */}
                <div className="flex items-center gap-2 mb-1">
                  
                  <h3 className="text-base font-extrabold text-navy-800">Enhance your experience</h3>
                </div>
                <p className="text-xs text-navy-800/45 mb-4">
                  Frequently added together with <span className="font-semibold text-navy-800/80">{product.title}</span>
                </p>

                <div className="space-y-3">
                  {product.crossSells.map((addon) => {
                    const state = selectedAddons[addon.id] || { checked: false, departureId: '' };
                    const isChecked = state.checked;
                    const defaultDep = addon.departures?.[0];
                    const chosenDep = addon.departures?.find((d: any) => d.id === state.departureId) || defaultDep;

                    const typeLabel = categoryInfo(addon.category).label;

                    const localPrice = chosenDep?.priceAmount ?? addon.priceAmount ?? 0;
                    const localCurrency = chosenDep?.priceAmount != null ? chosenDep.priceCurrency : addon.priceCurrency ?? 'NPR';
                    const foreignPrice = chosenDep?.foreignPriceAmount ?? addon.foreignPriceAmount ?? null;
                    const useForeign = visitorType === 'international' && foreignPrice !== null;
                    const resolvedAddonPrice = useForeign ? foreignPrice : localPrice;
                    const resolvedAddonCurrency = useForeign ? 'USD' : localCurrency;
                    const isCurrencyMatch = resolvedAddonCurrency === currency;

                    return (
                      <div key={addon.id}
                        className={`rounded-none border-2 transition-all ${isChecked ? 'border-brand-500 bg-brand-50/30 shadow-card' : 'border-sand-200 bg-white hover:border-sand-300'}`}
                      >
                        {/* Card header — always visible */}
                        <label htmlFor={`addon-${addon.id}`}
                          className="flex items-start gap-3 p-4 cursor-pointer"
                        >
                          {/* Thumbnail */}
                          {addon.images?.[0] && (
                            <div className="h-16 w-16 shrink-0 overflow-hidden bg-sand-100">
                              <SmartImage src={addon.images[0]} alt="" width={64} height={64} sizes="64px" className="h-full w-full object-cover" />
                            </div>
                          )}

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-navy-800/45">
                                  {typeLabel}
                                </span>
                                <p className="font-bold text-navy-800 text-sm leading-snug mt-0.5 line-clamp-1">
                                  {addon.title}
                                </p>
                                <p className="text-xs text-navy-800/55 mt-0.5">{addon.location}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-base font-extrabold text-navy-800">
                                  +{formatPrice(resolvedAddonPrice * travelers, resolvedAddonCurrency)}
                                </p>
                                <p className="text-[10px] text-navy-800/45">{formatPrice(resolvedAddonPrice, resolvedAddonCurrency)}/person</p>
                                {!isCurrencyMatch && (
                                  <p className="text-[9px] font-semibold text-red-600 mt-1">
                                    Mismatched currency ({resolvedAddonCurrency})
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Checkbox */}
                          <input
                            type="checkbox"
                            id={`addon-${addon.id}`}
                            checked={isChecked}
                            disabled={!isCurrencyMatch}
                            onChange={(e) => toggleAddon(addon.id, e.target.checked)}
                            className="w-5 h-5 accent-brand-500 rounded-none cursor-pointer shrink-0 mt-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                          />
                        </label>

                        {isChecked && (
                          <div className="border-t border-dashed border-brand-500/30 mx-4 pb-4 pt-3 space-y-4">
                            {/* Date / Departure selection */}
                            {addon.departures && addon.departures.length > 0 ? (
                              <div>
                                <label className="block text-xs font-semibold text-navy-800/70 mb-1">Select Dates / Run</label>
                                <select
                                  value={state.departureId}
                                  onChange={(e) => handleAddonDepartureChange(addon.id, e.target.value)}
                                  className="w-full px-3 py-2 border border-sand-300 rounded-none text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                >
                                  {addon.departures.map((d: any) => (
                                    <option key={d.id} value={d.id}>
                                      {formatDate(d.startDate)} → {formatDate(d.endDate)} ({(() => { const p = addonUnitPrice(addon, d); return formatPrice(p.amount, p.currency); })()} per person)
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <p className="text-xs text-red-600 font-medium">No active departures available for this product.</p>
                            )}

                            {/* Category Specific Inputs */}
                            {addon.category === 'HOTEL' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-navy-800/55 mb-1">Check-In</label>
                                    <input
                                      type="date"
                                      value={state.checkIn || ''}
                                      onChange={(e) => {
                                        setSelectedAddons(prev => ({
                                          ...prev,
                                          [addon.id]: { ...prev[addon.id], checkIn: e.target.value, checkOut: prev[addon.id]?.checkOut && prev[addon.id].checkOut! <= e.target.value ? '' : prev[addon.id]?.checkOut }
                                        }));
                                        clear(`addon-${addon.id}-checkIn`, `addon-${addon.id}-checkOut`);
                                      }}
                                      suppressHydrationWarning
                                      min={today}
                                      required
                                      className="w-full px-3 py-2 border border-sand-300 rounded-none text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                      {...fieldProps(`addon-${addon.id}-checkIn`)}
                                    />
                                    {errorFor(`addon-${addon.id}-checkIn`)}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-navy-800/55 mb-1">Check-Out</label>
                                    <input
                                      type="date"
                                      value={state.checkOut || ''}
                                      onChange={(e) => {
                                        setSelectedAddons(prev => ({
                                          ...prev,
                                          [addon.id]: { ...prev[addon.id], checkOut: e.target.value }
                                        }));
                                        clear(`addon-${addon.id}-checkIn`, `addon-${addon.id}-checkOut`);
                                      }}
                                      suppressHydrationWarning
                                      min={nextDay(state.checkIn || '')}
                                      max={state.checkIn ? addDays(state.checkIn, MAX_NIGHTS) : undefined}
                                      required
                                      className="w-full px-3 py-2 border border-sand-300 rounded-none text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                      {...fieldProps(`addon-${addon.id}-checkOut`)}
                                    />
                                    {errorFor(`addon-${addon.id}-checkOut`)}
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <label className="block text-xs font-semibold text-navy-800/70">Guest Names</label>
                                  {Array.from({ length: travelers }).map((_, i) => (
                                    <div key={i}>
                                    <input
                                      type="text"
                                      value={state.guestNames?.[i] || ''}
                                      onChange={(e) => {
                                        setSelectedAddons(prev => {
                                          const names = [...(prev[addon.id]?.guestNames || [])];
                                          names[i] = e.target.value;
                                          return {
                                            ...prev,
                                            [addon.id]: { ...prev[addon.id], guestNames: names }
                                          };
                                        });
                                        clear(`addon-${addon.id}-guest-${i}`);
                                      }}
                                      placeholder={`Guest ${i + 1} Full Name`}
                                      aria-label={`${addon.title}: guest ${i + 1} full name`}
                                      required
                                      maxLength={100}
                                      className="w-full px-3 py-2 border border-sand-300 rounded-none text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                      {...fieldProps(`addon-${addon.id}-guest-${i}`)}
                                    />
                                    {errorFor(`addon-${addon.id}-guest-${i}`)}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {addon.category === 'BUS' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-navy-800/55 mb-1">Boarding Point</label>
                                    <select
                                      value={state.boardingPoint || 'Kalanki'}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], boardingPoint: e.target.value }
                                      }))}
                                      className="w-full px-3 py-2 border border-sand-300 rounded-none text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                    >
                                      <option value="Kalanki">Kalanki (Kathmandu)</option>
                                      <option value="Gongabu Bus Park">Gongabu Bus Park (Kathmandu)</option>
                                      <option value="Swayambhu">Swayambhu (Kathmandu)</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-navy-800/55 mb-1">Dropoff Point</label>
                                    <select
                                      value={state.dropoffPoint || 'Lakeside Pokhara'}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], dropoffPoint: e.target.value }
                                      }))}
                                      className="w-full px-3 py-2 border border-sand-300 rounded-none text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-800"
                                    >
                                      <option value="Lakeside Pokhara">Lakeside (Pokhara)</option>
                                      <option value="Pokhara Bus Park">Tourist Bus Park (Pokhara)</option>
                                      <option value="Mugling">Mugling</option>
                                    </select>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-navy-800/70 mb-2">
                                    Select Seats (Select exactly {travelers} seat(s). Selected: {state.selectedSeats?.length || 0})
                                  </label>
                                  {state.loadingSeats ? (
                                    <Spinner />
                                  ) : (
                                    <div className="border border-sand-200 rounded-none p-4 bg-sand-50 max-w-[280px] mx-auto shadow-inner">
                                      <div className="flex justify-between items-center mb-4 pb-2 border-b border-sand-200">
                                        <span className="text-[10px] font-bold text-navy-800/45 uppercase">Front</span>
                                        <span className="text-[10px] font-bold text-navy-800/70">Driver</span>
                                      </div>
                                      
                                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                        {Array.from({ length: 15 }, (_, i) => i + 1).map((row) => {
                                          const seatA = `A${row}`;
                                          const seatB = `B${row}`;
                                          const statusA = state.busSeats?.[seatA] || 'available';
                                          const statusB = state.busSeats?.[seatB] || 'available';

                                          return (
                                            <div key={row} className="flex justify-between items-center gap-2">
                                              <button
                                                type="button"
                                                disabled={statusA === 'occupied'}
                                                onClick={() => handleAddonSeatClick(addon.id, seatA)}
                                                className={`w-9 h-8 rounded-none border text-[10px] font-bold transition-all flex items-center justify-center cursor-pointer ${
                                                  statusA === 'occupied'
                                                    ? 'bg-sand-200 border-sand-200 text-navy-800/45 cursor-not-allowed'
                                                    : state.selectedSeats?.includes(seatA)
                                                    ? 'bg-brand-500 border-brand-500 text-white shadow-card'
                                                    : 'bg-white border-sand-300 text-navy-800/70 hover:border-brand-500 hover:text-brand-600'
                                                }`}
                                              >
                                                {seatA}
                                              </button>
                                              <button
                                                type="button"
                                                disabled={statusB === 'occupied'}
                                                onClick={() => handleAddonSeatClick(addon.id, seatB)}
                                                className={`w-9 h-8 rounded-none border text-[10px] font-bold transition-all flex items-center justify-center cursor-pointer ${
                                                  statusB === 'occupied'
                                                    ? 'bg-sand-200 border-sand-200 text-navy-800/45 cursor-not-allowed'
                                                    : state.selectedSeats?.includes(seatB)
                                                    ? 'bg-brand-500 border-brand-500 text-white shadow-card'
                                                    : 'bg-white border-sand-300 text-navy-800/70 hover:border-brand-500 hover:text-brand-600'
                                                }`}
                                              >
                                                {seatB}
                                              </button>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live total */}
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-none px-5 py-4 text-white">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-white/70">Package ({travelers} traveler{travelers > 1 ? 's' : ''})</span>
                <span className="text-sm font-semibold">{formatPrice(totalAmount, currency)}</span>
              </div>
              {estimatedPermitFee > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-white/70">
                    Permit fee ({permitDaysEstimate} day{permitDaysEstimate > 1 ? 's' : ''} × {formatPrice(permitFeePerDay!, 'NPR')}/person)
                  </span>
                  <span className="text-sm font-semibold text-yellow-300">+{formatPrice(estimatedPermitFee, 'NPR')}</span>
                </div>
              )}
              {getAddonsTotal() > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-white/70">Add-ons</span>
                  <span className="text-sm font-semibold text-green-400">+{formatPrice(getAddonsTotal(), currency)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-white/70">Promo ({appliedCode})</span>
                  <span className="text-sm font-semibold text-green-400">−{formatPrice(promoDiscount, currency)}</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-white/70">Loyalty ({loyaltyApplied} pts)</span>
                  <span className="text-sm font-semibold text-yellow-300">−{formatPrice(loyaltyDiscount, 'NPR')}</span>
                </div>
              )}
              <div className="border-t border-white/10 pt-2 mt-2 flex justify-between items-center">
                <span className="text-sm font-bold">Estimated total</span>
                <span className="text-xl font-extrabold">{formatPrice(Math.max(0, displayTotalAmount + estimatedPermitFee - promoDiscount - loyaltyDiscount), currency)}</span>
              </div>
              <p className="text-[10px] text-navy-800/45 mt-1">Final amount verified server-side after booking</p>
            </div>

            {/* Contact */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-navy-800/80 mb-1">Contact email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clear('email'); }}
                  required
                  maxLength={254}
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  {...fieldProps('email')}
                />
                {errorFor('email')}
              </div>
              <div>
                <label className="block text-sm font-medium text-navy-800/80 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); clear('phone'); }}
                  required
                  maxLength={20}
                  autoComplete="tel"
                  placeholder="+977 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  {...fieldProps('phone')}
                />
                {errorFor('phone')}
              </div>
            </div>

            {/* Promo code */}
            {/* Percentage codes work in any currency; the API explains when a code is NPR-only. */}
              <div>
                <label className="block text-sm font-medium text-navy-800/80 mb-1">
                  Promo code <span className="text-navy-800/45 font-normal">(optional)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      if (appliedCode) { setAppliedCode(''); setPromoDiscount(0); setPromoStatus('idle'); setPromoMsg(''); }
                    }}
                    placeholder="Enter code"
                    className="flex-1 px-3.5 py-2.5 border border-sand-300 rounded-none text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500 uppercase"
                  />
                  <button
                    type="button"
                    disabled={!promoInput || promoStatus === 'checking'}
                    onClick={async () => {
                      setPromoStatus('checking');
                      setPromoMsg('');
                      const subtotal = promoBase; // the server discounts the main trip only
                      try {
                        const res = await fetch(`${API_BASE}/promo/validate`, {
                          method:  'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body:    JSON.stringify({ code: promoInput.trim(), bookingAmount: subtotal, currency }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.message ?? 'Invalid code');
                        setPromoDiscount(data.discount);
                        setAppliedCode(promoInput);
                        setPromoStatus('valid');
                        setPromoMsg(`Code applied! You save ${formatPrice(data.discount, currency)}`);
                      } catch (err) {
                        setPromoStatus('invalid');
                        setPromoMsg(err instanceof Error ? err.message : 'Invalid code');
                      }
                    }}
                    className="px-4 py-2.5 bg-navy-800 hover:bg-navy-950 disabled:opacity-50 text-white text-sm font-semibold rounded-none transition-colors"
                  >
                    {promoStatus === 'checking' ? '…' : 'Apply'}
                  </button>
                </div>
                {promoMsg && (
                  <p className={`text-xs mt-1 font-medium ${promoStatus === 'valid' ? 'text-green-600' : 'text-red-600'}`}>
                    {promoMsg}
                  </p>
                )}
              </div>

            {/* Loyalty points */}
            {currency === 'NPR' && loyaltyBalance !== null && loyaltyBalance > 0 && (
              <div>
                <label className="block text-sm font-medium text-navy-800/80 mb-1">
                  Loyalty points
                  <span className="text-navy-800/45 font-normal ml-1">(you have {loyaltyBalance} pts = {formatPrice(loyaltyBalance * 100, 'NPR')})</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={loyaltyBalance}
                    value={pointsInput}
                    onChange={(e) => {
                      setPointsInput(e.target.value);
                      if (loyaltyApplied) { setLoyaltyApplied(0); setLoyaltyDiscount(0); setLoyaltyStatus('idle'); setLoyaltyMsg(''); }
                    }}
                    placeholder="Points to redeem"
                    className="flex-1 px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    disabled={!pointsInput || loyaltyStatus === 'checking'}
                    onClick={async () => {
                      const pts = parseInt(pointsInput);
                      if (!pts || pts <= 0) return;
                      setLoyaltyStatus('checking');
                      setLoyaltyMsg('');
                      try {
                        const res = await fetch(`${API_BASE}/loyalty/redeem-preview`, {
                          method:  'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body:    JSON.stringify({ points: pts }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.message ?? 'Cannot redeem');
                        setLoyaltyDiscount(data.discountPaisa);
                        setLoyaltyApplied(pts);
                        setLoyaltyStatus('valid');
                        setLoyaltyMsg(`${pts} pts applied — saves ${formatPrice(data.discountPaisa, 'NPR')}`);
                      } catch (err) {
                        setLoyaltyStatus('invalid');
                        setLoyaltyMsg(err instanceof Error ? err.message : 'Cannot redeem');
                      }
                    }}
                    className="px-4 py-2.5 bg-navy-800 hover:bg-navy-950 disabled:opacity-50 text-white text-sm font-semibold rounded-none transition-colors"
                  >
                    {loyaltyStatus === 'checking' ? '…' : 'Apply'}
                  </button>
                </div>
                {loyaltyMsg && (
                  <p className={`text-xs mt-1 font-medium ${loyaltyStatus === 'valid' ? 'text-green-600' : 'text-red-600'}`}>
                    {loyaltyMsg}
                  </p>
                )}
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-navy-800/80 mb-1">
                Special requests <span className="text-navy-800/45 font-normal">(optional)</span>
              </label>
              <textarea
                value={notes}
                maxLength={1000}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Dietary requirements, accessibility needs, group details…"
                className="w-full px-3.5 py-2.5 border border-sand-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-none transition-colors"
            >
              {submitting ? 'Creating booking…' : 'Continue to payment'}
            </button>
          </form>
        </div>
      </div>
    </PageShell>
  );
}

// ── Helper components ──────────────────────────────────────────────────────────

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold text-navy-800 mb-8">Book your trip</h1>
      {children}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-brand-500/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );
}

export default function BookingNewPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <BookingNewInner />
    </Suspense>
  );
}
