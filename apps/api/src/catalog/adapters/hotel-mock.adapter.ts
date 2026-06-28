import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { SupplierAdapter, RecheckResult, HoldResult } from '../../common/interfaces/supplier-adapter.interface';

export interface HotelSearchCriteria {
  location: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  guests: number;
}

export interface HotelOption {
  optionRef: string;
  property: string;
  roomType: string;
  starRating: number;
  priceAmount: number; // total amount for all nights and rooms (paisa)
  priceCurrency: string;
  boardType: string;
  cancellationPolicy: string;
  freeCancellation: boolean;
  checkIn: string;
  checkOut: string;
  nights: number;
}

export interface HotelSelection {
  optionRef: string;
  guestNames: string[];
}

export interface HotelConfirmation {
  voucherRef: string;
  status: 'CONFIRMED';
}

function assertMockSupplierEnabled() {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_MOCK_SUPPLIERS !== 'true') {
    throw new ServiceUnavailableException('Mock hotel inventory is disabled');
  }
}

@Injectable()
export class HotelMockAdapter implements SupplierAdapter<HotelSearchCriteria, HotelOption, HotelSelection, HotelConfirmation> {
  
  async search(criteria: HotelSearchCriteria): Promise<HotelOption[]> {
    assertMockSupplierEnabled();
    const { location, checkIn, checkOut, rooms } = criteria;
    const isKathmandu = location.toLowerCase().includes('kathmandu');
    const isPokhara = location.toLowerCase().includes('pokhara');

    const nights = Math.max(
      1,
      Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24))
    );

    const baseHotels = [
      {
        property: 'Hotel Himalayan Oasis Stay',
        roomType: 'Deluxe Room',
        starRating: 4,
        pricePerNight: 800000, // Rs. 8,000 in paisa
        boardType: 'Bed & Breakfast',
        freeCancellation: true,
        cancellationPolicy: 'Free Cancellation up to 24h before check-in',
      },
      {
        property: 'Lakeside View Hotel',
        roomType: 'Standard Room',
        starRating: 3,
        pricePerNight: 500000, // Rs. 5,000 in paisa
        boardType: 'Room Only',
        freeCancellation: true,
        cancellationPolicy: 'Free Cancellation up to 48h before check-in',
      },
      {
        property: 'Dwarika\'s Heritage Hotel',
        roomType: 'Heritage Room',
        starRating: 5,
        pricePerNight: 3500000, // Rs. 35,000 in paisa
        boardType: 'Half Board',
        freeCancellation: true,
        cancellationPolicy: 'Free Cancellation up to 7 days before check-in',
      },
      {
        property: 'Thamel Boutique Hotel',
        roomType: 'Standard Room',
        starRating: 3,
        pricePerNight: 400000, // Rs. 4,000 in paisa
        boardType: 'Room Only',
        freeCancellation: false,
        cancellationPolicy: 'Non-Refundable',
      },
    ];

    let selectedHotels = baseHotels;
    if (isKathmandu) {
      selectedHotels = baseHotels.filter((h) => h.property.includes('Dwarika') || h.property.includes('Thamel'));
    } else if (isPokhara) {
      selectedHotels = baseHotels.filter((h) => h.property.includes('Oasis') || h.property.includes('Lakeside'));
    }

    return selectedHotels.map((h, index) => {
      const priceAmount = h.pricePerNight * nights * rooms;
      const currency = 'NPR';
      const optionRef = `MOCK_${h.property.replace(/\s+/g, '')}_${h.roomType.replace(/\s+/g, '')}_${priceAmount}_${currency}_${h.freeCancellation ? 'true' : 'false'}`;

      return {
        optionRef,
        property: h.property,
        roomType: h.roomType,
        starRating: h.starRating,
        priceAmount,
        priceCurrency: currency,
        boardType: h.boardType,
        cancellationPolicy: h.cancellationPolicy,
        freeCancellation: h.freeCancellation,
        checkIn,
        checkOut,
        nights,
      };
    });
  }

  async recheck(optionRef: string): Promise<RecheckResult> {
    assertMockSupplierEnabled();
    const parts = optionRef.split('_');
    if (parts.length < 5) {
      throw new BadRequestException('Invalid hotel option reference');
    }
    const priceAmount = parseInt(parts[3], 10);
    const priceCurrency = parts[4];
    return {
      available: true,
      priceAmount,
      priceCurrency,
    };
  }

  async hold(selection: HotelSelection): Promise<HoldResult> {
    assertMockSupplierEnabled();
    const parts = selection.optionRef.split('_');
    if (parts.length < 5) {
      throw new BadRequestException('Invalid hotel option reference');
    }
    if (!selection.guestNames || selection.guestNames.length === 0) {
      throw new BadRequestException('Guest names are required to hold hotel booking');
    }

    const holdRef = `HTL-HOLD-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes hold expiry
    return {
      holdRef,
      expiry,
    };
  }

  async confirm(holdRef: string, paymentRef: string): Promise<HotelConfirmation> {
    assertMockSupplierEnabled();
    const voucherRef = `VCH-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
    return {
      voucherRef,
      status: 'CONFIRMED',
    };
  }

  async cancel(bookingRef: string): Promise<{ success: boolean }> {
    assertMockSupplierEnabled();
    return {
      success: true,
    };
  }
}
