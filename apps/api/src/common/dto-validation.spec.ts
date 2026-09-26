import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from '../auth/dto/register.dto';
import { LoginDto } from '../auth/dto/login.dto';
import { CreateContactDto } from '../contact/dto/create-contact.dto';
import { CreateReviewDto } from '../reviews/dto/create-review.dto';
import { CreateBlogPostDto } from '../blog/dto/create-blog-post.dto';

/** Runs a DTO through the same transform + validation the global ValidationPipe uses. */
async function check<T extends object>(cls: new () => T, body: Record<string, unknown>) {
  const dto = plainToInstance(cls, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return { dto, failed: errors.map((e) => e.property) };
}

describe('request validation', () => {
  const register = { email: 'sita@example.com', fullName: 'Sita Sharma', password: 'Trekking2026' };

  it('matches emails regardless of case and surrounding spaces', async () => {
    const { dto, failed } = await check(LoginDto, { email: '  Sita@Example.COM ', password: 'x' });
    expect(failed).toEqual([]);
    expect(dto.email).toBe('sita@example.com');
  });

  it('accepts a normal sign-up and trims the name', async () => {
    const { dto, failed } = await check(RegisterDto, { ...register, fullName: '  Sita Sharma  ', phone: '+977 9800000000' });
    expect(failed).toEqual([]);
    expect(dto.fullName).toBe('Sita Sharma');
  });

  it('rejects a malformed phone, an over-long name and an over-long password', async () => {
    expect((await check(RegisterDto, { ...register, phone: 'call me' })).failed).toContain('phone');
    expect((await check(RegisterDto, { ...register, fullName: 'x'.repeat(101) })).failed).toContain('fullName');
    expect((await check(RegisterDto, { ...register, password: `Aa1${'x'.repeat(126)}` })).failed).toContain('password');
  });

  it('needs a real contact message', async () => {
    const base = { name: 'Anna', email: 'anna@example.com', subject: 'Custom trek' };
    expect((await check(CreateContactDto, { ...base, message: '   hi    ' })).failed).toContain('message');
    expect((await check(CreateContactDto, { ...base, message: 'Can you plan a 10-day trek?' })).failed).toEqual([]);
  });

  it('caps review length', async () => {
    const review = { packageId: 'p1', rating: 5, body: 'Wonderful guides and views.' };
    expect((await check(CreateReviewDto, review)).failed).toEqual([]);
    expect((await check(CreateReviewDto, { ...review, body: 'x'.repeat(3001) })).failed).toContain('body');
  });

  it('checks blog slugs and tags', async () => {
    const post = { title: 'Spring in Langtang', slug: 'spring-in-langtang', content: 'A long enough post body for the journal.' };
    expect((await check(CreateBlogPostDto, post)).failed).toEqual([]);
    expect((await check(CreateBlogPostDto, { ...post, slug: 'Spring In Langtang' })).failed).toContain('slug');
    expect((await check(CreateBlogPostDto, { ...post, tags: Array.from({ length: 11 }, (_, i) => `t${i}`) })).failed).toContain('tags');
  });
});
