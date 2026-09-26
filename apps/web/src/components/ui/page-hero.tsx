import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import Breadcrumbs, { type Crumb } from './breadcrumbs';

interface Props {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  image: { src: string | StaticImageData; alt?: string };
  breadcrumbs?: Crumb[];
  /** Extra content under the text: search forms, stats, filters. */
  children?: ReactNode;
  size?: 'md' | 'lg';
  priority?: boolean;
}

/** Dark photo band that opens inner pages; the header floats over it. */
export default function PageHero({ eyebrow, title, description, image, breadcrumbs, children, size = 'md', priority = true }: Props) {
  const isStatic = typeof image.src !== 'string';
  return (
    // A minimum height with bottom-aligned text: when the web font arrives and a line
    // rewraps, the hero absorbs it instead of pushing the page down (layout shift).
    <section
      className={`relative isolate flex flex-col justify-end overflow-hidden bg-navy-950 text-white ${
        size === 'lg' ? 'min-h-[32rem] sm:min-h-[36rem] lg:min-h-[40rem]' : 'min-h-[27rem] sm:min-h-[30rem] lg:min-h-[32rem]'
      }`}
    >
      <Image
        src={image.src}
        alt={image.alt ?? ''}
        fill
        priority={priority}
        sizes="100vw"
        quality={80}
        placeholder={isStatic ? 'blur' : 'empty'}
        className="-z-10 animate-ken-burns object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/90 via-navy-950/55 to-navy-950/15" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-transparent to-navy-950/50" aria-hidden="true" />

      <div className={`container-x pt-[calc(var(--header-h)+2.5rem)] ${size === 'lg' ? 'pb-16 lg:pb-24 lg:pt-[calc(var(--header-h)+5rem)]' : 'pb-12 lg:pb-16 lg:pt-[calc(var(--header-h)+3.5rem)]'}`}>
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        <div className={`max-w-3xl ${breadcrumbs ? 'mt-6' : ''}`}>
          {eyebrow && <p className="eyebrow animate-fade-up !text-brand-400">{eyebrow}</p>}
          <h1 className={`hero-text-shadow mt-4 animate-fade-up font-extrabold leading-[1.04] tracking-tight [animation-delay:80ms] ${size === 'lg' ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-4xl sm:text-5xl'}`}>
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-2xl animate-fade-up text-base leading-relaxed text-white/75 [animation-delay:160ms] sm:text-lg">{description}</p>
          )}
        </div>
        {children && <div className="mt-8 animate-fade-up [animation-delay:240ms]">{children}</div>}
      </div>
    </section>
  );
}
