/**
 * Visuals for the /portfolio case studies. Tailwind only; the reframe crop's
 * keyframes live in portfolio.css.
 */
import { ProjectVisual } from '@/components/ProjectVisual';

const frame = 'overflow-hidden rounded-[14px] bg-[#0a1424] font-mono text-[#c8d3e2] shadow-[0_40px_80px_-30px_#000a,0_0_0_1px_#ffffff14]';
const chip = 'rounded-lg bg-[#8fb8f012] shadow-[inset_0_0_0_1px_#8fb8f030]';
const caption = 'border-t border-white/10 px-5 py-4 text-left text-[0.8rem] leading-relaxed text-[#c9d6e6]';

function Bar({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
      <span className="size-2.5 rounded-full bg-white/15" />
      <span className="size-2.5 rounded-full bg-white/15" />
      <span className="size-2.5 rounded-full bg-white/15" />
      <em className="ml-2 text-xs not-italic text-[#7f8ea3]">{label}</em>
    </div>
  );
}

/* ---------- Harness graph: fan-outs, fan-ins and loops, drawn as one SVG ---------- */

type Kind = 'agent' | 'machine' | 'drop';
const KIND: Record<Kind, { fill: string; stroke: string; text: string }> = {
  agent: { fill: '#8fb8f01a', stroke: '#8fb8f066', text: '#dce7f5' },
  machine: { fill: '#7ee0a81a', stroke: '#7ee0a880', text: '#c9f2da' },
  drop: { fill: '#e0707018', stroke: '#f0a8a870', text: '#f0a8a8' },
};
const NH = 30; // node height

function GNode({ x, y, w, label, kind = 'agent' }: { x: number; y: number; w: number; label: string; kind?: Kind }) {
  const k = KIND[kind];
  return (
    <g>
      <rect x={x - w / 2} y={y - NH / 2} width={w} height={NH} rx={8} fill={k.fill} stroke={k.stroke} />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} fill={k.text}>{label}</text>
    </g>
  );
}

/** Downward curve from the bottom of one node to the top of another. */
const down = (x1: number, y1: number, x2: number, y2: number) => {
  const a = y1 + NH / 2, b = y2 - NH / 2 - 3, m = (a + b) / 2;
  return `M${x1} ${a} C${x1} ${m} ${x2} ${m} ${x2} ${b}`;
};

function EnterpriseAgents() {
  const explorers = [['structure', 56], ['master', 158], ['commercial', 260], ['statistical', 362], ['adversarial', 464]] as const;
  const refuters = [130, 260, 390];
  const findings = [['structural', 130], ['referential', 260], ['commercial', 390]] as const;
  const flow = 'pf-flow fill-none stroke-[#5d7aa6]';
  const loop = 'pf-loop fill-none stroke-[#e8b86c]';
  return (
    <figure className={frame} aria-label="The harness as a graph: a sealed start, orientation, five explorers fanning out and back into a hypothesis registry, three refuters fanning out and back into verdicts, a second-round gap hunt that loops back, findings fanning into a deterministic verifier, and a re-check loop before verified findings.">
      <Bar label="harness · answers hidden" />
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-4 text-[0.7rem] text-[#9aa8bb]">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#8fb8f0]" />agents decide</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#7ee0a8]" />machines verify</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-[#e8b86c]" />loops back</span>
      </div>
      <svg viewBox="0 0 520 770" className="block w-full px-2 pb-2 pt-1 font-mono" role="img" aria-hidden="true">
        <defs>
          <marker id="pf-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 8 4 0 8z" fill="#5d7aa6" />
          </marker>
          <marker id="pf-arrow-loop" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 8 4 0 8z" fill="#e8b86c" />
          </marker>
        </defs>

        {/* stage labels */}
        {[['seal', 30], ['orient', 95], ['hunt', 175], ['argue', 335], ['find', 495], ['prove', 615]].map(([t, y]) => (
          <text key={t} x={2} y={Number(y) - 22} fontSize={10.5} letterSpacing="0.08em" fill="#5d6f8a">{String(t).toUpperCase()}</text>
        ))}

        {/* edges: sequence */}
        <g strokeWidth={1.4} markerEnd="url(#pf-arrow)">
          <path className={flow} d={down(260, 30, 75, 95)} />
          {[[120, 150], [220, 250], [350, 382]].map(([x1, x2]) => (
            <path key={x1} className={flow} d={`M${x1} 95 L${x2 - 3} 95`} />
          ))}
          {/* fan-out: ontology -> explorers */}
          {explorers.map(([, x]) => <path key={x} className={flow} d={down(430, 95, x, 175)} />)}
          {/* fan-in: explorers -> registry */}
          {explorers.map(([, x]) => <path key={x} className={flow} d={down(x, 175, 260, 255)} />)}
          {/* fan-out: registry -> refuters, fan-in: refuters -> verdicts */}
          {refuters.map((x) => <path key={`o${x}`} className={flow} d={down(260, 255, x, 335)} />)}
          {refuters.map((x) => <path key={`i${x}`} className={flow} d={down(x, 335, 260, 415)} />)}
          {/* fan-out: verdicts -> findings, fan-in: findings -> verifier */}
          {findings.map(([, x]) => <path key={`o${x}`} className={flow} d={down(260, 415, x, 495)} />)}
          {findings.map(([, x]) => <path key={`i${x}`} className={flow} d={down(x, 495, 260, 575)} />)}
          <path className={flow} d={down(260, 575, 260, 655)} />
          <path className={flow} d={down(260, 655, 260, 735)} />
          {/* verifier -> dropped */}
          <path className="pf-flow fill-none stroke-[#f0a8a8]" strokeDasharray="3 4" d="M340 575 L392 575" markerEnd="url(#pf-arrow)" />
        </g>

        {/* loops */}
        <g strokeWidth={1.6} markerEnd="url(#pf-arrow-loop)">
          {/* round 2: verdicts -> gap hunt -> back into the registry */}
          <path className={loop} d="M320 415 L398 415" />
          <path className={loop} d="M500 400 C518 340 518 290 470 262 L333 257" />
          {/* re-check: report sends findings back through the verifier */}
          <path className={loop} d="M200 660 C120 660 120 580 177 577" />
        </g>
        <text x={512} y={330} fontSize={11} fill="#e8b86c" textAnchor="end" transform="rotate(-90 512 330)">round 2</text>
        <text x={110} y={622} fontSize={11} fill="#e8b86c" textAnchor="middle">re-check</text>
        <text x={366} y={566} fontSize={10.5} fill="#f0a8a8" textAnchor="middle">mismatch</text>

        {/* nodes */}
        <GNode x={260} y={30} w={170} label="sealed workspace" kind="machine" />
        <GNode x={75} y={95} w={90} label="explore" />
        <GNode x={185} y={95} w={70} label="load" />
        <GNode x={300} y={95} w={100} label="dictionary" />
        <GNode x={430} y={95} w={96} label="ontology" />
        {explorers.map(([t, x]) => <GNode key={t} x={x} y={175} w={96} label={t} />)}
        <GNode x={260} y={255} w={150} label="hypotheses" />
        {refuters.map((x) => <GNode key={x} x={x} y={335} w={100} label="refuter" />)}
        <GNode x={260} y={415} w={120} label="verdicts" kind="machine" />
        <GNode x={450} y={415} w={100} label="gap hunt" />
        {findings.map(([t, x]) => <GNode key={t} x={x} y={495} w={104} label={t} />)}
        <GNode x={260} y={575} w={160} label="verifier" kind="machine" />
        <GNode x={440} y={575} w={92} label="dropped" kind="drop" />
        <GNode x={260} y={655} w={120} label="report" />
        <GNode x={260} y={735} w={170} label="verified findings" kind="machine" />
      </svg>
      <figcaption className={caption}>Five explorers fan out and fold back into one registry. Refuters attack every hypothesis; a second round hunts the gaps and loops back. Only what a machine can re-prove reaches the client.</figcaption>
    </figure>
  );
}

function HarnessForensics() {
  return (
    <figure className={frame} aria-label="One paragraph changed while model, tool and task stayed fixed; decision error fell by about 60 percent">
      <div className="flex flex-wrap gap-2 px-5 pt-5">
        {['model', 'tool', 'task'].map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs shadow-[inset_0_0_0_1px_#ffffff26]">
            <svg width="11" height="12" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="1" y="5" width="9" height="6" rx="1" /><path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" /></svg>
            {k} fixed
          </span>
        ))}
      </div>
      <div className="mx-5 mt-4 rounded-[10px] bg-[#0d1b30] p-4 text-[0.82rem] leading-normal shadow-[inset_0_0_0_1px_#ffffff14]">
        <span className="mb-3 block text-xs text-[#7f8ea3]">system prompt · policy paragraph</span>
        <p className="rounded-md bg-[#e0707022] px-2.5 py-2 text-[#f0a8a8] line-through decoration-[#f0a8a880]">− the paragraph that suppressed deeper reasoning</p>
        <p className="mt-1.5 rounded-md bg-[#7ee0a81f] px-2.5 py-2 text-[#a9ecc5]">+ one rewritten paragraph</p>
      </div>
      <div className="grid gap-3 p-5 text-xs text-[#9aa8bb]">
        <div className="grid grid-cols-[3.5rem_1fr_4rem] items-center gap-3">
          <span>before</span>
          <i className="pf-dots block h-3.5 w-full rounded-[3px] text-[#e8b86c]" />
          <span />
        </div>
        <div className="grid grid-cols-[3.5rem_1fr_4rem] items-center gap-3">
          <span>after</span>
          <i className="pf-dots block h-3.5 w-[40%] rounded-[3px] text-[#7ee0a8]" />
          <b className="whitespace-nowrap font-serif text-2xl font-normal tracking-tight text-[#7ee0a8]">−60%</b>
        </div>
      </div>
      <figcaption className={caption}>Decision error, normalized to the original prompt. Roughly 60% lower.</figcaption>
    </figure>
  );
}

/** One broadcast frame, drawn in % so the same scene renders in the wide shot and inside the phone. */
function MatchScene() {
  return (
    <>
      <span className="absolute inset-0 bg-[linear-gradient(to_bottom,#1a2f4f_0%,#13243c_38%,#1d3a2a_38%,#244a33_100%)]" />
      <span className="pf-dots absolute inset-x-0 top-[8%] h-[26%] text-[#8fb8f0] opacity-40" />
      <span className="absolute left-[8%] top-[4%] h-[3%] w-[84%] rounded-full bg-[#f4efe3] opacity-20 blur-[2px]" />
      <span className="absolute bottom-[14%] left-[24%] h-[30%] w-[52%] rounded-[2px] bg-[#c9b48a] opacity-30 [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]" />
      <span className="absolute bottom-[42%] left-[47%] h-[9%] w-[1.2%] bg-[#f4efe3] opacity-60" />
      <span className="absolute bottom-[20%] left-[72%] aspect-[1/2.2] w-[5.5%] rounded-[40%_40%_10%_10%] bg-[#8fb8f0] opacity-70" />
      <span className="pf-subject absolute bottom-[20%] left-[30%] aspect-[1/2.2] w-[7%] rounded-[40%_40%_10%_10%] bg-[#e8b86c] shadow-[0_0_18px_#e8b86c66]" />
      <span className="pf-ball absolute bottom-[36%] left-[66%] size-[1.6%] rounded-full bg-white" />
    </>
  );
}

function Reframe() {
  return (
    <figure className={frame} aria-label="The same match shown as a 16:9 broadcast frame and as a 9:16 phone frame that follows the player">
      {/* Phone width / wide width = (9/16) / (16/9) = 0.316, so both frames share one height. */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.316fr)] items-end gap-3 px-5 pt-5 sm:gap-4">
        <div>
          <span className="mb-2 block text-xs text-[#9aa8bb]">16:9 broadcast</span>
          <div className="relative aspect-video overflow-hidden rounded-lg">
            <MatchScene />
            <span className="pf-crop absolute inset-y-0 left-[22%] z-10 aspect-[9/16] rounded border-2 border-[#f4efe3] shadow-[0_0_0_999px_#0a1424a6]" />
          </div>
        </div>
        <div>
          <span className="mb-2 block whitespace-nowrap text-xs text-[#e8b86c]">9:16<span className="hidden sm:inline"> reauthored</span></span>
          <div className="relative aspect-[9/16] overflow-hidden rounded-[10px] ring-2 ring-[#f4efe3]">
            <div className="pf-pan absolute inset-y-0 left-0 aspect-video">
              <MatchScene />
            </div>
            <span className="absolute left-1/2 top-1 h-1 w-1/3 -translate-x-1/2 rounded-full bg-[#0a1424]" />
          </div>
        </div>
      </div>
      <ol className="grid grid-cols-2 gap-1.5 px-5 pt-5 sm:grid-cols-4">
        {['shots & scenes', 'who matters', 'framing plan', 'story across cuts'].map((s, i) => (
          <li key={s} className={`${chip} flex items-center gap-2 px-2.5 py-2 text-xs leading-snug text-[#f4efe3]`}>
            <span className="shrink-0 text-[#8fb8f0]">0{i + 1}</span>{s}
          </li>
        ))}
      </ol>
      <p className="px-5 pb-4 pt-3 text-xs text-[#e8b86c]">cricket · boxing · tennis · television · film</p>
      <figcaption className={caption}>The agents read every cut like a director: who matters, where the story moves, how to frame it for a phone. ~100 hours across multiple shows, plus micro-dramas stitched from archives.</figcaption>
    </figure>
  );
}

function Worlds() {
  const stages = [
    { k: 'Video interview', v: 'how they communicate' },
    { k: 'Code sandbox', v: 'real codebase, ambiguous brief' },
    { k: 'Synthetic org', v: 'personas to question' },
    { k: 'Feedback loop', v: 'respond and improve' },
  ];
  const traits = ['communication', 'problem framing', 'judgment', 'curiosity', 'data awareness', 'execution', 'working with agents'];
  return (
    <figure className={frame} aria-label="FDE World: four stages a candidate moves through, and the qualities each makes observable">
      <ol className="grid gap-2 p-5">
        {stages.map((s, i) => (
          <li key={s.k} className={`${chip} grid grid-cols-[2rem_1fr] gap-x-2 px-3 py-2.5`}>
            <span className="row-span-2 pt-0.5 text-xs text-[#8fb8f0]">0{i + 1}</span>
            <b className="text-[0.86rem] font-medium text-[#f4efe3]">{s.k}</b>
            <span className="text-xs text-[#9aa8bb]">{s.v}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-1.5 px-5 pb-5">
        {traits.map((t) => <span key={t} className="rounded-full bg-[#e8b86c1f] px-2.5 py-1 text-xs text-[#f1cf96]">{t}</span>)}
      </div>
      <figcaption className={caption}>What interviews miss becomes observable.</figcaption>
    </figure>
  );
}

export type PortfolioVisualKind = 'agents' | 'harness' | 'quickcall' | 'misal' | 'reframe' | 'worlds';

export function PortfolioVisual({ kind }: { kind: PortfolioVisualKind }) {
  switch (kind) {
    case 'agents': return <EnterpriseAgents />;
    case 'harness': return <HarnessForensics />;
    case 'reframe': return <Reframe />;
    case 'worlds': return <Worlds />;
    default: return <ProjectVisual project={kind} />;
  }
}
