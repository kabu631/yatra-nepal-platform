import CountUp from '../ui/count-up';
import Reveal from '../ui/reveal';

const FACTS = [
  { value: 8, suffix: '', label: 'of the world’s 14 peaks above 8,000 m stand in Nepal' },
  { value: 8849, suffix: ' m', label: 'Mount Everest — the highest point on Earth' },
  { value: 1300, suffix: '+', label: 'Himalayan summits above 6,000 m' },
  { value: 4, suffix: '', label: 'UNESCO World Heritage Sites, from Lumbini to Chitwan' },
];

/** A band of Nepal facts; numbers count up as they scroll into view. */
export default function StatsBand() {
  return (
    <section aria-label="Nepal in numbers" className="relative border-y border-brand-500/70 bg-navy-800 text-white">
      <div className="container-x grid grid-cols-2 divide-brand-500/50 py-14 lg:grid-cols-4 lg:divide-x lg:py-16">
        {FACTS.map((fact, i) => (
          <Reveal key={fact.label} className="px-3 py-4 sm:px-4 lg:px-8" delay={i * 90}>
            <p className="whitespace-nowrap font-heading text-3xl font-extrabold tracking-tight min-[400px]:text-4xl sm:text-5xl lg:text-4xl xl:text-5xl">
              <CountUp value={fact.value} />
              <span className="text-brand-400">{fact.suffix}</span>
            </p>
            <p className="mt-3 max-w-[15rem] text-sm leading-relaxed text-white/60">{fact.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
