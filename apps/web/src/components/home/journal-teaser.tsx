import type { JournalEntry } from '@/lib/journal';
import JournalCard from '../journal-card';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

export default function JournalTeaser({ entries }: { entries: JournalEntry[] }) {
  if (entries.length === 0) return null;
  const [lead, ...rest] = entries.slice(0, 3);

  return (
    <section className="bg-sand-100 py-20 lg:py-28">
      <div className="container-x">
        <SectionHeading
          eyebrow="The journal"
          title={<>Stories from the <span className="serif-accent text-brand-500">trail</span></>}
          description="Guides, festivals and field notes from the people who live here."
          action={{ href: '/blog', label: 'Read the journal' }}
        />
        <div className="mt-12 grid gap-8 lg:grid-cols-[1.35fr_1fr_1fr]">
          <Reveal>
            <JournalCard entry={lead} featured sizes="(min-width: 1024px) 42vw, 100vw" />
          </Reveal>
          {rest.map((entry, i) => (
            <Reveal key={entry.slug} delay={(i + 1) * 100}>
              <JournalCard entry={entry} sizes="(min-width: 1024px) 28vw, 100vw" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
