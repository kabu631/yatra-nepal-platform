import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8 mb-10">

          {/* Brand */}
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <div className="font-bold text-white text-lg mb-3">🏔 Yatra Nepal</div>
            <p className="text-sm leading-relaxed mb-4">
              Nepal&apos;s trusted travel marketplace. Book verified tours, treks, flights, hotels,
              and buses with local experts.
            </p>
            <div className="flex gap-2 flex-wrap">
              {['eSewa', 'Khalti', 'ConnectIPS', 'Stripe'].map((p) => (
                <span key={p} className="text-xs bg-gray-800 text-gray-300 px-2.5 py-1 rounded-full">{p}</span>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/catalog" className="hover:text-white transition-colors">All Tours</Link></li>
              <li><Link href="/catalog?category=TREKKING" className="hover:text-white transition-colors">Trekking</Link></li>
              <li><Link href="/catalog?category=EXPEDITION" className="hover:text-white transition-colors">Expeditions</Link></li>
              <li><Link href="/catalog?category=ADVENTURE" className="hover:text-white transition-colors">Adventure</Link></li>
              <li><Link href="/?service=flights" className="hover:text-white transition-colors">Flights</Link></li>
              <li><Link href="/?service=hotels" className="hover:text-white transition-colors">Hotels</Link></li>
              <li><Link href="/catalog?category=BUS" className="hover:text-white transition-colors">Buses</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Company</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/blog" className="hover:text-white transition-colors">Blog</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link href="/faq" className="hover:text-white transition-colors">FAQ</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Account</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              <li><Link href="/register" className="hover:text-white transition-colors">Register</Link></li>
              <li><Link href="/bookings" className="hover:text-white transition-colors">My Bookings</Link></li>
              <li><Link href="/loyalty" className="hover:text-white transition-colors">Loyalty Points</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Legal</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-white transition-colors">Refund Policy</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-white transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} Yatra Nepal. All rights reserved.</p>
          <p className="text-gray-600">Made with ❤️ in Nepal</p>
        </div>
      </div>
    </footer>
  );
}
