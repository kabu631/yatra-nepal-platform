'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { cmsAdminApi, type CmsPage } from '@/lib/api';

const SITE_PAGES = [
  {
    group: 'Main Pages',
    pages: [
      { slug: 'about',   title: 'About Us',   icon: '🏔', href: '/about' },
      { slug: 'gallery', title: 'Gallery',    icon: '🖼️', href: '/gallery' },
      { slug: 'contact', title: 'Contact Us', icon: '📞', href: '/contact' },
    ],
  },
  {
    group: 'Legal & Policies',
    pages: [
      { slug: 'terms',         title: 'Terms & Conditions',    icon: '📜', href: '/terms' },
      { slug: 'privacy',       title: 'Privacy Policy',        icon: '🔒', href: '/privacy' },
      { slug: 'refund-policy', title: 'Refund & Cancellation', icon: '↩️', href: '/refund-policy' },
      { slug: 'cookie-policy', title: 'Cookie Policy',         icon: '🍪', href: '/cookie-policy' },
    ],
  },
  {
    group: 'Help & Support',
    pages: [
      { slug: 'faq', title: 'FAQ', icon: '❓', href: '/faq' },
    ],
  },
];

const ALL_SLUGS = SITE_PAGES.flatMap((g) => g.pages.map((p) => p.slug));

export default function AdminCmsPage() {
  const { token } = useAuth();
  const [pagesMap, setPagesMap] = useState<Record<string, CmsPage>>({});
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState('');

  const loadPages = useCallback(() => {
    if (!token) return;
    setLoading(true);
    cmsAdminApi.list(token).then((all) => {
      const map: Record<string, CmsPage> = {};
      all.forEach((p) => { map[p.slug] = p; });
      setPagesMap(map);
    }).finally(() => setLoading(false));
  }, [token]);

  useEffect(() => { loadPages(); }, [loadPages]);

  async function handleSeed() {
    if (!token) return;
    setSeeding(true);
    try {
      const result = await cmsAdminApi.seedDefaults(token);
      setSeedMsg(`✅ ${result.seeded.length} pages initialised`);
      loadPages();
    } catch {
      setSeedMsg('Failed to seed');
    } finally {
      setSeeding(false);
      setTimeout(() => setSeedMsg(''), 4000);
    }
  }

  async function handleToggle(page: CmsPage) {
    if (!token) return;
    const updated = await cmsAdminApi.update(page.id, { isPublished: !page.isPublished }, token);
    setPagesMap((m) => ({ ...m, [updated.slug]: updated }));
  }

  const missing = ALL_SLUGS.filter((s) => !pagesMap[s]);

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Pages</h1>
          <p className="text-sm text-gray-500 mt-1">Edit the content of your site pages directly from here.</p>
        </div>
        <div className="flex items-center gap-3">
          {seedMsg && <span className="text-sm text-green-600 font-medium">{seedMsg}</span>}
          {missing.length > 0 && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
            >
              {seeding ? 'Initialising…' : `⚡ Init ${missing.length} missing page${missing.length > 1 ? 's' : ''}`}
            </button>
          )}
          {missing.length === 0 && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              {seeding ? 'Running…' : 'Re-seed defaults'}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading…</div>
      ) : (
        <div className="space-y-8">
          {SITE_PAGES.map((group) => (
            <div key={group.group}>
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 px-1">
                {group.group}
              </h2>
              <div className="bg-white rounded-none shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-50">
                {group.pages.map((def) => {
                  const page = pagesMap[def.slug];
                  return (
                    <div
                      key={def.slug}
                      className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors"
                    >
                      <span className="text-xl shrink-0 w-8 text-center">{def.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">{def.title}</p>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">/{def.slug}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {page ? (
                          <>
                            <button
                              onClick={() => handleToggle(page)}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-none transition-colors cursor-pointer border ${
                                page.isPublished
                                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {page.isPublished ? '● Published' : '○ Draft'}
                            </button>
                            <span className="text-xs text-gray-400 hidden sm:inline">
                              {new Date(page.updatedAt).toLocaleDateString()}
                            </span>
                            <Link
                              href={`/admin/cms/${page.id}/edit`}
                              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors"
                            >
                              Edit
                            </Link>
                            <a
                              href={def.href}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-blue-500 hover:text-blue-700 font-medium"
                            >
                              View ↗
                            </a>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-gray-400 italic">Not created yet</span>
                            <button
                              onClick={handleSeed}
                              disabled={seeding}
                              className="text-xs text-amber-600 hover:underline font-medium disabled:opacity-50"
                            >
                              Initialise
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
