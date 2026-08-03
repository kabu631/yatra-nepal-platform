'use client';

import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-[#19284D] text-slate-300 mt-auto border-t border-slate-800">
      {/* ── Top Newsletter Bar ── */}
      <div className="border-b border-slate-800/80 py-12 bg-[#0E1833]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="text-[#FF5B00] text-xs font-extrabold uppercase tracking-widest block mb-1">
              Stay Connected
            </span>
            <h3 className="text-2xl sm:text-3xl font-heading font-bold text-white tracking-tight">
              Get Exclusive Nepal Travel Deals &amp; Guides
            </h3>
            <p className="text-slate-300 text-sm sm:text-base mt-1">
              Subscribe for seasonal trekking discounts, flight deals, and insider Himalayan travel stories.
            </p>
          </div>

          <form className="flex w-full md:w-auto gap-2" onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              placeholder="Enter your email address..."
              required
              className="bg-[#19284D] border border-slate-700 text-white placeholder-slate-400 text-sm px-5 py-3.5 rounded-none focus:outline-none focus:ring-2 focus:ring-[#FF5B00] min-w-[280px]"
            />
            <button
              type="submit"
              className="bg-[#FF5B00] hover:bg-[#e05000] text-white text-sm font-extrabold px-7 py-3.5 rounded-none transition-all shadow-md shadow-[#FF5B00]/20 whitespace-nowrap cursor-pointer uppercase tracking-wider"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      {/* ── Main Footer Columns ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8 mb-12">

          {/* Brand Col */}
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4 group">
              <div className="w-10 h-10 rounded-none bg-[#FF5B00] text-white flex items-center justify-center font-bold shadow-md shadow-[#FF5B00]/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <span className="font-heading font-bold text-2xl sm:text-3xl tracking-tight text-white leading-none">
                Yatra<span className="text-[#FF5B00]">Nepal</span>
              </span>
            </Link>

            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Nepal&apos;s premier travel marketplace. Book 100% verified tours, mountain treks, flights, hotels, and luxury bus routes with local experts.
            </p>

            <div className="space-y-2.5">
              <span className="text-xs uppercase tracking-wider font-extrabold text-[#FF5B00] block">Accepted Gateways</span>
              <div className="flex gap-2 flex-wrap">
                {['eSewa', 'Khalti', 'ConnectIPS', 'Visa', 'Mastercard', 'Stripe'].map((p) => (
                  <span key={p} className="text-xs font-bold bg-[#0E1833] text-slate-200 px-3.5 py-1.5 rounded-none border border-slate-700">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-white font-heading font-bold text-lg sm:text-xl uppercase tracking-wider mb-5">Explore Tours</h4>
            <ul className="space-y-3 text-sm font-medium text-slate-300">
              <li><Link href="/catalog?category=TREKKING" className="hover:text-[#FF5B00] transition-colors">Himalayan Trekking</Link></li>
              <li><Link href="/catalog?category=EXPEDITION" className="hover:text-[#FF5B00] transition-colors">Mountain Expeditions</Link></li>
              <li><Link href="/catalog?category=ADVENTURE" className="hover:text-[#FF5B00] transition-colors">Adventure Sports</Link></li>
              <li><Link href="/catalog?category=SPIRITUAL_CULTURAL" className="hover:text-[#FF5B00] transition-colors">Cultural &amp; Spiritual</Link></li>
              <li><Link href="/flights" className="hover:text-[#FF5B00] transition-colors">Domestic Flights</Link></li>
              <li><Link href="/hotels" className="hover:text-[#FF5B00] transition-colors">Luxury Resorts &amp; Hotels</Link></li>
              <li><Link href="/buses" className="hover:text-[#FF5B00] transition-colors">Tourist Bus Routes</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-white font-heading font-bold text-lg sm:text-xl uppercase tracking-wider mb-5">Company</h4>
            <ul className="space-y-3 text-sm font-medium text-slate-300">
              <li><Link href="/about" className="hover:text-[#FF5B00] transition-colors">About Yatra Nepal</Link></li>
              <li><Link href="/blog" className="hover:text-[#FF5B00] transition-colors">Travel Blog &amp; Guides</Link></li>
              <li><Link href="/contact" className="hover:text-[#FF5B00] transition-colors">Contact Support</Link></li>
              <li><Link href="/faq" className="hover:text-[#FF5B00] transition-colors">Frequently Asked Questions</Link></li>
              <li><Link href="/gallery" className="hover:text-[#FF5B00] transition-colors">Nepal Photo Gallery</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-white font-heading font-bold text-lg sm:text-xl uppercase tracking-wider mb-5">Traveler Portal</h4>
            <ul className="space-y-3 text-sm font-medium text-slate-300">
              <li><Link href="/login" className="hover:text-[#FF5B00] transition-colors">Sign In</Link></li>
              <li><Link href="/register" className="hover:text-[#FF5B00] transition-colors">Create Account</Link></li>
              <li><Link href="/bookings" className="hover:text-[#FF5B00] transition-colors">Manage Bookings</Link></li>
              <li><Link href="/loyalty" className="hover:text-[#FF5B00] transition-colors">Loyalty Rewards Program</Link></li>
              <li><Link href="/wishlist" className="hover:text-[#FF5B00] transition-colors">Saved Wishlist</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-white font-heading font-bold text-lg sm:text-xl uppercase tracking-wider mb-5">Legal &amp; Trust</h4>
            <ul className="space-y-3 text-sm font-medium text-slate-300">
              <li><Link href="/terms" className="hover:text-[#FF5B00] transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-[#FF5B00] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#FF5B00] transition-colors">Cancellation &amp; Refund Policy</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-[#FF5B00] transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>

        </div>

        {/* ── Bottom Bar ── */}
        <div className="border-t border-slate-800/80 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm font-semibold text-slate-400">
          <p suppressHydrationWarning>© {new Date().getFullYear()} Yatra Nepal Marketplace Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Kathmandu • Pokhara • Lalitpur</span>
            <span className="text-slate-700">|</span>
            <span className="text-[#FF5B00] font-extrabold uppercase tracking-wider">Nepal&apos;s Premier Marketplace</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
