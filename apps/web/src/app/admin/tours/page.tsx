import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  eyebrow: 'Catalogue',
  title: 'Tours & treks',
  description: 'Treks, expeditions, adventures, cultural tours and multi-day packages.',
  noun: 'trip',
  categories: [
    { value: 'TREKKING', label: 'Trek' },
    { value: 'EXPEDITION', label: 'Expedition' },
    { value: 'ADVENTURE', label: 'Adventure activity' },
    { value: 'TOUR_PACKAGE', label: 'Tour package' },
    { value: 'TOUR_TRAVEL', label: 'Day tour / safari' },
    { value: 'SPIRITUAL_CULTURAL', label: 'Spiritual & cultural' },
  ],
  defaultCategory: 'TREKKING',
  durationLabel: 'Duration (days)',
  durationUnit: 'Days',
  priceLabel: 'Price per person',
  groupSizeLabel: 'Max group size',
  highlightsLabel: 'Highlights & inclusions',
  highlightsPlaceholder: 'Sunrise over Everest from Kala Patthar\nTeahouse stays with all meals\nLicensed high-altitude guide',
  permitFee: true,
  quickHighlights: [
    'Guide included', 'Porter included', 'Accommodation included', 'Meals included',
    'Airport pickup', 'TIMS permit', 'National park permit', 'Equipment rental',
    'Acclimatisation days', 'Small group', 'Private option available',
  ],
  extraAction: { label: 'Itinerary', hrefBase: '/admin/itinerary' },
};

export default function ToursAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
