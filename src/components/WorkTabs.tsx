import Link from 'next/link';
import type { ReactNode } from 'react';

const tabs = [
  { key: 'experience', label: 'experience', href: '/work' },
  { key: 'resume', label: 'resume', href: '/work/resume' },
] as const;

/** Tab strip shared by /work and /work/resume: a full-width rule with an underlined active tab,
 *  and an optional action (e.g. download) on the right, above the rule. */
export function WorkTabs({ active, action }: { active: (typeof tabs)[number]['key']; action?: ReactNode }) {
  return (
    <div className="mb-8 mt-5 flex items-end justify-between gap-4 border-b border-[var(--code-border)]">
    <nav aria-label="Work views" className="flex gap-7">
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
    {action}
    </div>
  );
}
