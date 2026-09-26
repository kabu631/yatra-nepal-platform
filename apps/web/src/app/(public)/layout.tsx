import Header from '@/components/header';
import Footer from '@/components/footer';
import { NationalityProvider } from '@/context/nationality';
import NationalityModal from '@/components/nationality-modal';
import CookieConsent from '@/components/cookie-consent';
import Analytics from '@/components/analytics';
import BackToTop from '@/components/back-to-top';

// No cookies() or headers() here: every public page can be statically rendered
// and cached. Visitor pricing is applied client-side (see context/nationality).
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <NationalityProvider>
      <NationalityModal />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <BackToTop />
      <CookieConsent />
      <Analytics />
    </NationalityProvider>
  );
}
