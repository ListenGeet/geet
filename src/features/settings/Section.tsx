import { useId } from 'react';

/** A titled card on the Settings page. */
export default function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-2xl bg-plum p-5 md:p-6">
      <h2 id={id} className="mb-4 text-lg font-extrabold">
        {title}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
