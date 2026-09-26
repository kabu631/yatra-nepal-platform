import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheInvalidationService } from '../common/cache-invalidation.service';
import { CreateCmsPageDto } from './dto/create-cms-page.dto';
import { UpdateCmsPageDto } from './dto/update-cms-page.dto';

const DEFAULT_PAGES = [
  {
    slug: 'about',
    title: 'About Us',
    isPublished: true,
    content: `<h2>About Yatra Nepal</h2>
<p>Nepal's trusted travel marketplace — connecting adventurers with the best local operators since 2024.</p>

<h2>Our Mission</h2>
<p>We believe every traveler deserves a seamless, trustworthy booking experience. Yatra Nepal was built to bridge the gap between world-class Himalayan experiences and the technology that makes them accessible to anyone, anywhere.</p>
<p>From the bustling streets of Kathmandu to the serene peaks of the Everest region, we work with hundreds of verified local operators to bring you authentic, safe, and unforgettable experiences.</p>

<h2>Why Choose Yatra Nepal?</h2>
<ul>
  <li><strong>Verified Operators</strong> — Every operator is vetted by our team before listing.</li>
  <li><strong>Secure Payments</strong> — Pay with eSewa, Khalti, ConnectIPS, or international cards.</li>
  <li><strong>24/7 Support</strong> — Our local team is available around the clock.</li>
  <li><strong>Loyalty Rewards</strong> — Earn points on every booking.</li>
  <li><strong>Local Expertise</strong> — We are Nepali. We know the trails and the hidden gems.</li>
  <li><strong>Responsible Travel</strong> — We promote eco-friendly practices.</li>
</ul>`,
  },
  {
    slug: 'contact',
    title: 'Contact Us',
    isPublished: true,
    content: `<h2>Get in Touch</h2>
<p>We're here to help — call, email or send us a message and a member of our Kathmandu team will get back to you, usually within one working day.</p>

<h2>For Partnerships</h2>
<p>If you are a tour operator interested in listing your services on Yatra Nepal, please email us at <a href="mailto:partners@yatranepal.com">partners@yatranepal.com</a>.</p>`,
  },
  {
    slug: 'gallery',
    title: 'Gallery',
    isPublished: true,
    content: `<h2>Nepal Through Our Lens</h2>
<p>Explore the breathtaking landscapes, vibrant cultures, and unforgettable moments that await you in Nepal.</p>
<p>From the snow-capped peaks of the Himalayas to the lush jungles of Chitwan, Nepal offers a visual feast for every traveler.</p>
<p>Our gallery showcases real photos from real trips — submitted by travelers and our verified operator network.</p>`,
  },
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    isPublished: true,
    content: `<h2>1. Acceptance of Terms</h2>
<p>By accessing or using Yatra Nepal ("the Platform"), you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the Platform.</p>

<h2>2. Booking & Payments</h2>
<p>All bookings are subject to availability. Prices are shown in Nepali Rupees (NPR) or US Dollars (USD) and include all applicable taxes unless stated otherwise. Payment must be completed at the time of booking. Yatra Nepal acts as an agent between the traveler and the tour operator.</p>

<h2>3. Cancellation Policy</h2>
<p>Cancellation terms are set by individual operators and are displayed on each product page. Yatra Nepal's platform fee is non-refundable. Please read cancellation terms carefully before booking.</p>

<h2>4. User Responsibilities</h2>
<p>You agree to provide accurate information when booking. You are responsible for obtaining appropriate travel insurance, permits, and documents for your trip.</p>

<h2>5. Intellectual Property</h2>
<p>All content on this Platform is the property of Yatra Nepal or its licensors. You may not reproduce or distribute any content without written permission.</p>

<h2>6. Limitation of Liability</h2>
<p>Yatra Nepal is a booking platform and is not a tour operator. We are not liable for the acts or omissions of third-party operators. Our liability is limited to the amount paid for the booking in question.</p>

<h2>7. Governing Law</h2>
<p>These Terms are governed by the laws of Nepal. Any disputes shall be subject to the jurisdiction of courts in Kathmandu, Nepal.</p>

<h2>8. Contact</h2>
<p>For questions about these Terms, contact us at <a href="mailto:legal@yatranepal.com">legal@yatranepal.com</a>.</p>`,
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    isPublished: true,
    content: `<h2>1. Information We Collect</h2>
<p>We collect information you provide directly: name, email address, phone number, payment details, and booking preferences. We also collect usage data automatically via cookies and server logs.</p>

<h2>2. How We Use Your Information</h2>
<p>Your information is used to: process bookings and payments; send booking confirmations; improve our platform; send promotional emails (opt-out available); and comply with legal obligations.</p>

<h2>3. Sharing Your Information</h2>
<p>We share your booking details with the relevant tour operator to fulfil your booking. We do not sell your personal data to third parties.</p>

<h2>4. Data Security</h2>
<p>We use industry-standard encryption (TLS) for data in transit. Passwords are hashed using Argon2 and are never stored in plain text. Payment data is handled by PCI-compliant gateways.</p>

<h2>5. Your Rights</h2>
<p>You have the right to access, correct, or delete your personal data. Contact us at <a href="mailto:privacy@yatranepal.com">privacy@yatranepal.com</a>.</p>

<h2>6. Cookies</h2>
<p>We use essential cookies for authentication and analytics cookies to improve the platform. See our Cookie Policy for full details.</p>

<h2>7. Changes to This Policy</h2>
<p>We may update this policy from time to time. We will notify you of significant changes via email or a notice on the Platform.</p>`,
  },
  {
    slug: 'refund-policy',
    title: 'Refund & Cancellation Policy',
    isPublished: true,
    content: `<h2>1. Cancellation by Customer</h2>
<p>Cancellation policies vary by product and are displayed on each booking page. Standard terms:</p>
<ul>
  <li><strong>30+ days before departure:</strong> 100% refund</li>
  <li><strong>15–29 days before departure:</strong> 75% refund</li>
  <li><strong>7–14 days before departure:</strong> 50% refund</li>
  <li><strong>0–6 days before departure:</strong> No refund</li>
</ul>

<h2>2. Cancellation by Operator</h2>
<p>If an operator cancels a tour, you will receive a full refund within 5–7 business days, or you may choose to reschedule at no extra cost.</p>

<h2>3. How to Request a Refund</h2>
<p>Log in to your account, go to My Bookings, and click "Cancel Booking". Alternatively, email <a href="mailto:support@yatranepal.com">support@yatranepal.com</a> with your booking ID.</p>

<h2>4. Processing Time</h2>
<p>Approved refunds are processed within 5–10 business days. eSewa/Khalti: 2–3 days; Bank Transfer: 5–7 days; Stripe: 7–10 days.</p>

<h2>5. Non-Refundable Items</h2>
<p>Yatra Nepal platform fees, government-issued permits, visa fees, and airline tickets booked through third-party providers are non-refundable once issued.</p>`,
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    isPublished: true,
    content: `<h2>What Are Cookies?</h2>
<p>Cookies are small text files placed on your device when you visit a website. They help the site remember your preferences and improve your experience.</p>

<h2>Cookies We Use</h2>
<p><strong>Essential Cookies (Always Active):</strong> Required for the platform to function. Includes authentication tokens and session management. These cannot be disabled.</p>
<p><strong>Analytics Cookies (Optional):</strong> Help us understand how visitors use the platform. No personal data is shared with third parties.</p>
<p><strong>Preference Cookies (Optional):</strong> Remember your settings such as language, currency, and search filters.</p>

<h2>Managing Cookies</h2>
<p>You can control and delete cookies through your browser settings. Disabling essential cookies will prevent you from logging in or completing bookings.</p>

<h2>Third-Party Cookies</h2>
<p>Our payment partners (eSewa, Khalti, Stripe) may set their own cookies during checkout to ensure secure transactions.</p>

<h2>Contact</h2>
<p>Questions? Email <a href="mailto:privacy@yatranepal.com">privacy@yatranepal.com</a>.</p>`,
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    isPublished: true,
    content: `<h2>How do I book a tour?</h2>
<p>Browse our catalog, select a tour, choose a departure date, and complete the booking form. Payment can be made via eSewa, Khalti, ConnectIPS, or international card.</p>

<h2>Is my payment secure?</h2>
<p>Yes. All payments are processed through PCI-compliant payment gateways. We never store your card details.</p>

<h2>Can I cancel my booking?</h2>
<p>Yes. Log into your account, go to My Bookings, and click Cancel. Cancellation policies vary by operator — please review the terms before booking.</p>

<h2>What is the refund process?</h2>
<p>Once a cancellation is approved, refunds are processed within 5–10 business days. See our Refund & Cancellation Policy for the full schedule.</p>

<h2>What documents do I need for a trek?</h2>
<p>For popular treks like Everest Base Camp or Annapurna Circuit, you will need a TIMS card and the relevant national park permit. Our operators will guide you through the process.</p>

<h2>What is the best time to visit Nepal?</h2>
<p>The two peak seasons are March–May (spring) and October–November (autumn). These months offer the clearest skies and best trekking conditions.</p>

<h2>Still have questions?</h2>
<p>Send us a message from our <a href="/contact">Contact page</a> — we usually reply within one working day.</p>`,
  },
];

@Injectable()
export class CmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  findAll() {
    return this.prisma.cmsPage.findMany({ orderBy: { slug: 'asc' } });
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.cmsPage.findUnique({ where: { slug } });
    if (!page || !page.isPublished) throw new NotFoundException(`Page "${slug}" not found`);
    return page;
  }

  // Admin version — returns even unpublished pages
  async findBySlugAdmin(slug: string) {
    const page = await this.prisma.cmsPage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException(`Page "${slug}" not found`);
    return page;
  }

  async findById(id: string) {
    const page = await this.prisma.cmsPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async create(dto: CreateCmsPageDto) {
    const page = await this.prisma.cmsPage.create({ data: dto });
    await this.cacheInvalidation.invalidateContent('cms');
    return page;
  }

  async update(id: string, dto: UpdateCmsPageDto) {
    await this.findById(id);
    const page = await this.prisma.cmsPage.update({ where: { id }, data: dto });
    await this.cacheInvalidation.invalidateContent('cms');
    return page;
  }

  async upsertBySlug(slug: string, dto: UpdateCmsPageDto) {
    const page = await this.prisma.cmsPage.upsert({
      where: { slug },
      create: { slug, title: dto.title ?? slug, content: dto.content ?? '', isPublished: dto.isPublished ?? false },
      update: dto,
    });
    await this.cacheInvalidation.invalidateContent('cms');
    return page;
  }

  async remove(id: string) {
    await this.findById(id);
    const page = await this.prisma.cmsPage.delete({ where: { id } });
    await this.cacheInvalidation.invalidateContent('cms');
    return page;
  }

  async seedDefaults() {
    const results: string[] = [];
    for (const page of DEFAULT_PAGES) {
      await this.prisma.cmsPage.upsert({
        where: { slug: page.slug },
        create: page,
        update: {}, // never overwrite existing content — only create if missing
      });
      results.push(page.slug);
    }
    await this.cacheInvalidation.invalidateContent('cms');
    return { seeded: results };
  }
}
