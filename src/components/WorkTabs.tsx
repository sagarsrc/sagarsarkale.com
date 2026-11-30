import Link from 'next/link';

const tabs = [
  { key: 'experience', label: 'experience', href: '/work' },
  { key: 'resume', label: 'resume', href: '/work/resume' },
] as const;

/** Tab strip shared by /work and /work/resume: a full-width rule with an underlined active tab. */
export function WorkTabs({ active }: { active: (typeof tabs)[number]['key'] }) {
  return (
    <nav aria-label="Work views" className="mb-8 mt-5 flex gap-7 border-b border-[var(--code-border)]">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            // Inline colour: globals.css sets a/a:hover colour outside any layer, which beats utilities.
            style={{ color: on ? 'var(--fg)' : 'var(--fg-muted)' }}
            className={`-mb-px border-b-2 pb-2.5 text-[0.95rem] tracking-tight transition-colors ${on ? 'border-[var(--accent)] font-semibold' : 'border-transparent hover:border-[var(--fg-muted)]'}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
