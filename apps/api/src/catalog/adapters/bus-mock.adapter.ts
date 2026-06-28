import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { SupplierAdapter, RecheckResult, HoldResult } from '../../common/interfaces/supplier-adapter.interface';

export interface BusSearchCriteria {
  fromCity: string;
  toCity: string;
  departureDate: string;
}

export interface BusOption {
  optionRef: string;
  operatorName: string;
  busNumber: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  priceAmount: number; // in paisa
  priceCurrency: string;
  busClass: string;
  boardingPoints: string[];
  dropoffPoints: string[];
}

export interface BusSelection {
  optionRef: string;
  seatNumbers: string[];
  boardingPoint: string;
  dropoffPoint: string;
}

export interface BusConfirmation {
  ticketRef: string;
  status: 'CONFIRMED';
}

function assertMockSupplierEnabled() {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_MOCK_SUPPLIERS !== 'true') {
    throw new ServiceUnavailableException('Mock bus inventory is disabled');
  }
}

@Injectable()
export class BusMockAdapter implements SupplierAdapter<BusSearchCriteria, BusOption, BusSelection, BusConfirmation> {
  
  async search(criteria: BusSearchCriteria): Promise<BusOption[]> {
    assertMockSupplierEnabled();
    const { fromCity, toCity, departureDate } = criteria;
    
    const operators = [
      {
        operatorName: 'Nepal Express Bus Lines',
        busNumber: 'BA-PA-9988',
        departureHour: 7, // 7:00 AM
        durationMinutes: 360, // 6 hours
        priceAmount: 120000, // NPR 1,200 in paisa
        busClass: 'Deluxe AC',
        boardingPoints: ['Gongabu Bus Park', 'Kalanki'],
        dropoffPoints: ['Mugling', 'Pokhara Bus Park'],
      },
      {
        operatorName: 'Baba Adventure Travels',
        busNumber: 'BA-PA-5544',
        departureHour: 8, // 8:00 AM
        durationMinutes: 330, // 5.5 hours
        priceAmount: 250000, // NPR 2,500 in paisa
        busClass: 'VIP Sofa',
        boardingPoints: ['Swayambhu', 'Kalanki'],
        dropoffPoints: ['Lakeside Pokhara'],
      },
      {
        operatorName: 'Blue Sky Express',
        busNumber: 'BA-PA-1122',
        departureHour: 21, // 9:00 PM (night bus)
        durationMinutes: 420, // 7 hours
        priceAmount: 150000, // NPR 1,500 in paisa
        busClass: 'Super Deluxe AC',
        boardingPoints: ['Gongabu Bus Park', 'Koteshwor'],
        dropoffPoints: ['Pokhara Bus Park'],
      },
    ];

    return operators.map((op, index) => {
      const priceAmount = op.priceAmount;
      const currency = 'NPR';
      const optionRef = `MOCK_${op.operatorName.replace(/\s+/g, '')}_${op.busNumber}_${priceAmount}_${currency}`;

      // Set ISO datetimes
      const departureTime = new Date(`${departureDate}T${op.departureHour.toString().padStart(2, '0')}:00:00Z`).toISOString();
      const arrivalTime = new Date(new Date(departureTime).getTime() + op.durationMinutes * 60 * 1000).toISOString();

      return {
        optionRef,
        operatorName: op.operatorName,
        busNumber: op.busNumber,
        departureTime,
        arrivalTime,
        durationMinutes: op.durationMinutes,
        priceAmount,
        priceCurrency: currency,
        busClass: op.busClass,
        boardingPoints: op.boardingPoints,
        dropoffPoints: op.dropoffPoints,
      };
    });
  }

  async recheck(optionRef: string): Promise<RecheckResult> {
    assertMockSupplierEnabled();
    const parts = optionRef.split('_');
    if (parts.length < 5) {
      throw new BadRequestException('Invalid bus option reference');
    }
    const priceAmount = parseInt(parts[3], 10);
    const priceCurrency = parts[4];
    return {
      available: true,
      priceAmount,
      priceCurrency,
    };
  }

  async hold(selection: BusSelection): Promise<HoldResult> {
    assertMockSupplierEnabled();
    const parts = selection.optionRef.split('_');
    if (parts.length < 5) {
      throw new BadRequestException('Invalid bus option reference');
    }
    if (!selection.seatNumbers || selection.seatNumbers.length === 0) {
      throw new BadRequestException('At least one seat must be selected');
    }
    if (!selection.boardingPoint || !selection.dropoffPoint) {
      throw new BadRequestException('Boarding and dropoff points are required');
    }

    const holdRef = `BUS-HOLD-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes hold expiry
    return {
      holdRef,
      expiry,
    };
  }

  async confirm(holdRef: string, paymentRef: string): Promise<BusConfirmation> {
    assertMockSupplierEnabled();
    const ticketRef = `TKT-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
    return {
      ticketRef,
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
