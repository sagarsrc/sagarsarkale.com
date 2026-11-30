import Link from 'next/link';

const tabs = [
  { key: 'experience', label: 'experience', href: '/work' },
  { key: 'resume', label: 'resume', href: '/work/resume' },
] as const;

/** Tab strip shared by /work and /work/resume. */
export function WorkTabs({ active }: { active: (typeof tabs)[number]['key'] }) {
  return (
    <nav aria-label="Work views" className="mb-8 flex gap-5 border-b border-[var(--code-border)] text-sm">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? 'page' : undefined}
          className={`-mb-px border-b-2 pb-2 ${t.key === active ? 'border-[var(--fg)] font-semibold' : 'border-transparent text-[var(--fg-muted)]'}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
