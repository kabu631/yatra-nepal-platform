import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  title:           'Flights',
  description:     'Manage flight routes and schedules listed on the platform.',
  icon:            '✈️',
  categories: [
    { value: 'FLIGHT', label: 'Flight Route', emoji: '✈️' },
  ],
  defaultCategory:      'FLIGHT',
  durationLabel:        'Flight Duration (hrs)',
  durationUnit:         'Duration (hrs)',
  priceLabel:           'Price per Seat (paisa)',
  groupSizeLabel:       'Total Seats',
  highlightsLabel:      'Flight Info & Features',
  highlightsPlaceholder: 'Kathmandu (KTM) → Pokhara (PKR)\nDeparture: 8:00 AM\nDuration: ~25 minutes\nAirline: Yeti Airlines',
  quickHighlights: [
    'Direct Flight', 'In-flight Meal', 'Extra Baggage', 'Window View',
    'Mountain View Route', 'Domestic', 'International', 'Business Class',
    'Economy Class', 'On-time Guarantee', 'Online Check-in',
  ],
};

export default function FlightsAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
