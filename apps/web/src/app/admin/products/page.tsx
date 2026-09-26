import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  eyebrow: 'Catalogue',
  title: 'All products',
  description: 'Every listing on the site in one place — trips, stays and transport.',
  noun: 'listing',
  categories: [
    { value: 'TREKKING', label: 'Trek' },
    { value: 'EXPEDITION', label: 'Expedition' },
    { value: 'ADVENTURE', label: 'Adventure activity' },
    { value: 'TOUR_PACKAGE', label: 'Tour package' },
    { value: 'TOUR_TRAVEL', label: 'Day tour / safari' },
    { value: 'SPIRITUAL_CULTURAL', label: 'Spiritual & cultural' },
    { value: 'HOTEL', label: 'Hotel' },
    { value: 'FLIGHT', label: 'Flight' },
    { value: 'BUS', label: 'Bus route' },
  ],
  defaultCategory: 'TOUR_PACKAGE',
  durationLabel: 'Duration (days · hours for transport · nights for hotels)',
  durationUnit: 'Duration',
  priceLabel: 'Price',
  groupSizeLabel: 'Capacity',
  highlightsLabel: 'Highlights',
  highlightsPlaceholder: 'One highlight per line',
  permitFee: true,
};

export default function AdminProductsPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
