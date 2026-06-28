import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  title:           'Bus Routes',
  description:     'Manage intercity and tourist bus routes and schedules.',
  icon:            '🚍',
  categories: [
    { value: 'BUS', label: 'Bus Route', emoji: '🚍' },
  ],
  defaultCategory:      'BUS',
  durationLabel:        'Journey Duration (hrs)',
  durationUnit:         'Duration (hrs)',
  priceLabel:           'Price per Seat (paisa)',
  groupSizeLabel:       'Total Seats',
  highlightsLabel:      'Bus Features & Route Info',
  highlightsPlaceholder: 'Kathmandu (Kalanki) → Pokhara (Lakeside)\nAC Tourist Deluxe\nDeparture: 7:00 AM\nDuration: ~7 hours',
  quickHighlights: [
    'AC Bus', 'Non-AC Bus', 'Night Bus', 'Sleeper Bus', 'Tourist Deluxe',
    'WiFi on Board', 'Charging Points', 'Reclining Seats', 'Blanket & Pillow',
    'Refreshment Stop', 'On-board Toilet', 'Door-to-Door Pickup',
  ],
};

export default function BusesAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
