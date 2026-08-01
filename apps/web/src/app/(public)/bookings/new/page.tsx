'use client';

import { Suspense } from 'react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useNationality } from '@/context/nationality';
import { catalogApi, bookingsApi, paymentsApi, type ProductDetail, type Booking, type PaymentInitResult, ApiError } from '@/lib/api';
import { formatPrice, formatDate, availableSlots } from '@/lib/format';

type Step = 'form' | 'payment' | 'mock-gateway' | 'verifying' | 'done';

const PROVIDERS = [
  ...(process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_FAKE_PAYMENTS === 'true'
    ? [{ id: 'FAKE', label: 'Test Payment', desc: 'Sandbox — no real money', emoji: '🧪' }]
    : []),
  { id: 'ESEWA',   label: 'eSewa',          desc: 'Pay with your eSewa wallet',  emoji: '🟢' },
  { id: 'KHALTI',  label: 'Khalti',         desc: 'Pay with your Khalti wallet', emoji: '🟣' },
];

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
  const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  const departureIdParam = searchParams.get('departure') ?? '';
  const productSlug      = searchParams.get('slug') ?? '';
  const prefillDate      = searchParams.get('date') ?? '';

  // Departure can be pre-selected via URL param or chosen on-page
  const [selectedDepId, setSelectedDepId] = useState(departureIdParam);
  const departureId = selectedDepId;

  const [product,  setProduct]  = useState<ProductDetail | null>(null);
  const [pageError, setPageError] = useState('');

  // Form fields
  const [travelers, setTravelers] = useState(1);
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

  const today = new Date().toISOString().split('T')[0];
  function nextDay(date: string) {
    if (!date) return today;
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }

  // Hotel states
  const [hotelCheckIn, setHotelCheckIn] = useState('');
  const [hotelCheckOut, setHotelCheckOut] = useState('');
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
      router.push(`/login?next=/bookings/new?slug=${productSlug}${departureId ? `&departure=${departureId}` : ''}`);
    }
  }, [authLoading, user, router, departureId, productSlug]);

  // Pre-fill email from auth
  useEffect(() => {
    if (user) setEmail(user.email);
  }, [user]);

  // Fetch product & departure info
  useEffect(() => {
    if (!productSlug) return;
    catalogApi.getBySlug(productSlug)
      .then(setProduct)
      .catch(() => setPageError('Could not load tour details. Please go back and try again.'));
  }, [productSlug]);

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
    if (!token) { router.push('/login'); return; }
    if (!departure) { setFormError('Departure not found.'); return; }
    if (travelers > slots) { setFormError(`Only ${slots} slot(s) available.`); return; }

    let selection: any = null;
    if (product?.category === 'FLIGHT') {
      const isInt = flightInternational;
      for (const p of passengers) {
        if (!p.fullName || !p.dateOfBirth) {
          setFormError('Please enter name and date of birth for all passengers.');
          return;
        }
        if (isInt && (!p.passportNumber || !p.passportExpiry || !p.nationality)) {
          setFormError('Passport details are required for international flights.');
          return;
        }
      }
      selection = {
        optionRef: `MOCK_YetiAirlines_YT-100_${pricePerPerson}_${currency}_${isInt ? 'true' : 'false'}`,
        passengers: passengers.map(p => ({
          fullName: p.fullName,
          gender: p.gender,
          dateOfBirth: p.dateOfBirth,
          ...(isInt ? {
            passportNumber: p.passportNumber,
            passportExpiry: p.passportExpiry,
            nationality: p.nationality
          } : {})
        })),
        ...(isInt ? { cabinClass: flightCabin } : {}),
      };
    } else if (product?.category === 'HOTEL') {
      for (const name of guestNames) {
        if (!name.trim()) {
          setFormError('Please enter guest name for all guests.');
          return;
        }
      }
      if (!hotelCheckIn || !hotelCheckOut) {
        setFormError('Please select check-in and check-out dates.');
        return;
      }
      selection = {
        optionRef: `MOCK_${product.title.replace(/\s+/g, '')}_DeluxeRoom_${pricePerPerson * travelers}_${currency}_true`,
        property: product.title,
        roomType: 'Deluxe Room',
        checkIn: hotelCheckIn,
        checkOut: hotelCheckOut,
        guestNames,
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
            if (!state.checkIn || !state.checkOut) {
              setFormError(`Please select check-in and check-out dates for ${addon.title}`);
              return;
            }
            if (!state.guestNames || state.guestNames.some((name: string) => !name.trim())) {
              setFormError(`Please enter guest names for all guests in ${addon.title}`);
              return;
            }
            addonSelection = {
              optionRef: `MOCK_${addon.title.replace(/\s+/g, '')}_DeluxeRoom_${addonPrice * travelers}_${addonCurrency}_true`,
              property: addon.title,
              roomType: 'Deluxe Room',
              checkIn: state.checkIn,
              checkOut: state.checkOut,
              guestNames: state.guestNames,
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
          contactEmail: email,
          contactPhone: phone,
          notes: notes || undefined,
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
      } else if (provider === 'KHALTI' && result.redirectUrl) {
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
          <p className="text-[#FF5B00] font-medium">{pageError}</p>
          <Link href="/catalog" className="mt-4 inline-block text-sm text-[#FF5B00] hover:underline">← Back to catalog</Link>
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
          <Link href={`/catalog/${product.slug}`} className="text-xs text-[#FF5B00] hover:underline mb-4 block">
            ← Back to {product.title}
          </Link>

          <div className="bg-white rounded-none shadow-sm border border-gray-100 p-6 mb-4">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Select a departure date</h2>
            <p className="text-sm text-gray-500 mb-5">
              {prefillDate ? `Showing departures on or after ${prefillDate}` : 'Choose your preferred departure below'}
            </p>

            {upcoming.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">No upcoming departures available.</p>
                <p className="text-xs text-gray-400 mt-1">Please check back soon or contact us.</p>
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
                          ? 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                          : isMatch
                          ? 'border-[#FF5B00] bg-[#FFF4EE] hover:border-[#FF5B00]'
                          : 'border-gray-200 bg-white hover:border-[#FF5B00]/50 hover:bg-[#FFF4EE]/50'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">
                          {formatDate(dep.startDate)}
                          {isMatch && !isFull && (
                            <span className="ml-2 text-xs font-bold text-[#FF5B00] bg-red-100 px-2 py-0.5 rounded-none">Closest match</span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">to {formatDate(dep.endDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900 text-sm">{formatPrice(price, cur)}</p>
                        <p className={`text-xs mt-0.5 ${isFull ? 'text-gray-400' : slots <= 3 ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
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

  // ── STEP: verifying ────────────────────────────────────────────────────────
  if (step === 'verifying') {
    return (
      <PageShell>
        <div className="text-center py-20">
          <Spinner />
          <p className="mt-4 text-gray-600">Verifying your payment…</p>
        </div>
      </PageShell>
    );
  }

  // ── STEP: mock-gateway ─────────────────────────────────────────────────────
  if (step === 'mock-gateway' && payResult) {
    return (
      <PageShell>
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-none shadow-lg border-2 border-dashed border-gray-300 p-8 text-center">
            <p className="text-4xl mb-4">🧪</p>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Test Payment Gateway</h2>
            <p className="text-sm text-gray-500 mb-2">Booking: {booking?.id}</p>
            <p className="text-lg font-semibold text-gray-800 mb-6">
              {booking && formatPrice(consolidatedBookingAmount, booking.totalCurrency)}
            </p>
            <p className="text-xs text-gray-400 mb-6">
              This is a sandbox. No real money is charged.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleFakeVerify(true)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-none transition-colors"
              >
                ✅ Payment successful
              </button>
              <button
                onClick={() => handleFakeVerify(false)}
                className="flex-1 bg-[#FFF4EE]0 hover:bg-[#FF5B00] text-white font-semibold py-3 rounded-none transition-colors"
              >
                ❌ Payment failed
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
            <p className="text-green-700 font-semibold text-sm mb-3">✅ Booking created</p>
            <div className="text-sm text-gray-700 space-y-1">
              <p><span className="font-medium">Tour:</span> {booking.package.title}</p>
              <p><span className="font-medium">Departure:</span> {formatDate(booking.departure.startDate)}</p>
              <p><span className="font-medium">Travelers:</span> {booking.numberOfTravelers}</p>
              {booking.permitFeeAmount > 0 && (
                <p className="text-amber-700">
                  <span className="font-medium">Permit fee</span> ({booking.permitFeeDays} day{booking.permitFeeDays > 1 ? 's' : ''}):
                  {' '}{formatPrice(booking.permitFeeAmount, 'NPR')}
                </p>
              )}
              <p className="text-lg font-bold text-gray-900 mt-2">
                Total: {formatPrice(consolidatedBookingAmount, booking.totalCurrency)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Computed server-side — ref: {booking.id.slice(0, 12)}…
              </p>
            </div>
          </div>

          {/* Provider selection */}
          <h2 className="text-lg font-bold text-gray-900 mb-3">Choose payment method</h2>
          <div className="space-y-2 mb-6">
            {PROVIDERS.map((p) => (
              <label key={p.id} className={`flex items-center gap-3 p-4 rounded-none border-2 cursor-pointer transition-colors ${provider === p.id ? 'border-[#FF5B00] bg-[#FFF4EE]' : 'border-gray-200 hover:border-gray-300'}`}>
                <input
                  type="radio"
                  name="provider"
                  value={p.id}
                  checked={provider === p.id}
                  onChange={() => setProvider(p.id)}
                  className="accent-red-600"
                />
                <span className="text-xl">{p.emoji}</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{p.label}</p>
                  <p className="text-xs text-gray-500">{p.desc}</p>
                </div>
              </label>
            ))}
          </div>

          {formError && (
            <div className="mb-4 px-4 py-3 bg-[#FFF4EE] border border-[#FF5B00]/30 rounded-lg text-red-700 text-sm">
              {formError}
            </div>
          )}

          <button
            onClick={handlePay}
            disabled={submitting}
            className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-semibold py-3.5 rounded-none transition-colors"
          >
            {submitting ? 'Initiating payment…' : `Pay with ${PROVIDERS.find(p => p.id === provider)?.label}`}
          </button>
        </div>
      </PageShell>
    );
  }

  // ── STEP: booking form ─────────────────────────────────────────────────────
  return (
    <PageShell>
      <div className="max-w-2xl mx-auto">
        {/* Trip summary */}
        <div className="bg-white rounded-none shadow-sm border border-gray-100 p-5 mb-6">
          <Link href={`/catalog/${product.slug}`} className="text-xs text-[#FF5B00] hover:underline mb-2 block">
            ← {product.title}
          </Link>
          <div className="flex flex-wrap gap-4 text-sm text-gray-700">
            <span>🗓 {formatDate(departure.startDate)} → {formatDate(departure.endDate)}</span>
            <span>📍 {product.location}</span>
            <span>👥 {slots} spots left</span>
          </div>
          <div className="mt-3">
            <span className="text-xs text-gray-400">Price per person</span>
            <p className="text-xl font-bold text-gray-900">{formatPrice(pricePerPerson, currency)}</p>
          </div>
        </div>

        {/* Booking form */}
        <div className="bg-white rounded-none shadow-sm border border-gray-100 p-6">
          <h1 className="text-xl font-bold text-gray-900 mb-5">Complete your booking</h1>

          {formError && (
            <div className="mb-4 px-4 py-3 bg-[#FFF4EE] border border-[#FF5B00]/30 rounded-lg text-red-700 text-sm">
              {formError}
            </div>
          )}

          <form onSubmit={handleBookingSubmit} className="space-y-6">
            {/* Travelers / Seat Selection */}
            {product.category !== 'BUS' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of travelers
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTravelers(Math.max(1, travelers - 1))}
                    className="w-9 h-9 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
                  >
                    −
                  </button>
                  <span className="text-xl font-bold w-8 text-center">{travelers}</span>
                  <button
                    type="button"
                    onClick={() => setTravelers(Math.min(slots, travelers + 1))}
                    className="w-9 h-9 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
                  >
                    +
                  </button>
                  <span className="text-sm text-gray-500 ml-2">× {formatPrice(pricePerPerson, currency)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-b border-gray-100 pb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Seats (Selected: {selectedSeats.length})
                  </label>
                  {loadingSeats ? (
                    <Spinner />
                  ) : (
                    <div className="border border-gray-200 rounded-none p-6 bg-gray-50 max-w-sm mx-auto shadow-inner">
                      {/* Bus cabin driver side at front */}
                      <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-200">
                        <span className="text-xs font-bold text-gray-400 uppercase">Front</span>
                        <span className="text-sm font-bold text-gray-600">🎡 Driver</span>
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
                                className={`w-12 h-10 rounded-lg border text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                                  statusA === 'occupied'
                                    ? 'bg-gray-200 border-gray-200 text-gray-400 cursor-not-allowed'
                                    : selectedSeats.includes(seatA)
                                    ? 'bg-[#FF5B00] border-[#FF5B00] text-white shadow-md'
                                    : 'bg-white border-gray-300 text-gray-600 hover:border-[#FF5B00] hover:text-red-500'
                                }`}
                              >
                                {seatA}
                              </button>
                              <button
                                type="button"
                                disabled={statusB === 'occupied'}
                                onClick={() => handleSeatClick(seatB)}
                                className={`w-12 h-10 rounded-lg border text-xs font-bold transition-all flex items-center justify-center cursor-pointer ${
                                  statusB === 'occupied'
                                    ? 'bg-gray-200 border-gray-200 text-gray-400 cursor-not-allowed'
                                    : selectedSeats.includes(seatB)
                                    ? 'bg-[#FF5B00] border-[#FF5B00] text-white shadow-md'
                                    : 'bg-white border-gray-300 text-gray-600 hover:border-[#FF5B00] hover:text-red-500'
                                }`}
                              >
                                {seatB}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      
                      <div className="flex gap-4 justify-center mt-6 pt-4 border-t border-gray-200 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-white border border-gray-300 inline-block"></span> Available</span>
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-[#FF5B00] inline-block"></span> Selected</span>
                        <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-gray-200 inline-block"></span> Booked</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Boarding Point</label>
                    <select
                      value={boardingPoint}
                      onChange={(e) => setBoardingPoint(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                    >
                      <option value="Kalanki">Kalanki (Kathmandu)</option>
                      <option value="Gongabu Bus Park">Gongabu Bus Park (Kathmandu)</option>
                      <option value="Swayambhu">Swayambhu (Kathmandu)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dropoff Point</label>
                    <select
                      value={dropoffPoint}
                      onChange={(e) => setDropoffPoint(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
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
              <div className="space-y-4 border-b border-gray-100 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Check-In Date</label>
                    <input
                      type="date"
                      value={hotelCheckIn}
                      onChange={(e) => { setHotelCheckIn(e.target.value); if (hotelCheckOut && hotelCheckOut <= e.target.value) setHotelCheckOut(''); }}
                      min={today}
                      required
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Check-Out Date</label>
                    <input
                      type="date"
                      value={hotelCheckOut}
                      onChange={(e) => setHotelCheckOut(e.target.value)}
                      min={nextDay(hotelCheckIn)}
                      required
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">Guest Names</label>
                  {guestNames.map((name, i) => (
                    <div key={i}>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                          const next = [...guestNames];
                          next[i] = e.target.value;
                          setGuestNames(next);
                        }}
                        placeholder={`Guest ${i + 1} Full Name`}
                        required
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Flight Fields */}
            {product.category === 'FLIGHT' && (
              <div className="space-y-4 border-b border-gray-100 pb-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                  <label className="block text-sm font-bold text-gray-800">Passenger Information</label>
                  <div className="flex gap-4 border-b border-gray-100 pb-1">
                    <button
                      type="button"
                      onClick={() => setFlightInternational(false)}
                      className={`text-xs font-bold pb-1.5 transition-all relative cursor-pointer outline-none ${
                        !flightInternational
                          ? 'text-[#FF5B00] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5B00]'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Domestic Flight
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlightInternational(true)}
                      className={`text-xs font-bold pb-1.5 transition-all relative cursor-pointer outline-none ${
                        flightInternational
                          ? 'text-[#FF5B00] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5B00]'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      International Flight
                    </button>
                  </div>
                </div>

                {flightInternational && (
                  <div className="flex items-center gap-3 bg-[#FFF4EE]/55 border border-[#FF5B00]/20/50 rounded-none px-4 py-2.5 text-left w-fit">
                    <label className="text-sm font-semibold text-gray-700">Cabin Class:</label>
                    <select
                      value={flightCabin}
                      onChange={(e) => setFlightCabin(e.target.value)}
                      className="text-xs font-semibold text-gray-600 bg-white border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#FF5B00] cursor-pointer"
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
                    <div key={i} className="border border-gray-200 rounded-none p-4 space-y-3 bg-gray-50/50 text-left">
                      <h3 className="text-sm font-bold text-gray-800">Passenger {i + 1}</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
                          <input
                            type="text"
                            value={p.fullName}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], fullName: e.target.value };
                              setPassengers(next);
                            }}
                            required
                            placeholder="As in ID"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-1">Gender</label>
                          <select
                            value={p.gender}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], gender: e.target.value as any };
                              setPassengers(next);
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-1">Date of Birth</label>
                          <input
                            type="date"
                            value={p.dateOfBirth}
                            onChange={(e) => {
                              const next = [...passengers];
                              next[i] = { ...next[i], dateOfBirth: e.target.value };
                              setPassengers(next);
                            }}
                            max={today}
                            required
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                          />
                        </div>
                      </div>
                      {isInt && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Passport Number</label>
                            <input
                              type="text"
                              value={p.passportNumber || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], passportNumber: e.target.value };
                                setPassengers(next);
                              }}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Passport Expiry</label>
                            <input
                              type="date"
                              value={p.passportExpiry || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], passportExpiry: e.target.value };
                                setPassengers(next);
                              }}
                              min={today}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Nationality</label>
                            <input
                              type="text"
                              value={p.nationality || ''}
                              onChange={(e) => {
                                const next = [...passengers];
                                next[i] = { ...next[i], nationality: e.target.value };
                                setPassengers(next);
                              }}
                              required
                              placeholder="e.g. Nepalese"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                            />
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
              <div className="border-t border-gray-100 pt-6">
                {/* Header */}
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">🛒</span>
                  <h3 className="text-base font-extrabold text-gray-900">Enhance your experience</h3>
                </div>
                <p className="text-xs text-gray-400 mb-4">
                  Frequently added together with <span className="font-semibold text-gray-700">{product.title}</span>
                </p>

                <div className="space-y-3">
                  {product.crossSells.map((addon) => {
                    const state = selectedAddons[addon.id] || { checked: false, departureId: '' };
                    const isChecked = state.checked;
                    const defaultDep = addon.departures?.[0];
                    const chosenDep = addon.departures?.find((d: any) => d.id === state.departureId) || defaultDep;

                    const CAT_EMOJI: Record<string, string> = {
                      HOTEL: '🏨', BUS: '🚍', ADVENTURE: '🧗', TREKKING: '🥾',
                      FLIGHT: '✈️', TOUR_PACKAGE: '🗺️', SPIRITUAL_CULTURAL: '🛕',
                    };
                    const emoji = CAT_EMOJI[addon.category] ?? '🌏';

                    const localPrice = chosenDep?.priceAmount ?? addon.priceAmount ?? 0;
                    const localCurrency = chosenDep?.priceAmount != null ? chosenDep.priceCurrency : addon.priceCurrency ?? 'NPR';
                    const foreignPrice = chosenDep?.foreignPriceAmount ?? addon.foreignPriceAmount ?? null;
                    const useForeign = visitorType === 'international' && foreignPrice !== null;
                    const resolvedAddonPrice = useForeign ? foreignPrice : localPrice;
                    const resolvedAddonCurrency = useForeign ? 'USD' : localCurrency;
                    const isCurrencyMatch = resolvedAddonCurrency === currency;

                    return (
                      <div key={addon.id}
                        className={`rounded-none border-2 transition-all ${isChecked ? 'border-[#FF5B00] bg-[#FFF4EE]/30 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                      >
                        {/* Card header — always visible */}
                        <label htmlFor={`addon-${addon.id}`}
                          className="flex items-start gap-3 p-4 cursor-pointer"
                        >
                          {/* Thumbnail */}
                          <div className="w-16 h-16 rounded-none overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center">
                            {addon.images?.[0]
                              ? <img src={addon.images[0]} alt={addon.title} className="w-full h-full object-cover" />
                              : <span className="text-2xl">{emoji}</span>
                            }
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                  {emoji} {addon.category.replace(/_/g, ' ')}
                                </span>
                                <p className="font-bold text-gray-900 text-sm leading-snug mt-0.5 line-clamp-1">
                                  {addon.title}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5">📍 {addon.location}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-base font-extrabold text-gray-900">
                                  +{formatPrice(resolvedAddonPrice * travelers, resolvedAddonCurrency)}
                                </p>
                                <p className="text-[10px] text-gray-400">{formatPrice(resolvedAddonPrice, resolvedAddonCurrency)}/person</p>
                                {!isCurrencyMatch && (
                                  <p className="text-[9px] font-semibold text-red-500 mt-1">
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
                            className="w-5 h-5 accent-red-600 rounded cursor-pointer shrink-0 mt-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                          />
                        </label>

                        {isChecked && (
                          <div className="border-t border-dashed border-[#FF5B00]/30 mx-4 pb-4 pt-3 space-y-4">
                            {/* Date / Departure selection */}
                            {addon.departures && addon.departures.length > 0 ? (
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Select Dates / Run</label>
                                <select
                                  value={state.departureId}
                                  onChange={(e) => handleAddonDepartureChange(addon.id, e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                >
                                  {addon.departures.map((d: any) => (
                                    <option key={d.id} value={d.id}>
                                      {formatDate(d.startDate)} → {formatDate(d.endDate)} ({formatPrice(d.priceAmount ?? addon.priceAmount, d.priceCurrency)} per person)
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <p className="text-xs text-red-500 font-medium">No active departures available for this product.</p>
                            )}

                            {/* Category Specific Inputs */}
                            {addon.category === 'HOTEL' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">Check-In</label>
                                    <input
                                      type="date"
                                      value={state.checkIn || ''}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], checkIn: e.target.value, checkOut: prev[addon.id]?.checkOut && prev[addon.id].checkOut! <= e.target.value ? '' : prev[addon.id]?.checkOut }
                                      }))}
                                      min={today}
                                      required
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">Check-Out</label>
                                    <input
                                      type="date"
                                      value={state.checkOut || ''}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], checkOut: e.target.value }
                                      }))}
                                      min={nextDay(state.checkIn || '')}
                                      required
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <label className="block text-xs font-semibold text-gray-600">Guest Names</label>
                                  {Array.from({ length: travelers }).map((_, i) => (
                                    <input
                                      key={i}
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
                                      }}
                                      placeholder={`Guest ${i + 1} Full Name`}
                                      required
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {addon.category === 'BUS' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">Boarding Point</label>
                                    <select
                                      value={state.boardingPoint || 'Kalanki'}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], boardingPoint: e.target.value }
                                      }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                    >
                                      <option value="Kalanki">Kalanki (Kathmandu)</option>
                                      <option value="Gongabu Bus Park">Gongabu Bus Park (Kathmandu)</option>
                                      <option value="Swayambhu">Swayambhu (Kathmandu)</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1">Dropoff Point</label>
                                    <select
                                      value={state.dropoffPoint || 'Lakeside Pokhara'}
                                      onChange={(e) => setSelectedAddons(prev => ({
                                        ...prev,
                                        [addon.id]: { ...prev[addon.id], dropoffPoint: e.target.value }
                                      }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00] text-gray-800"
                                    >
                                      <option value="Lakeside Pokhara">Lakeside (Pokhara)</option>
                                      <option value="Pokhara Bus Park">Tourist Bus Park (Pokhara)</option>
                                      <option value="Mugling">Mugling</option>
                                    </select>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                                    Select Seats (Select exactly {travelers} seat(s). Selected: {state.selectedSeats?.length || 0})
                                  </label>
                                  {state.loadingSeats ? (
                                    <Spinner />
                                  ) : (
                                    <div className="border border-gray-200 rounded-none p-4 bg-gray-50 max-w-[280px] mx-auto shadow-inner">
                                      <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase">Front</span>
                                        <span className="text-[10px] font-bold text-gray-600">🎡 Driver</span>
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
                                                className={`w-9 h-8 rounded border text-[10px] font-bold transition-all flex items-center justify-center cursor-pointer ${
                                                  statusA === 'occupied'
                                                    ? 'bg-gray-200 border-gray-200 text-gray-400 cursor-not-allowed'
                                                    : state.selectedSeats?.includes(seatA)
                                                    ? 'bg-[#FF5B00] border-[#FF5B00] text-white shadow-sm'
                                                    : 'bg-white border-gray-300 text-gray-600 hover:border-[#FF5B00] hover:text-red-500'
                                                }`}
                                              >
                                                {seatA}
                                              </button>
                                              <button
                                                type="button"
                                                disabled={statusB === 'occupied'}
                                                onClick={() => handleAddonSeatClick(addon.id, seatB)}
                                                className={`w-9 h-8 rounded border text-[10px] font-bold transition-all flex items-center justify-center cursor-pointer ${
                                                  statusB === 'occupied'
                                                    ? 'bg-gray-200 border-gray-200 text-gray-400 cursor-not-allowed'
                                                    : state.selectedSeats?.includes(seatB)
                                                    ? 'bg-[#FF5B00] border-[#FF5B00] text-white shadow-sm'
                                                    : 'bg-white border-gray-300 text-gray-600 hover:border-[#FF5B00] hover:text-red-500'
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
                <span className="text-sm text-gray-300">Package ({travelers} traveler{travelers > 1 ? 's' : ''})</span>
                <span className="text-sm font-semibold">{formatPrice(totalAmount, currency)}</span>
              </div>
              {estimatedPermitFee > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-300">
                    Permit fee ({permitDaysEstimate} day{permitDaysEstimate > 1 ? 's' : ''} × {formatPrice(permitFeePerDay!, 'NPR')}/person)
                  </span>
                  <span className="text-sm font-semibold text-yellow-300">+{formatPrice(estimatedPermitFee, 'NPR')}</span>
                </div>
              )}
              {getAddonsTotal() > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-300">Add-ons</span>
                  <span className="text-sm font-semibold text-green-400">+{formatPrice(getAddonsTotal(), currency)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-300">Promo ({appliedCode})</span>
                  <span className="text-sm font-semibold text-green-400">−{formatPrice(promoDiscount, 'NPR')}</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-300">Loyalty ({loyaltyApplied} pts)</span>
                  <span className="text-sm font-semibold text-yellow-300">−{formatPrice(loyaltyDiscount, 'NPR')}</span>
                </div>
              )}
              <div className="border-t border-white/10 pt-2 mt-2 flex justify-between items-center">
                <span className="text-sm font-bold">Estimated total</span>
                <span className="text-xl font-extrabold">{formatPrice(Math.max(0, displayTotalAmount + estimatedPermitFee - promoDiscount - loyaltyDiscount), currency)}</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Final amount verified server-side after booking</p>
            </div>

            {/* Contact */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder="+977 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>
            </div>

            {/* Promo code */}
            {currency === 'NPR' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Promo code <span className="text-gray-400 font-normal">(optional)</span>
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
                    className="flex-1 px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#FF5B00] uppercase"
                  />
                  <button
                    type="button"
                    disabled={!promoInput || promoStatus === 'checking'}
                    onClick={async () => {
                      setPromoStatus('checking');
                      setPromoMsg('');
                      const subtotal = displayTotalAmount + estimatedPermitFee;
                      try {
                        const res = await fetch(`${API_BASE}/promo/validate`, {
                          method:  'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body:    JSON.stringify({ code: promoInput, bookingAmount: subtotal }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.message ?? 'Invalid code');
                        setPromoDiscount(data.discount);
                        setAppliedCode(promoInput);
                        setPromoStatus('valid');
                        setPromoMsg(`Code applied! You save ${formatPrice(data.discount, 'NPR')}`);
                      } catch (err) {
                        setPromoStatus('invalid');
                        setPromoMsg(err instanceof Error ? err.message : 'Invalid code');
                      }
                    }}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    {promoStatus === 'checking' ? '…' : 'Apply'}
                  </button>
                </div>
                {promoMsg && (
                  <p className={`text-xs mt-1 font-medium ${promoStatus === 'valid' ? 'text-green-600' : 'text-red-500'}`}>
                    {promoMsg}
                  </p>
                )}
              </div>
            )}

            {/* Loyalty points */}
            {currency === 'NPR' && loyaltyBalance !== null && loyaltyBalance > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Loyalty points
                  <span className="text-gray-400 font-normal ml-1">(you have {loyaltyBalance} pts = {formatPrice(loyaltyBalance * 100, 'NPR')})</span>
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
                    className="flex-1 px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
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
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    {loyaltyStatus === 'checking' ? '…' : 'Apply'}
                  </button>
                </div>
                {loyaltyMsg && (
                  <p className={`text-xs mt-1 font-medium ${loyaltyStatus === 'valid' ? 'text-green-600' : 'text-red-500'}`}>
                    {loyaltyMsg}
                  </p>
                )}
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Special requests <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Dietary requirements, accessibility needs, group details…"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-semibold py-3.5 rounded-none transition-colors"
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
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Book your trip</h1>
      {children}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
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
