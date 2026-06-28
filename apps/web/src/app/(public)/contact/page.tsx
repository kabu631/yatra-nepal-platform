import type { Metadata } from 'next';
import ContactForm from './contact-form';
import { cmsApi } from '@/lib/api';
import CmsPageContent from '@/components/cms-page';
import CompanySidebar from '@/components/company-sidebar';

export const metadata: Metadata = { title: 'Contact Us — Yatra Nepal' };

export default async function ContactPage() {
  const page = await cmsApi.getBySlug('contact').catch(() => null);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col lg:flex-row gap-10">

        <CompanySidebar activePath="/contact" />

        <div className="flex-1 min-w-0">
          <div className="mb-8">
            <h1 className="text-4xl font-extrabold text-gray-900 mb-2">
              {page?.title ?? 'Contact Us'}
            </h1>
            <p className="text-gray-500 text-sm">We&apos;d love to hear from you. Our team replies within 24 hours.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              {page ? (
                <CmsPageContent page={page} />
              ) : (
                <div className="space-y-5 text-gray-600 text-sm leading-relaxed">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">📍</span>
                    <div>
                      <p className="font-semibold text-gray-900">Office Address</p>
                      <p>Thamel, Kathmandu 44600, Nepal</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">📞</span>
                    <div>
                      <p className="font-semibold text-gray-900">Phone</p>
                      <p>+977-1-4444444 (Mon–Sun, 6 AM – 10 PM NST)</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">📧</span>
                    <div>
                      <p className="font-semibold text-gray-900">Email</p>
                      <p>hello@yatranepal.com</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">💬</span>
                    <div>
                      <p className="font-semibold text-gray-900">WhatsApp</p>
                      <p>+977-98XXXXXXXX</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <ContactForm />
          </div>
        </div>

      </div>
    </div>
  );
}
