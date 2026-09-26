import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  eyebrow: 'Stays',
  title: 'Hotels',
  description: 'Hotels, lodges and guest houses travellers can add to their trip.',
  noun: 'hotel',
  categories: [{ value: 'HOTEL', label: 'Hotel / guest house' }],
  defaultCategory: 'HOTEL',
  durationLabel: 'Minimum stay (nights)',
  durationUnit: 'Min nights',
  priceLabel: 'Price per night',
  groupSizeLabel: 'Max guests',
  highlightsLabel: 'Amenities & features',
  highlightsPlaceholder: 'Lake-view rooms\nBreakfast included\nFree Wi-Fi',
  quickHighlights: [
    'Free Wi-Fi', 'Breakfast included', 'Air conditioning', 'Restaurant', 'Swimming pool',
    'Spa', 'Airport transfer', 'Parking', 'Room service', 'Rooftop terrace', 'Hot shower',
  ],
};

export default function HotelsAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
