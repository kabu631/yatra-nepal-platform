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
      <div className="bg-[#FF5B00] text-white rounded-none p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest mb-3 opacity-90">Need help?</p>
        <p className="text-sm font-semibold mb-1">Talk to our team</p>
        <p className="text-xs opacity-90 mb-4 leading-relaxed">
          Our Nepal travel experts are available every day, 6 AM – 10 PM NST.
        </p>
        <a
          href="tel:+977-1-4444444"
          className="block text-center bg-white text-[#FF5B00] font-bold text-sm px-4 py-2 rounded-none hover:bg-slate-50 transition-colors shadow-sm"
        >
          📞 +977-1-4444444
        </a>
        <Link
          href="/contact"
          className="block text-center text-white text-xs mt-2.5 underline hover:no-underline opacity-90"
        >
          Or send a message →
        </Link>
      </div>

      {/* Navigation */}
      <div className="bg-white rounded-none border border-slate-200/80 shadow-sm overflow-hidden">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-4 pt-4 pb-2">Company</p>
        <nav className="pb-2">
          {COMPANY_LINKS.map(({ href, label, icon }) => {
            const isActive = activePath === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#FFF4EE] text-[#FF5B00] border-r-4 border-[#FF5B00] font-bold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#19284D]'
                }`}
              >
                <span className="text-base">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 mx-4" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-4 pt-3 pb-2">Legal</p>
        <nav className="pb-2">
          {LEGAL_LINKS.map(({ href, label }) => {
            const isActive = activePath === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#FFF4EE] text-[#FF5B00] border-r-4 border-[#FF5B00] font-bold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Explore CTA */}
      <div className="bg-[#19284D] text-white rounded-none p-5 shadow-sm">
        <p className="text-sm font-bold mb-1">Ready to explore Nepal?</p>
        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          Browse 500+ tours, treks & adventures with verified local suppliers.
        </p>
        <Link
          href="/catalog"
          className="block text-center bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold text-sm px-4 py-2.5 rounded-none transition-colors shadow-sm uppercase tracking-wider"
        >
          Browse Experiences →
        </Link>
      </div>

    </aside>
  );
}
