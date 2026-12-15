import Link from 'next/link';
import { createPageMetadata } from '@/lib/metadata';
import { HalftoneField } from '@/components/HalftoneField';
import { Reveal, ScrollVar } from '@/components/Motion';
import { SocialIcons } from '@/components/SocialIcons';
import { PortfolioVisual, type PortfolioVisualKind } from '@/components/PortfolioVisuals';
// Shared primitives only: .reveal, .ink, .halftone-field and ProjectVisual's .pv styles.
import '../landing.css';
import './portfolio.css';

export const metadata = createPageMetadata({
  title: 'Portfolio',
  description: 'When the playbook ends, I write the next one. Sagar Sarkale builds agent systems, harness forensics, models from scratch, and teams that deliver.',
  path: '/portfolio',
});

const CALL = 'https://calendar.app.google/ZhNwbEtAJK5CgNWy5';
const EMAIL = 'sagar@quickcall.dev';
const R2 = 'https://pub-9f767bb50303496e94b0f84838fbefc0.r2.dev/portfolio/logos';

// What a founder should take away in one glance: the thing, then why it mattered.
const proof = [
  { id: 'misal', name: 'Misal', line: 'A Marathi LLM built from the tokenizer up. It read Marathi better than GPT-3.5.' },
  { id: 'quickcall', name: 'QuickCall', line: 'Memory that carries what one coding agent learned into every session after it.' },
  { id: 'enterprise-agents', name: 'Enterprise agents', line: 'Agents dropped into unfamiliar business data that flag only real problems, with proof.' },
  { id: 'first-principles', name: '1st Principles AI', line: 'Graduates I mentored now ship AI video work shown to major US media companies.' },
];

const chapters = [
  { when: '2023', title: 'Quit to go deep', body: 'Left a full-time job to take LLMs apart, while consulting for YC-backed startups.' },
  { when: '2023–24', title: 'Misal', body: 'Built the missing stack for Marathi AI. Beat GPT-3.5 on Marathi reading comprehension.' },
  { when: '2025', title: 'QuickCall', body: 'Shared memory for coding agents, so one session’s lesson reaches the next.' },
  { when: '2026', title: 'CMUL8', body: 'Nine experiments in six months with my co-founders. The hardest stretch, and the clearest.' },
  { when: 'Next', title: 'The problem worth going all in on', body: 'Undefined, important, and owned end to end.' },
];

const principles = [
  { title: 'I notice what others have learned to tolerate', body: 'Marathi broken by English tokenizers. Context lost between agent sessions. A failure everyone blamed on the model. Each started as an irritation with no category yet.' },
  { title: 'I create clarity without waiting for it', body: 'No roadmap means unknowns become experiments: what to learn first, what to build, what evidence would change direction.' },
  { title: 'I stay through the difficult middle', body: 'The first approach is rarely the last. I keep investigating until I know why it failed, then turn that into a stronger system.' },
  { title: 'I see capability before the credential', body: 'I mentored fresh graduates often filtered out early. I did not lower the bar; I built the environment that let them clear it.' },
  { title: 'I leave more than a prototype', body: 'Contracts, evaluation methods, documentation, open artifacts. The next person should not start from the same blank page.' },
  { title: 'I hold multiple bets without losing the thread', body: 'Nine parallel experiments, each a question: product or service, continue or stop. I was in the work, not above it.' },
];

type Study = {
  id: string;
  short: string;
  visual: PortfolioVisualKind;
  where: string;
  title: string;
  kicker: string;
  gap: string;
  built: string;
  changed: string;
  playbook: string;
  /** Demos, press and sources, shown above the visual. `logo` is an R2 URL;
   *  `mono` draws a lettermark when no sharp logo exists; `video` renders a large thumbnail card. */
  links?: { kind: string; label: string; href: string; logo?: string; mono?: { text: string; bg: string }; video?: string }[];
};

const studies: Study[] = [
  {
    id: 'enterprise-agents',
    short: 'Enterprise agents',
    visual: 'agents',
    where: 'Co-founder, CMUL8',
    title: 'A harness where agents investigate, argue, and prove',
    kicker: 'Hand a fleet of agents a company’s purchasing records they have never seen. No answer key, no list of what to look for. Ask what is wrong.',
    gap: 'One agent with a big prompt guesses. Enterprise data needs more than a guess: nobody had a way to let agents explore freely and still hand a client findings they could stake a decision on.',
    built: 'I designed and wrote the harness end to end. Every agent starts cold in a sealed workspace and sees only what the stage before it signed off. Agents map the data, then a swarm of explorers attacks it from different angles. Their hunches become hypotheses, and a second wave of agents exists only to kill them, twice over. Survivors become findings, and every finding must carry the proof that reproduces it. A deterministic verifier re-runs that proof and throws out anything that does not match exactly.',
    changed: 'With the answers hidden, it caught nearly every real problem without flagging a single clean record. Every flag a client sees has been re-proven by a machine, not merely asserted by a model, and the whole chain from first hunch to verified row can be traced.',
    playbook: 'Let agents discover. Make other agents argue. Let only machines sign off.',
  },
  {
    id: 'harness-forensics',
    short: 'Harness forensics',
    visual: 'harness',
    where: 'CMUL8 research',
    title: 'Finding the real reason an agent failed',
    kicker: 'What if the model is not the reason the agent failed?',
    gap: 'Agent scores are reported under a model name, though prompts, tools, parsers and runtime shape them too. Teams see a score move without knowing why.',
    built: 'Five controlled experiments that made each agent decision auditable. The same Python-enabled setup helped one task and hurt another; a stronger model did not help, because the prompt was suppressing deeper reasoning. I changed one paragraph and held everything else fixed.',
    changed: 'Decision error fell by roughly 60%, and the work left a method for separating model failures from harness failures.',
    playbook: 'Audit the whole model–harness system, trace outcomes to mechanisms, and test the cause with a controlled intervention.',
    links: [
      { kind: 'Research', label: 'The Blame Game: Model vs. Harness', href: 'https://www.cmul8.com/research/the-blame-game/', logo: `${R2}/cmul8.png` },
      { kind: 'Research · AAMAS 2027 submission', label: 'How agents game reputation in marketplaces', href: 'https://www.cmul8.com/research/how-ai-agents-cheat-to-win-more-work/', logo: `${R2}/cmul8.png` },
    ],
  },
  {
    id: 'quickcall',
    short: 'QuickCall',
    visual: 'quickcall',
    where: 'Founder',
    title: 'QuickCall: memory for engineering teams and their agents',
    kicker: 'Coding agents are brilliant in one session and start from zero in the next.',
    gap: 'Decisions, production fixes and team conventions disappear into chat histories nobody reuses.',
    built: 'I founded QuickCall and built the first version end to end: one memory layer across Claude Code, Cursor, Codex and Gemini CLI that captures work without a reporting ritual and turns practice into context.',
    changed: 'More than 100,000 agent sessions and 1.3 billion tokens of engineering conversation turned into reusable team knowledge. Now being built as part of CMUL8.',
    playbook: 'Capture work where it happens, stay independent of any one agent, and keep decisions, not transcripts.',
    links: [{ kind: 'Video', label: 'QuickCall product walkthrough', href: 'https://www.youtube.com/watch?v=hA69dhuqZRM', video: 'hA69dhuqZRM', logo: `${R2}/youtube.png` }],
  },
  {
    id: 'misal',
    short: 'Misal',
    visual: 'misal',
    where: 'Founder, smallstep.ai',
    title: 'Misal: the missing stack for Marathi AI',
    kicker: 'Marathi was not missing a model. It was missing everything under one.',
    gap: 'No efficient tokenizer, no suitable training or instruction data, no evaluation, no proven training path.',
    built: 'A Marathi tokenizer that removed the 3–5× overhead of English-centric ones, curated data, 7B and 1B models, a 200,000-example instruction set, and evaluation across comprehension, translation and sentiment.',
    changed: 'Beat GPT-3.5 on our Marathi reading-comprehension evaluation. Models, tokenizer, configs and evaluation all open-sourced.',
    playbook: 'Fix the foundational bottleneck first, then build data, training and evaluation as one system.',
    links: [
      { kind: 'Deep dive', label: 'Making Misal', href: '/blog/genai/making-misal', logo: `${R2}/smallstep.png` },
      { kind: 'Models', label: 'Hugging Face', href: 'https://huggingface.co/smallstepai', logo: `${R2}/huggingface.png` },
      { kind: 'Press', label: 'YourStory', href: 'https://yourstory.com/2024/05/for-the-love-of-misal-smallstepai-is-building-an-llm-for-marathi', mono: { text: 'YS', bg: '#e2231a' } },
      { kind: 'Press', label: 'Moneycontrol', href: 'https://www.moneycontrol.com/news/technology/bootstrapped-ai-startup-smallstep-serves-up-misal-a-marathi-llm-12693311.html', logo: `${R2}/moneycontrol.png` },
      { kind: 'Podcast', label: 'ARB Podcast', href: 'https://www.youtube.com/watch?v=YHVFgb0RTVg', logo: `${R2}/youtube.png` },
    ],
  },
  {
    id: 'first-principles',
    short: '1st Principles AI',
    visual: 'reframe',
    where: 'AI Engineering Advisor, 1st Principles AI',
    title: 'Turning overlooked talent into an AI delivery team',
    kicker: 'Promising graduates, ambitious media problems, no method for consistent delivery.',
    gap: 'The challenge was technical and human: build the production method while helping a young team grow into it.',
    built: 'I brought QuickCall’s practices in: shared context, reusable agent workflows, explicit review loops. Together we built a pipeline that reads shots, finds who matters, plans framing and follows the story to reauthor 16:9 footage for 9:16, plus a layer that stitches archives into micro-drama episodes.',
    changed: 'Roughly 100 hours converted across multiple shows, delivered through Amagi and now shown to some of the largest media companies in the US, by people who began outside the usual talent pipeline.',
    playbook: 'Pair agent leverage with strong human oversight, and teach the team how to reason about the work, not just run the tools.',
    links: [
      { kind: 'Company', label: '1st Principles AI', href: 'https://1stprinciples.ai', logo: `${R2}/firstprinciples.png` },
      { kind: 'Delivered via', label: 'Amagi', href: 'https://www.amagi.com/', logo: `${R2}/amagi.png` },
    ],
  },
  {
    id: 'worlds',
    short: 'CMUL8 Worlds',
    visual: 'worlds',
    where: 'Co-founder, CMUL8',
    title: 'CMUL8 Worlds: testing how people work, not how they interview',
    kicker: 'Forward-deployed engineers do far more than write code.',
    gap: 'They question clients, navigate unfamiliar code, notice missing data and make calls inside an organization. Interviews reveal little of that.',
    built: 'FDE World, a simulated client engagement: a video interview, a sandbox with a real codebase and an ambiguous brief, and an organization of synthetic personas to question. Signal World asks people to test a model on incomplete data and explain the decision.',
    changed: 'Communication, framing, judgment and working with agents become observable. Candidates practice real work; teams get richer evidence.',
    playbook: 'Recreate the ambiguity, people, code and feedback of the job, and watch the decisions, not just the answer.',
    links: [{ kind: 'Live', label: 'Explore CMUL8 Worlds', href: 'https://www.cmul8.com/simulacra/', logo: `${R2}/cmul8.png` }],
  },
];

const pattern = [
  { company: 'Yral', metric: '+26%', impact: 'Content-moderation performance, then the GPU deployment and recommendation infrastructure to run it.' },
  { company: 'People+AI', metric: '22', impact: 'Indian languages across 15+ audited benchmarks, shaping a standard evaluation framework and a 10-trillion-token roadmap.' },
  { company: 'Medpiper', metric: '10×', impact: 'Medical-document processing from ten minutes to one, by building digitization and auto-annotation around the model.' },
  { company: 'Pratilipi', metric: '2×', impact: 'Follow-on reads from recommendation systems, with author follows up 20%.' },
];

const seeking = ['agent platforms', 'model & harness infrastructure', 'AI-native developer systems', 'enterprise reasoning', 'high-stakes workflows'];

type Token = string | { em: string };
const lead: Token[] = ['When', 'the', 'GPT', 'wave', 'hit,', 'I', 'quit', 'my', 'job.', 'I', 'wanted', 'to', 'understand', 'these', 'systems', { em: 'inside out,' }, 'not', 'just', 'use', 'them.'];

/* Shared class strings. */
const edge = 'px-5 sm:px-10 lg:px-16 xl:px-[max(4rem,calc((100%-74rem)/2))]';
const label = 'font-mono text-xs uppercase tracking-[0.09em]';
const h2 = 'font-serif text-[clamp(2.25rem,4.6vw,4.4rem)] font-normal leading-[1.08] tracking-[-0.05em] text-balance';
const ctaLight = '[--fg:#0f2b55] hover:[--accent:#0f2b55] group inline-flex items-center gap-2 rounded-full bg-[#f6e7c6] py-3 pl-6 pr-5 font-semibold text-[#0f2b55] no-underline transition hover:bg-white active:scale-[0.97]';

const Arrow = () => (
  <svg className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M4 14 14 4M6 4h8v8" />
  </svg>
);

function ExtLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return href.startsWith('/')
    ? <Link href={href} className={className}>{children}</Link>
    : <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
}

type StudyLink = NonNullable<Study['links']>[number];

function LinkMark({ l }: { l: StudyLink }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-white shadow-sm">
      {l.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export; tiny local logo
        <img src={l.logo} alt="" width={44} height={44} loading="lazy" className="size-full object-contain p-1.5" />
      ) : l.mono ? (
        <span className="grid size-full place-items-center text-sm font-black tracking-tight text-white" style={{ background: l.mono.bg }}>{l.mono.text}</span>
      ) : null}
    </span>
  );
}

function StudyLinks({ links }: { links: StudyLink[] }) {
  return (
    <Reveal as="ul" className="grid gap-2.5 sm:grid-cols-2">
      {links.map((l) => (
        <li key={l.href} className={l.video || links.length === 1 ? 'sm:col-span-2' : ''}>
          <ExtLink
            href={l.href}
            className="group block h-full overflow-hidden rounded-xl bg-white/5 ring-1 ring-inset ring-white/15 transition hover:bg-white/10 hover:ring-white/40"
          >
            {l.video && (
              <span className="relative block aspect-video overflow-hidden bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, YouTube thumbnail */}
                <img src={`https://img.youtube.com/vi/${l.video}/maxresdefault.jpg`} alt="" loading="lazy" className="size-full object-cover opacity-90 transition duration-500 group-hover:scale-[1.02] group-hover:opacity-100" />
                <span className="absolute inset-0 grid place-items-center bg-gradient-to-t from-[#0a1424cc] via-transparent to-transparent">
                  <span className="grid size-16 place-items-center rounded-full bg-[#f6e7c6] text-[#0f2b55] shadow-[0_10px_40px_#000a] transition group-hover:scale-110">
                    <svg width="20" height="22" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M1.5 1.5v11l10-5.5z" /></svg>
                  </span>
                </span>
              </span>
            )}
            <span className="flex items-center gap-3 p-2.5 pr-4">
              <LinkMark l={l} />
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[0.7rem] uppercase tracking-[0.08em] text-[#9fb6d3]">{l.kind}</span>
                <span className="mt-0.5 block text-[0.92rem] font-semibold leading-snug text-[#f7f3e7]">{l.label}</span>
              </span>
              <span className="text-[#f7f3e7] opacity-60 transition group-hover:opacity-100"><Arrow /></span>
            </span>
          </ExtLink>
        </li>
      ))}
    </Reveal>
  );
}

export default function Portfolio() {
  return (
    <div className="pf [&_a]:no-underline">
      {/* Hero */}
      <section className={`[--fg:#f6e7c6] [--accent:#ffffff] relative isolate grid min-h-[calc(100svh-3.5rem)] content-end gap-14 overflow-hidden bg-[#0d2341] pb-12 pt-24 text-[#f6e7c6] sm:gap-20 sm:pb-16 ${edge}`}>
        <HalftoneField variant="tide" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,#0b1e38f5_10%,#0b1e38b0_50%,#0b1e3840_85%),linear-gradient(to_top,#0b1e38f0,transparent_55%)]" />
        <div className="relative">
          <p className={`${label} mb-5 text-[#9fb6d3]`}>Sagar Sarkale · Portfolio</p>
          <h1 className="max-w-[17ch] font-serif text-[clamp(2.8rem,6.6vw,6.8rem)] font-normal leading-[1.02] tracking-[-0.058em] text-balance text-[#f6e7c6]">
            When the playbook ends, I&nbsp;<em className="italic">write</em> the next one.
          </h1>
          <p className="mt-6 max-w-[48ch] text-[clamp(1.02rem,1.35vw,1.25rem)] leading-relaxed text-pretty text-[#d5dfec]">
            Three years building what did not exist yet: a language model from scratch, agents that argue
            until only the proven survives, and an overlooked team now shipping for global media.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <a className={ctaLight} href={CALL} target="_blank" rel="noopener noreferrer">book a 30-minute call <Arrow /></a>
            <a className="border-b border-[#f6e7c680] pb-1 font-mono text-sm text-[#f6e7c6] hover:border-[#f6e7c6]" href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>
        </div>
        <ul className="relative grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-10">
          {proof.map((p, i) => (
            <Reveal as="li" key={p.id} delay={i * 90}>
              <a href={`#${p.id}`} className="group block border-t border-[#f6e7c666] pt-4 transition-colors hover:border-[#f6e7c6]">
                <span className="flex items-center justify-between font-serif text-[clamp(1.4rem,2vw,1.9rem)] leading-tight tracking-[-0.04em] text-[#f6e7c6]">
                  {p.name}
                  <svg className="opacity-50 transition group-hover:translate-y-0.5 group-hover:opacity-100" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M8 2v11m-5-5 5 5 5-5" /></svg>
                </span>
                <span className="mt-2 block max-w-[34ch] text-[0.94rem] leading-relaxed text-pretty text-[#c9d6e6]">{p.line}</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Story */}
      <ScrollVar className={`bg-[var(--bg)] py-20 sm:py-32 ${edge}`} start={0.9} end={0.55}>
        <p className={`${label} mb-5 text-[var(--fg-muted)]`}>(01) The story so far</p>
        <p className="max-w-[22ch] font-serif text-[clamp(2.1rem,4.7vw,4.6rem)] leading-[1.1] tracking-[-0.05em] text-balance text-[var(--fg)]">
          {lead.map((t, i) => (
            <span key={i} className="ink" style={{ '--i': i / lead.length } as React.CSSProperties}>
              {typeof t === 'string' ? t : <em className="italic">{t.em}</em>}{i < lead.length - 1 ? ' ' : ''}
            </span>
          ))}
        </p>
        <ol className="relative mt-16 grid gap-10 sm:grid-cols-2 sm:gap-x-8 lg:mt-24 lg:grid-cols-5 lg:gap-x-6">
          <span aria-hidden="true" className="pf-dots absolute inset-x-0 top-1.5 hidden h-2.5 text-[var(--accent)] opacity-50 [mask-image:linear-gradient(to_right,#000_70%,transparent)] lg:block" />
          {chapters.map((c, i) => {
            const next = i === chapters.length - 1;
            return (
              <Reveal as="li" key={c.title} delay={i * 80} className={`relative pl-8 lg:pl-0 lg:pt-9 ${next ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-0.5 size-4 rounded-full ring-[5px] ring-[var(--bg)] ${next ? 'border-[1.5px] border-[var(--fg)] bg-[var(--bg)]' : 'bg-[var(--fg)]'}`}
                />
                <span className="font-mono text-xs tracking-wide text-[var(--fg-muted)]">{c.when}</span>
                <h3 className={`mb-2 mt-2.5 font-serif text-[clamp(1.35rem,1.8vw,1.75rem)] font-normal leading-tight tracking-[-0.04em] text-[var(--fg)] ${next ? 'italic' : ''}`}>{c.title}</h3>
                <p className="text-[0.94rem] leading-relaxed text-pretty text-[var(--fg-secondary)]">{c.body}</p>
              </Reveal>
            );
          })}
        </ol>
      </ScrollVar>

      {/* How I operate */}
      <section className={`border-t border-[var(--border)] bg-[var(--surface)] py-20 sm:py-32 ${edge}`}>
        <Reveal>
          <p className={`${label} mb-5 text-[var(--fg-muted)]`}>(02) How I operate</p>
          <h2 className={`${h2} max-w-[20ch] text-[var(--fg)]`}>Zero to one has been home for three years. I build so it does not stay at one.</h2>
        </Reveal>
        <ol className="mt-12 grid gap-x-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
          {principles.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 3) * 90} className="border-t border-[var(--fg)] pb-10 pt-6">
              <span className="font-mono text-xs text-[var(--accent)]">0{i + 1}</span>
              <h3 className="mb-3 mt-3 font-serif text-[clamp(1.4rem,2vw,1.9rem)] font-normal leading-tight tracking-[-0.045em] text-balance text-[var(--fg)]">{p.title}</h3>
              <p className="max-w-[38ch] leading-relaxed text-pretty text-[var(--fg-secondary)]">{p.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Selected work */}
      <section id="work" className={`[--fg:#f7f3e7] [--accent:#ffffff] scroll-mt-14 bg-[#102c50] py-20 text-[#f7f3e7] sm:py-32 ${edge}`}>
        <Reveal>
          <p className={`${label} mb-5 text-[#9fb6d3]`}>(03) Selected work</p>
          <h2 className={`${h2} text-[clamp(2.8rem,5.6vw,5.6rem)] text-[#f7f3e7]`}>Six problems, before they had names.</h2>
          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Case studies">
            {studies.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} className="hover:[--accent:#102c50] inline-flex gap-2 rounded-full border border-white/20 px-3.5 py-2 font-mono text-xs text-[#d5dfec] transition hover:border-[#f7f3e7] hover:bg-[#f7f3e7] hover:text-[#102c50]">
                <span className="text-[#9fb6d3]">0{i + 1}</span>{s.short}
              </a>
            ))}
          </nav>
        </Reveal>

        <div className="mt-16 grid gap-24 sm:mt-24 lg:gap-36">
          {studies.map((s, i) => {
            const flip = i % 2 === 1;
            return (
              <article key={s.id} id={s.id} className="grid scroll-mt-20 items-start gap-10 lg:grid-cols-2 lg:gap-16">
                <div className={flip ? 'lg:order-2' : ''}>
                  <Reveal>
                    <span className="font-mono text-xs tracking-wide text-[#9fb6d3]">0{i + 1} · {s.where}</span>
                    <h3 className="mt-3 font-serif text-[clamp(2rem,3vw,3.1rem)] font-normal leading-[1.08] tracking-[-0.05em] text-balance text-[#f7f3e7]">{s.title}</h3>
                    <p className="mt-4 font-serif text-[clamp(1.1rem,1.4vw,1.3rem)] italic leading-snug text-pretty text-[#e3e9f1]">{s.kicker}</p>
                  </Reveal>
                  <Reveal as="dl" className="mt-8 grid gap-5" delay={120}>
                    {([['The gap', s.gap], ['What I built', s.built], ['What changed', s.changed]] as const).map(([k, v]) => {
                      const key = k === 'What changed';
                      return (
                        <div key={k} className="border-t border-white/15 pt-4">
                          <dt className={`${label} ${key ? 'text-[#e8b86c]' : 'text-[#9fb6d3]'}`}>{k}</dt>
                          <dd className={`mt-2 max-w-[52ch] leading-relaxed text-pretty ${key ? 'text-[1.06rem] text-[#f7f3e7]' : 'text-[#d5dfec]'}`}>{v}</dd>
                        </div>
                      );
                    })}
                  </Reveal>
                  <Reveal className="mt-7 rounded-xl bg-white/5 px-5 py-5 ring-1 ring-inset ring-white/10" delay={160}>
                    <span className={`${label} text-[#e8b86c]`}>Playbook</span>
                    <p className="mt-2 font-serif text-[clamp(1.05rem,1.3vw,1.2rem)] leading-snug text-pretty text-[#f7f3e7]">{s.playbook}</p>
                  </Reveal>
                </div>
                {/* The visual rides alongside while the story is read, unless it is taller than the screen (the harness graph). */}
                <div className={`flex flex-col gap-4 ${s.visual === 'agents' ? '' : 'lg:sticky lg:top-24'} ${flip ? 'lg:order-1' : ''}`}>
                  {s.links && <StudyLinks links={s.links} />}
                  <Reveal className="project-visual">
                    <PortfolioVisual kind={s.visual} />
                  </Reveal>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Pattern */}
      <section className={`grid gap-8 bg-[var(--bg)] py-20 sm:py-32 lg:grid-cols-[1fr_2.1fr] lg:gap-16 ${edge}`}>
        <Reveal>
          <p className={`${label} mb-5 text-[var(--fg-muted)]`}>(04) Before CMUL8</p>
          <h2 className={`${h2} text-[var(--fg)]`}>The pattern holds across domains.</h2>
          <p className="mt-4 max-w-[30ch] leading-relaxed text-[var(--fg-secondary)]">Learn quickly, find the hidden constraint, build the missing system, stay until the outcome is real.</p>
        </Reveal>
        <div className="border-t border-[var(--border)]">
          {pattern.map((c, i) => (
            <Reveal key={c.company} delay={i * 80} className="grid grid-cols-[1fr_auto] items-baseline gap-x-5 gap-y-2 border-b border-[var(--border)] py-6 sm:grid-cols-[10rem_1fr_auto]">
              <strong className="font-serif text-2xl font-normal tracking-[-0.04em] text-[var(--fg)]">{c.company}</strong>
              <p className="col-span-2 row-start-2 leading-relaxed text-[var(--fg-secondary)] sm:col-span-1 sm:row-start-auto">{c.impact}</p>
              <span className="font-serif text-[clamp(1.8rem,3vw,2.6rem)] leading-none tracking-[-0.05em] tabular-nums text-[var(--accent)]">{c.metric}</span>
            </Reveal>
          ))}
          <Link href="/work" className="[--fg:var(--accent)] group mt-7 inline-flex items-center gap-1.5 font-semibold">full history <Arrow /></Link>
        </div>
      </section>

      {/* Close */}
      <section id="contact" className={`[--fg:#f6e7c6] [--accent:#ffffff] relative isolate grid min-h-[calc(100svh-3.5rem)] items-center overflow-hidden bg-[#0d2341] py-24 text-[#f6e7c6] sm:items-end ${edge}`}>
        <HalftoneField variant="tide" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,#0b1e38f2_8%,#0b1e38a0_45%,transparent_75%),linear-gradient(to_top,#0b1e38d0,transparent_45%)] max-sm:bg-[linear-gradient(to_top,#0b1e38f7_35%,#0b1e3899_70%,#0b1e3833)]" />
        <div className="relative">
          <p className={`${label} mb-5 text-[#9fb6d3]`}>(05) What I am looking for</p>
          <h2 className="max-w-[15ch] font-serif text-[clamp(2.8rem,6.6vw,6.8rem)] font-normal leading-[1.04] tracking-[-0.055em] text-balance text-[#f6e7c6]">
            Important AI problems that are still <em className="italic">undefined</em>.
          </h2>
          <ul className="mt-7 flex flex-wrap gap-2">
            {seeking.map((s) => <li key={s} className="rounded-full border border-[#f6e7c666] px-3.5 py-2 font-mono text-xs text-[#f6e7c6]">{s}</li>)}
          </ul>
          <p className="mt-7 max-w-[46ch] text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed text-pretty text-[#d5dfec]">
            I am most useful when ownership is real, ambiguity is high, and the team needs someone who can see past the
            current roadmap, then do the work to make it real. If that is what you are building around, let’s talk.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <a className={ctaLight} href={CALL} target="_blank" rel="noopener noreferrer">book a call <Arrow /></a>
            <a className="border-b border-[#f6e7c680] pb-1 font-mono text-sm text-[#f6e7c6] hover:border-[#f6e7c6]" href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <div className="flex items-center gap-1 text-[#f6e7c6] [&_a]:p-2 [&_a]:text-[#f6e7c6] [&_svg]:size-[17px]"><SocialIcons /></div>
          </div>
        </div>
      </section>
    </div>
  );
}
