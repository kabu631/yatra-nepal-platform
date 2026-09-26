import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  eyebrow: 'Transport',
  title: 'Bus routes',
  description: 'Tourist coaches and intercity buses between Nepal’s main hubs.',
  noun: 'bus route',
  categories: [{ value: 'BUS', label: 'Bus route' }],
  defaultCategory: 'BUS',
  durationLabel: 'Journey time (hours)',
  durationUnit: 'Hours',
  priceLabel: 'Price per seat',
  groupSizeLabel: 'Seats',
  highlightsLabel: 'Route & bus details',
  highlightsPlaceholder: 'Kathmandu (Kalanki) → Pokhara (Tourist bus park)\nTourist deluxe coach\nLunch stop on the way',
  quickHighlights: [
    'Air-conditioned', 'Tourist deluxe', 'Reclining seats', 'Charging points',
    'Wi-Fi on board', 'Refreshment stop', 'Hotel pickup',
  ],
};

export default function BusesAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
