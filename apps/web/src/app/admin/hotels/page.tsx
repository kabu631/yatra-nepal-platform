import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  title:           'Hotels',
  description:     'Manage hotel properties and guest houses listed on the platform.',
  icon:            '🏨',
  categories: [
    { value: 'HOTEL', label: 'Hotel / Guest House', emoji: '🏨' },
  ],
  defaultCategory:      'HOTEL',
  durationLabel:        'Min Stay (nights)',
  durationUnit:         'Min Nights',
  priceLabel:           'Price per Night (paisa)',
  groupSizeLabel:       'Max Guests',
  highlightsLabel:      'Amenities & Features',
  highlightsPlaceholder: 'Free WiFi\n24-hour front desk\nAir conditioning\nRestaurant on-site',
  quickHighlights: [
    'Free WiFi', 'Air Conditioning', 'Restaurant', 'Swimming Pool',
    'Gym / Fitness', 'Spa', 'Airport Transfer', 'Parking', 'Bar / Lounge',
    'Room Service', 'Laundry', 'Conference Room', 'Rooftop Terrace', 'Hot Shower',
  ],
};

export default function HotelsAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
