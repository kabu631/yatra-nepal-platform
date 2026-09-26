import { corsOrigins } from './cors-origins';

describe('corsOrigins', () => {
  it('defaults to the local website', () => {
    expect(corsOrigins(undefined, true)).toEqual(['http://localhost:3000']);
  });

  it('allows every configured origin, trimmed and without trailing slashes', () => {
    expect(corsOrigins(' https://yatra.example/ , https://www.yatra.example ', true)).toEqual([
      'https://yatra.example',
      'https://www.yatra.example',
    ]);
  });

  it('in development, also allows 127.0.0.1 and [::1] for a localhost site', () => {
    expect(corsOrigins('http://localhost:3000', false)).toEqual([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://[::1]:3000',
    ]);
  });

  it('in development, also allows localhost for a 127.0.0.1 site', () => {
    expect(corsOrigins('http://127.0.0.1:3000', false)).toContain('http://localhost:3000');
  });

  it('never adds aliases in production or for real domains', () => {
    expect(corsOrigins('http://localhost:3000', true)).toEqual(['http://localhost:3000']);
    expect(corsOrigins('https://yatra.example', false)).toEqual(['https://yatra.example']);
  });
});
