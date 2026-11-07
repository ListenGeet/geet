import { Spinner } from '@/components/ui';

/** Skeleton shown while any route segment loads (nested routes inherit it). */
export default function Loading() {
  return (
    <div className="px-4 py-6 md:px-8">
      <Spinner />
    </div>
  );
}
