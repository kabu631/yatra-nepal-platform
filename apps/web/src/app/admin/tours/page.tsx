import ServiceProductsPage, { type ServiceConfig } from '@/components/admin/service-products-page';

const CONFIG: ServiceConfig = {
  title:           'Tours & Treks',
  description:     'Manage trekking, expeditions, adventure, cultural, and travel packages.',
  icon:            '🏔',
  categories: [
    { value: 'TREKKING',           label: 'Trekking',             emoji: '🥾' },
    { value: 'EXPEDITION',         label: 'Expedition',           emoji: '⛰️' },
    { value: 'ADVENTURE',          label: 'Adventure',            emoji: '🧗' },
    { value: 'TOUR_PACKAGE',       label: 'Tour Package',         emoji: '🗺️' },
    { value: 'TOUR_TRAVEL',        label: 'Tour & Travel',        emoji: '🚌' },
    { value: 'SPIRITUAL_CULTURAL', label: 'Spiritual & Cultural', emoji: '🛕' },
  ],
  defaultCategory:      'TREKKING',
  durationLabel:        'Duration (days)',
  durationUnit:         'Days',
  priceLabel:           'Price per Person (paisa)',
  groupSizeLabel:       'Max Group Size',
  highlightsLabel:      'Tour Highlights',
  highlightsPlaceholder: 'View of Everest from Kala Patthar\nKhumbu Icefall crossing\nTeahouse accommodation included\nCertified high-altitude guide',
  quickHighlights: [
    'Guide Included', 'Porter Included', 'Accommodation Included', 'Meals Included',
    'Airport Pickup', 'TIMS Permit', 'National Park Permit', 'Equipment Rental',
    'Acclimatization Days', 'Small Group (max 12)', 'Private Option Available',
    'Helicopter Rescue Insurance', 'Certificate of Completion',
  ],
  extraAction: {
    label: 'Itinerary',
    hrefBase: '/admin/itinerary',
  },
};

export default function ToursAdminPage() {
  return <ServiceProductsPage config={CONFIG} />;
}
