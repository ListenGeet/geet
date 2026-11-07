import Image from 'next/image';

export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Image
      src="/brand/geet-wordmark-white.png"
      alt=""
      width={272}
      height={89}
      sizes="272px"
      priority
      className={className}
    />
  );
}
