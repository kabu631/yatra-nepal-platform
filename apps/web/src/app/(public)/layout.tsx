import { cookies } from 'next/headers';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { NationalityProvider } from '@/context/nationality';
import NationalityModal from '@/components/nationality-modal';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const visitorType = cookieStore.get('yatra_visitor_type')?.value;
  const countryName = cookieStore.get('yatra_country')?.value;

  return (
    <NationalityProvider initialVisitorType={visitorType} initialCountryName={countryName}>
      <NationalityModal />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </NationalityProvider>
  );
}
