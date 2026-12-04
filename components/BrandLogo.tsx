import Image from 'next/image';

interface BrandLogoProps {
  className: string;
  alt?: string;
}

export default function BrandLogo({
  className,
  alt = 'Philippine Navy Reserve Force logo',
}: BrandLogoProps) {
  return (
    <span className={`relative block shrink-0 overflow-hidden ${className}`}>
      <Image src="/PN Logo.jpg" alt={alt} fill sizes="48px" className="object-contain" />
    </span>
  );
}