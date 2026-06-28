'use client';

interface Props {
  src: string;
}

export default function HeroImage({ src }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="absolute inset-0 w-full h-full object-cover"
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  );
}
