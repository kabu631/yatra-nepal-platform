import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  eyebrow: 'Transport',
  title: 'Flights',
  description: 'Domestic mountain hops and international routes.',
  noun: 'flight',
  categories: [{ value: 'FLIGHT', label: 'Flight route' }],
  defaultCategory: 'FLIGHT',
  durationLabel: 'Flight time (hours)',
  durationUnit: 'Hours',
  priceLabel: 'Price per seat',
  groupSizeLabel: 'Seats',
  highlightsLabel: 'Flight details',
  highlightsPlaceholder: 'Kathmandu (KTM) → Pokhara (PKR)\nMountain views on the right-hand side\n20 kg checked baggage',
  quickHighlights: [
    'Direct flight', 'Mountain-view route', 'Checked baggage included', 'Domestic',
    'International', 'Economy', 'Business', 'Online check-in',
  ],
};

export default function FlightsAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
