import Link from 'next/link';
import { Empty } from '@/components/ui';

export default function NotFound() {
  return (
    <Empty
      illustration="/illustrations/no-results.svg"
      title="Page not found"
      hint="That link doesn’t lead anywhere. The song or page may have been removed."
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Go home
          </Link>
          <Link href="/search" className="btn btn-ghost">
            Search songs
          </Link>
        </div>
      }
    />
  );
}
