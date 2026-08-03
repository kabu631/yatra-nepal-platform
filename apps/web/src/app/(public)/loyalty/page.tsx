import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Loyalty Rewards — Yatra Nepal',
  description: 'Earn points on every booking and redeem them for discounts on your next Nepal adventure.',
};

const TIERS = [
  {
    name: 'Explorer',
    icon: '🥾',
    color: 'from-amber-700 to-amber-900',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    points: '0 – 999',
    perks: [
      'Earn 1 point per NPR 100 spent',
      'Early access to new packages',
      'Member-only newsletter',
    ],
  },
  {
    name: 'Trekker',
    icon: '⛺',
    color: 'from-slate-500 to-slate-700',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    points: '1,000 – 4,999',
    perks: [
      'Earn 1.5 points per NPR 100 spent',
      '5% discount on all bookings',
      'Priority customer support',
      'Free permit assistance',
    ],
  },
  {
    name: 'Summit',
    icon: '🏔️',
    color: 'from-yellow-500 to-yellow-700',
    badge: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    points: '5,000 – 14,999',
    perks: [
      'Earn 2 points per NPR 100 spent',
      '10% discount on all bookings',
      'Dedicated trip coordinator',
      'Free porter upgrade (treks)',
      'Lounge access at partner hotels',
    ],
  },
  {
    name: 'Himalayan Elite',
    icon: '👑',
    color: 'from-purple-600 to-indigo-800',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    points: '15,000+',
    perks: [
      'Earn 3 points per NPR 100 spent',
      '15% discount on all bookings',
      'Personal concierge service',
      'Complimentary room upgrades',
      'Exclusive private tour options',
      'Annual gifted bonus points',
    ],
    featured: true,
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: '📋',
    title: 'Create an account',
    body: 'Sign up for free and your loyalty account is created instantly. No annual fees, no minimum spend.',
  },
  {
    step: '02',
    icon: '✈️',
    title: 'Book & earn points',
    body: 'Every confirmed booking earns you Yatra Points. The more you explore Nepal, the more you earn.',
  },
  {
    step: '03',
    icon: '⭐',
    title: 'Reach higher tiers',
    body: 'Accumulate points to unlock Trekker, Summit, and Himalayan Elite status — each with better rewards.',
  },
  {
    step: '04',
    icon: '🎁',
    title: 'Redeem for discounts',
    body: 'Use your points at checkout. 100 points = NPR 100 off. Points never expire as long as you book once a year.',
  },
];

const EARN_TABLE = [
  { category: '🥾 Trekking packages',           points: '1–3 pts / NPR 100' },
  { category: '⛰️ Expedition & mountaineering', points: '1–3 pts / NPR 100' },
  { category: '🗺️ Tour packages',               points: '1–3 pts / NPR 100' },
  { category: '🧗 Adventure activities',         points: '1–3 pts / NPR 100' },
  { category: '🛕 Spiritual & cultural tours',   points: '1–3 pts / NPR 100' },
  { category: '🏨 Hotel bookings',               points: '1–3 pts / NPR 100' },
  { category: '🚍 Bus tickets',                  points: '1–3 pts / NPR 100' },
  { category: '✈️ Flight bookings',              points: '1–3 pts / NPR 100' },
  { category: '👥 Refer a friend (first booking)', points: '200 bonus pts'  },
  { category: '⭐ Leave a verified review',       points: '50 bonus pts'    },
];

const FAQS = [
  {
    q: 'When do my points appear in my account?',
    a: 'Points are credited automatically within 24 hours of your booking being confirmed by our team. They are not credited on cancelled or refunded bookings.',
  },
  {
    q: 'Do points expire?',
    a: 'Points remain valid as long as you make at least one booking per 12-month period. Inactive accounts (no bookings for 12 months) have their points reset to zero.',
  },
  {
    q: 'Can I combine points with other discounts?',
    a: 'Yes — tier discounts and redeemed points can both be applied to the same booking. Seasonal promotional codes cannot be stacked on top.',
  },
  {
    q: 'How do I redeem points at checkout?',
    a: 'Once logged in, you\'ll see a "Use my points" toggle on the booking confirmation page. Select the number of points you wish to apply (minimum 100 points = NPR 100 off).',
  },
  {
    q: 'Can I transfer my points to someone else?',
    a: 'Points are non-transferable and linked to your registered account. They cannot be gifted, sold, or moved to another user.',
  },
  {
    q: 'How do I check my tier and point balance?',
    a: 'Log in and go to My Account → Loyalty Rewards to see your current balance, tier, and history of earned and redeemed points.',
  },
];

export default function LoyaltyPage() {
  return (
    <>
      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-[#19284D] to-[#0f1b33] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center">
          <span className="inline-block text-5xl mb-4">⭐</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight">
            Yatra Rewards
          </h1>
          <p className="text-white/80 text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
            Every trek, tour, and adventure earns you points. Climb the tiers,
            unlock exclusive benefits, and save on every Nepal trip.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/register"
              className="bg-[#FF5B00] text-white font-bold px-6 py-3 rounded-none hover:bg-[#e05000] transition-colors shadow"
            >
              Join for free
            </Link>
            <Link
              href="/catalog"
              className="bg-white/10 border border-white/30 text-white font-semibold px-6 py-3 rounded-none hover:bg-white/20 transition-colors"
            >
              Browse packages
            </Link>
          </div>
        </div>
      </div>

      {/* ── How it works ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FF5B00] mb-1">Simple &amp; transparent</p>
          <h2 className="text-2xl font-extrabold text-gray-900">How it works</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map(({ step, icon, title, body }) => (
            <div key={step} className="relative bg-white rounded-none border border-gray-100 shadow-sm p-5">
              <span className="absolute top-4 right-4 text-xs font-extrabold text-gray-200">{step}</span>
              <span className="text-3xl mb-3 block">{icon}</span>
              <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tiers ── */}
      <div className="bg-gray-50 border-y border-gray-100 py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5B00] mb-1">Membership levels</p>
            <h2 className="text-2xl font-extrabold text-gray-900">Four tiers, better rewards every step</h2>
            <p className="text-sm text-gray-500 mt-1">Points multiply and discounts grow as you climb</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`relative bg-white rounded-none border shadow-sm overflow-hidden ${tier.featured ? 'border-purple-300 ring-2 ring-purple-200' : 'border-gray-100'}`}
              >
                {tier.featured && (
                  <div className="bg-purple-600 text-white text-[10px] font-extrabold uppercase tracking-widest text-center py-1">
                    Top tier
                  </div>
                )}
                {/* Header gradient */}
                <div className={`bg-gradient-to-br ${tier.color} text-white px-5 pt-5 pb-6`}>
                  <span className="text-3xl block mb-2">{tier.icon}</span>
                  <h3 className="font-extrabold text-lg">{tier.name}</h3>
                  <p className="text-white/70 text-xs mt-0.5">{tier.points} pts</p>
                </div>
                {/* Perks */}
                <ul className="p-4 space-y-2">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-xs text-gray-700">
                      <span className="text-green-500 font-bold mt-0.5 shrink-0">✓</span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="text-xs text-center text-gray-400 mt-6">
            Earn multipliers (1×, 1.5×, 2×, 3×) apply automatically based on your tier at the time of booking.
          </p>
        </div>
      </div>

      {/* ── Earn table ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FF5B00] mb-1">All categories covered</p>
          <h2 className="text-2xl font-extrabold text-gray-900">Ways to earn points</h2>
        </div>
        <div className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-5 py-3 font-semibold text-gray-700">Activity</th>
                <th className="text-right px-5 py-3 font-semibold text-gray-700">Points earned</th>
              </tr>
            </thead>
            <tbody>
              {EARN_TABLE.map(({ category, points }, i) => (
                <tr key={i} className={i % 2 === 0 ? '' : 'bg-gray-50/50'}>
                  <td className="px-5 py-3 text-gray-700">{category}</td>
                  <td className="px-5 py-3 text-right font-semibold text-[#FF5B00]">{points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 bg-amber-50 border-t border-amber-100">
            <p className="text-xs text-amber-700">
              <strong>Note:</strong> Points shown are for Explorer (base) tier. Trekker, Summit &amp; Himalayan Elite members earn 1.5×, 2×, and 3× respectively.
            </p>
          </div>
        </div>
      </div>

      {/* ── Redeem ── */}
      <div className="bg-gradient-to-br from-[#FFF4EE] to-[#FFF4EE] border-y border-[#FF5B00]/20 py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-4xl block mb-3">🎁</span>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Redeeming is easy</h2>
          <p className="text-gray-600 max-w-xl mx-auto mb-8 text-sm leading-relaxed">
            At checkout, simply toggle <strong>"Use my points"</strong>. Every{' '}
            <strong>100 points = NPR 100</strong> off your booking. You can apply all or part of your balance —
            the rest stays in your account for next time.
          </p>
          <div className="inline-grid grid-cols-3 gap-4 text-center">
            {[
              { points: '100 pts', value: 'NPR 100 off' },
              { points: '500 pts', value: 'NPR 500 off' },
              { points: '1,000 pts', value: 'NPR 1,000 off' },
            ].map(({ points, value }) => (
              <div key={points} className="bg-white rounded-none border border-[#FF5B00]/20 px-5 py-4 shadow-sm">
                <p className="text-xl font-extrabold text-[#FF5B00]">{points}</p>
                <p className="text-xs text-gray-500 mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-extrabold text-gray-900">Common questions</h2>
        </div>
        <div className="space-y-4">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group bg-white rounded-none border border-gray-100 shadow-sm">
              <summary className="flex items-center justify-between px-5 py-4 cursor-pointer font-semibold text-gray-900 text-sm select-none list-none">
                {q}
                <span className="text-gray-400 group-open:rotate-180 transition-transform shrink-0 ml-2">▾</span>
              </summary>
              <p className="px-5 pb-4 text-sm text-gray-600 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </div>

      {/* ── CTA ── */}
      <div className="bg-[#19284D] text-white py-14 text-center px-4">
        <h2 className="text-2xl font-extrabold mb-2">Ready to start earning?</h2>
        <p className="text-gray-400 mb-7 text-sm">
          Create a free account and earn points from your very first booking.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/register"
            className="bg-[#FF5B00] hover:bg-[#e05000] text-white font-bold px-8 py-3 rounded-none transition-colors shadow"
          >
            Create free account
          </Link>
          <Link
            href="/catalog"
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-8 py-3 rounded-none transition-colors"
          >
            Explore Nepal packages
          </Link>
        </div>
      </div>
    </>
  );
}
