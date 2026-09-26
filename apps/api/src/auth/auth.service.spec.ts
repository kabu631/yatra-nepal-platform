import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../mail/notifications.service';

jest.mock('argon2');

describe('AuthService', () => {
  let service: AuthService;
  let prismaUser: {
    findUnique: jest.Mock;
    findUniqueOrThrow: jest.Mock;
    create: jest.Mock;
  };
  let jwtSign: jest.Mock;

  const baseUser = {
    id: 'user-cuid-1',
    email: 'traveler@example.com',
    fullName: 'Test Traveler',
    phone: null,
    password: '$argon2id$v=19$m=65536,t=3,p=4$hash',
    role: 'CUSTOMER' as const,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };

  // Public view — no password field (what the DB select returns)
  const publicUser = (({ password: _pw, ...rest }) => rest)(baseUser);

  beforeEach(async () => {
    prismaUser = {
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
    };
    jwtSign = jest.fn().mockReturnValue('signed.jwt.token');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: NotificationsService, useValue: { bookingConfirmed: jest.fn(), passwordReset: jest.fn(), contactMessage: jest.fn() } },
        AuthService,
        { provide: PrismaService, useValue: { user: prismaUser } },
        { provide: JwtService, useValue: { sign: jwtSign } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── register ──────────────────────────────────────────────────────────────

  describe('register', () => {
    it('hashes the password and returns the user without the password field', async () => {
      prismaUser.findUnique.mockResolvedValue(null);
      (argon2.hash as jest.Mock).mockResolvedValue('$argon2id$hashed');
      prismaUser.create.mockResolvedValue(publicUser);

      const result = await service.register({
        email: 'traveler@example.com',
        fullName: 'Test Traveler',
        password: 'StrongPass1',
      });

      expect(argon2.hash).toHaveBeenCalledWith('StrongPass1');
      expect(result).not.toHaveProperty('password');
      expect(result.email).toBe('traveler@example.com');
    });

    it('throws ConflictException when the email is already registered', async () => {
      prismaUser.findUnique.mockResolvedValue(baseUser);

      await expect(
        service.register({ email: 'traveler@example.com', fullName: 'Dupe', password: 'StrongPass1' }),
      ).rejects.toThrow(ConflictException);

      expect(prismaUser.create).not.toHaveBeenCalled();
    });
  });

  // ── login ─────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns an accessToken for valid credentials', async () => {
      prismaUser.findUnique.mockResolvedValue(baseUser);
      (argon2.verify as jest.Mock).mockResolvedValue(true);

      const result = await service.login({ email: 'traveler@example.com', password: 'correct' });

      expect(result).toEqual({ accessToken: 'signed.jwt.token' });
      expect(jwtSign).toHaveBeenCalledWith({
        sub: baseUser.id,
        email: baseUser.email,
        role: baseUser.role,
      });
    });

    it('throws UnauthorizedException for a wrong password', async () => {
      prismaUser.findUnique.mockResolvedValue(baseUser);
      (argon2.verify as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'traveler@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for a non-existent email', async () => {
      prismaUser.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'anything' }),
      ).rejects.toThrow(UnauthorizedException);

      // argon2.verify must NOT be called — avoids timing leak pattern
      expect(argon2.verify).not.toHaveBeenCalled();
    });
  });

  // ── me ────────────────────────────────────────────────────────────────────

  describe('me', () => {
    it('returns the user profile without the password', async () => {
      prismaUser.findUniqueOrThrow.mockResolvedValue(publicUser);

      const result = await service.me(baseUser.id);

      expect(result).not.toHaveProperty('password');
      expect(result.id).toBe(baseUser.id);
    });
  });
});
