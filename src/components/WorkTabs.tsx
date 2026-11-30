import Link from 'next/link';

const tabs = [
  { key: 'experience', label: 'experience', href: '/work' },
  { key: 'resume', label: 'resume', href: '/work/resume' },
] as const;

/** Tab strip shared by /work and /work/resume. */
export function WorkTabs({ active }: { active: (typeof tabs)[number]['key'] }) {
  return (
    <nav aria-label="Work views" className="mb-8 inline-flex gap-1 rounded-full border border-[var(--code-border)] bg-[var(--surface)] p-1 text-sm">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? 'page' : undefined}
          // Inline colour: globals.css sets a/a:hover colour outside any layer, which beats utilities.
          style={{ color: t.key === active ? 'var(--bg)' : 'var(--fg-secondary)' }}
          className={`rounded-full px-4 py-1.5 transition-colors ${t.key === active ? 'bg-[var(--fg)] font-semibold' : 'hover:bg-[var(--code-border)]'}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
