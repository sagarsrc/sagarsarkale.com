import { createPageMetadata } from '@/lib/metadata';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { DownloadResumeButton, ResumeFrame } from '@/components/ResumeFrame';
import { WorkTabs } from '@/components/WorkTabs';

export const metadata = createPageMetadata({
  title: "Resume",
  description: "Sagar Sarkale’s resume: engineering experience, projects, and work history.",
  path: "/work/resume",
});

// Source of truth lives on R2; it is fetched once at build time and embedded.
const RESUME_URL = 'https://pub-9f767bb50303496e94b0f84838fbefc0.r2.dev/resume/sagar-sarkale-resume.html';
// Unique per build so a stale local fetch cache never serves an old copy.
const BUILD_STAMP = Date.now();

export default async function ResumePage() {
  // Dev re-fetches every request so a new upload shows immediately; the static build fetches once.
  const html = await fetch(`${RESUME_URL}?build=${BUILD_STAMP}`, { cache: process.env.NODE_ENV === 'development' ? 'no-store' : 'force-cache' }).then((r) => {
    if (!r.ok) throw new Error(`resume fetch failed: ${r.status}`);
    return r.text();
  });

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <h1 className="text-2xl font-semibold leading-snug">work</h1>
        <Breadcrumbs />
      </div>
      <p className="text-[var(--fg-secondary)] text-sm mb-6">
        what i&apos;ve built, where, and why.
      </p>
      <WorkTabs active="resume" action={<DownloadResumeButton />} />
      {/* The résumé is laid out for A4 width (~800px); let it break out of the 3xl column on desktop. */}
      <div className="relative left-1/2 w-[min(860px,calc(100vw-2.5rem))] -translate-x-1/2">
        <ResumeFrame html={html} />
      </div>
    </div>
  );
}
