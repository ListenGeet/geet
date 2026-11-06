import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';

export default function Page() {
  return (
    <div className="flex flex-col items-center gap-4">
      <SignUp />
      <p className="max-w-xs text-center text-xs text-dim">
        By signing up you confirm you are 13 or older and agree to the{' '}
        <Link href="/terms" className="underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
