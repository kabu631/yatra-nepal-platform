import Link from 'next/link';

const COMPANY_LINKS = [
  { href: '/about',          label: 'About Us',                  icon: '🏢' },
  { href: '/contact',        label: 'Contact Us',                icon: '📩' },
  { href: '/faq',            label: 'FAQ',                       icon: '❓' },
  { href: '/gallery',        label: 'Gallery',                   icon: '🖼️' },
  { href: '/blog',           label: 'Travel Blog',               icon: '✍️' },
];

const LEGAL_LINKS = [
  { href: '/privacy',        label: 'Privacy Policy'    },
  { href: '/terms',          label: 'Terms & Conditions' },
  { href: '/refund-policy',  label: 'Refund Policy'      },
  { href: '/cookie-policy',  label: 'Cookie Policy'      },
];

interface Props {
  activePath?: string;
}

export default function CompanySidebar({ activePath }: Props) {
  return (
    <aside className="w-full lg:w-64 shrink-0 space-y-6">

      {/* Quick contact card */}
      <div className="bg-red-600 text-white rounded-none p-5">
        <p className="text-xs font-bold uppercase tracking-widest mb-3 opacity-80">Need help?</p>
        <p className="text-sm font-semibold mb-1">Talk to our team</p>
        <p className="text-xs opacity-80 mb-4 leading-relaxed">
          Our Nepal travel experts are available every day, 6 AM – 10 PM NST.
        </p>
        <a
          href="tel:+977-1-4444444"
          className="block text-center bg-white text-red-600 font-bold text-sm px-4 py-2 rounded-none hover:bg-red-50 transition-colors"
        >
          📞 +977-1-4444444
        </a>
        <Link
          href="/contact"
          className="block text-center text-white text-xs mt-2 underline hover:no-underline opacity-80"
        >
          Or send a message →
        </Link>
      </div>

      {/* Navigation */}
      <div className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-4 pt-4 pb-2">Company</p>
        <nav className="pb-2">
          {COMPANY_LINKS.map(({ href, label, icon }) => {
            const isActive = activePath === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-red-50 text-red-600 border-r-2 border-red-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="text-base">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-gray-100 mx-4" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-4 pt-3 pb-2">Legal</p>
        <nav className="pb-2">
          {LEGAL_LINKS.map(({ href, label }) => {
            const isActive = activePath === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-red-50 text-red-600 border-r-2 border-red-600'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Explore CTA */}
      <div className="bg-gray-900 text-white rounded-none p-5">
        <p className="text-sm font-bold mb-1">Ready to explore Nepal?</p>
        <p className="text-xs opacity-60 mb-4 leading-relaxed">
          Browse 500+ tours, treks & adventures with verified local suppliers.
        </p>
        <Link
          href="/catalog"
          className="block text-center bg-red-600 hover:bg-red-700 text-white font-bold text-sm px-4 py-2.5 rounded-none transition-colors"
        >
          Browse Experiences →
        </Link>
      </div>

    </aside>
  );
}
