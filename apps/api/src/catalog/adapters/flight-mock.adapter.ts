import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { SupplierAdapter, RecheckResult, HoldResult } from '../../common/interfaces/supplier-adapter.interface';

export interface FlightSearchCriteria {
  tripType: 'one-way' | 'round-trip' | 'multi-city';
  international: boolean;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: { adults: number; children?: number; infants?: number };
  cabinClass?: 'economy' | 'premium' | 'business' | 'first';
}

export interface FlightSegment {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
}

export interface FlightOption {
  optionRef: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  cabinClass: string;
  priceAmount: number; // in smallest unit (paisa/cents)
  priceCurrency: string;
  international: boolean;
  segments: FlightSegment[];
}

export interface FlightSelection {
  optionRef: string;
  passengers: {
    fullName: string;
    gender: 'male' | 'female' | 'other';
    dateOfBirth: string;
    passportNumber?: string;
    passportExpiry?: string;
    nationality?: string;
  }[];
}

export interface FlightConfirmation {
  pnrRef: string;
  ticketNumbers: string[];
  status: 'CONFIRMED';
}

function assertMockSupplierEnabled() {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_MOCK_SUPPLIERS !== 'true') {
    throw new ServiceUnavailableException('Mock flight inventory is disabled');
  }
}

@Injectable()
export class FlightMockAdapter implements SupplierAdapter<FlightSearchCriteria, FlightOption, FlightSelection, FlightConfirmation> {
  
  async search(criteria: FlightSearchCriteria): Promise<FlightOption[]> {
    assertMockSupplierEnabled();
    const { origin, destination, international, departureDate, cabinClass } = criteria;
    const airlines = international 
      ? ['Qatar Airways', 'Fly Dubai', 'Air India', 'Singapore Airlines']
      : ['Yeti Airlines', 'Buddha Air', 'Saurya Airlines', 'Shree Airlines'];

    const basePrices = international
      ? [45000, 60000, 75000, 110000] // cents (USD) -> $450, $600, etc.
      : [650000, 800000, 950000, 1200000]; // paisa (NPR) -> Rs. 6500, Rs. 8000, etc.

    const currency = international ? 'USD' : 'NPR';

    return airlines.map((airline, index) => {
      const flightNumber = `${airline.slice(0, 2).toUpperCase()}-${100 + index * 12 + index}`;
      const priceAmount = basePrices[index];
      const durationMinutes = international ? 180 + index * 90 : 25 + index * 10;
      const stops = international ? (index % 2 === 0 ? 0 : 1) : 0;
      
      const optionRef = `MOCK_${airline.replace(/\s+/g, '')}_${flightNumber}_${priceAmount}_${currency}_${international ? 'true' : 'false'}`;

      // Set times
      const departureTime = new Date(`${departureDate}T${(8 + index * 3).toString().padStart(2, '0')}:00:00Z`).toISOString();
      const arrivalDateObj = new Date(new Date(departureTime).getTime() + durationMinutes * 60 * 1000);
      const arrivalTime = arrivalDateObj.toISOString();

      const segments: FlightSegment[] = [];
      if (stops === 0) {
        segments.push({
          airline,
          flightNumber,
          origin,
          destination,
          departureTime,
          arrivalTime,
          durationMinutes,
        });
      } else {
        const layoverTime = 60 * 1000 * 60; // 1 hour layover
        const stopoverAirport = 'DOH';
        const segment1Duration = Math.round(durationMinutes / 2);
        const segment2Duration = durationMinutes - segment1Duration;

        const depTime1 = departureTime;
        const arrTime1 = new Date(new Date(depTime1).getTime() + segment1Duration * 60 * 1000).toISOString();
        const depTime2 = new Date(new Date(arrTime1).getTime() + layoverTime).toISOString();
        const arrTime2 = new Date(new Date(depTime2).getTime() + segment2Duration * 60 * 1000).toISOString();

        segments.push(
          {
            airline,
            flightNumber: `${flightNumber}A`,
            origin,
            destination: stopoverAirport,
            departureTime: depTime1,
            arrivalTime: arrTime1,
            durationMinutes: segment1Duration,
          },
          {
            airline,
            flightNumber: `${flightNumber}B`,
            origin: stopoverAirport,
            destination,
            departureTime: depTime2,
            arrivalTime: arrTime2,
            durationMinutes: segment2Duration,
          }
        );
      }

      return {
        optionRef,
        airline,
        flightNumber,
        origin,
        destination,
        departureTime,
        arrivalTime,
        durationMinutes,
        stops,
        cabinClass: cabinClass ?? 'economy',
        priceAmount,
        priceCurrency: currency,
        international,
        segments,
      };
    });
  }

  async recheck(optionRef: string): Promise<RecheckResult> {
    assertMockSupplierEnabled();
    const parts = optionRef.split('_');
    if (parts.length < 6) {
      throw new BadRequestException('Invalid flight option reference');
    }
    const priceAmount = parseInt(parts[3], 10);
    const priceCurrency = parts[4];
    return {
      available: true,
      priceAmount,
      priceCurrency,
    };
  }

  async hold(selection: FlightSelection): Promise<HoldResult> {
    assertMockSupplierEnabled();
    const parts = selection.optionRef.split('_');
    if (parts.length < 6) {
      throw new BadRequestException('Invalid flight option reference');
    }
    const isInternational = parts[5] === 'true';

    // Enforce passport info for international flights
    if (isInternational) {
      for (const passenger of selection.passengers) {
        if (!passenger.passportNumber || !passenger.passportExpiry || !passenger.nationality) {
          throw new BadRequestException(
            `Passport number, expiry date, and nationality are required for international flights (passenger: ${passenger.fullName})`
          );
        }
      }
    }

    const holdRef = `FLT-HOLD-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes hold expiry
    return {
      holdRef,
      expiry,
    };
  }

  async confirm(_holdRef: string, _paymentRef: string): Promise<FlightConfirmation> {
    assertMockSupplierEnabled();
    const pnrRef = `PNR-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const ticketNumbers = [`TKT-${Math.random().toString().substr(2, 10)}`];
    return {
      pnrRef,
      ticketNumbers,
      status: 'CONFIRMED',
    };
  }

  async cancel(_bookingRef: string): Promise<{ success: boolean }> {
    assertMockSupplierEnabled();
    return {
      success: true,
    };
  }
}
