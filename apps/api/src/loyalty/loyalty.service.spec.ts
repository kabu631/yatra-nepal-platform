import { Test } from '@nestjs/testing';
import { LoyaltyService } from './loyalty.service';
import { PrismaService } from '../prisma/prisma.service';

describe('LoyaltyService', () => {
  let service: LoyaltyService;
  const mockFindMany = jest.fn();

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        LoyaltyService,
        {
          provide: PrismaService,
          useValue: { loyaltyTransaction: { findMany: mockFindMany } },
        },
      ],
    }).compile();
    service = module.get(LoyaltyService);
  });

  afterEach(() => jest.clearAllMocks());

  it('returns balance=0 and empty transactions when ledger is empty', async () => {
    mockFindMany.mockResolvedValue([]);
    const result = await service.getBalance('user-1');
    expect(result.balance).toBe(0);
    expect(result.transactions).toHaveLength(0);
  });

  it('sums positive earned points', async () => {
    mockFindMany.mockResolvedValue([
      { id: 'lt-1', points: 10, referenceType: 'BOOKING', referenceId: 'bk-1', description: null, createdAt: new Date() },
      { id: 'lt-2', points: 10, referenceType: 'BOOKING', referenceId: 'bk-2', description: null, createdAt: new Date() },
    ]);
    const result = await service.getBalance('user-1');
    expect(result.balance).toBe(20);
    expect(result.transactions).toHaveLength(2);
  });

  it('reduces balance for redemption (negative points)', async () => {
    mockFindMany.mockResolvedValue([
      { id: 'lt-1', points: 30, referenceType: 'BOOKING', referenceId: 'bk-1', description: null, createdAt: new Date() },
      { id: 'lt-2', points: -15, referenceType: 'REDEMPTION', referenceId: 'red-1', description: null, createdAt: new Date() },
    ]);
    const result = await service.getBalance('user-1');
    expect(result.balance).toBe(15);
  });

  it('queries only for the requesting user', async () => {
    mockFindMany.mockResolvedValue([]);
    await service.getBalance('user-42');
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-42' } }),
    );
  });
});
