import Image from 'next/image';

interface BrandLogoProps {
  className: string;
  alt?: string;
}

export default function BrandLogo({
  className,
  alt = '122nd Naval Combat Support Squadron Reserve logo',
}: BrandLogoProps) {
  return (
    <span className={`relative block shrink-0 overflow-hidden ${className}`}>
      <Image src="/122nd.jpg" alt={alt} fill sizes="48px" className="object-contain" />
    </span>
  );
}