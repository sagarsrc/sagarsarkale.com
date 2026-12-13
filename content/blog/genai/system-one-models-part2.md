---
title: "Confidence isn't accuracy"
date: "2026-12-13"
summary: "System One models, Part 2: training, calibration, evaluation, and cost."
description: "How to train and evaluate System One decision models, why confidence is not accuracy, and where their cost and limitations show up."
toc: true
readTime: true
autonumber: true
math: false
tags: ["DeepDive", "LLM", "GenAI"]
showTags: true
hideBackToTop: false
---

Part 1 covered the architecture and stopped at the readout. This part is about making one good: the two additions that turn a zero-shot readout into a trained decision model, the loss that decides whether you get accuracy or calibration, and what the field's public claims are worth once someone else measures them.

Four things to carry in from part 1:

- The interface is a state, typed questions, and options in; probabilities out, with no generated text.
- One request can carry several questions over the same state. The ticket used throughout carried four: a choice over 77 queues, a yes/no, an ordered score, and a box.
- The three architecture families differ in one thing: whether options can see each other before the score is computed.
- The readout is a slice of sixteen rows from the output matrix, a softmax, and a division by a temperature. The 16 is a token count, not a model limit.

If any of those four lines is unfamiliar, read [part 1: Decisions don't need essays](/blog/genai/system-one-models-part1/) first. The rest of this part assumes them.

# Two small additions to the readout

Zero-shot readout is the baseline. To improve it, the published recipe adds two things.

First, a small learned correction on top of the frozen letter rows:

```
z[j] = W0[j] · h + A[j] · std(h) + b[j]
```

`A` is a 16×d matrix, initialised to zero, and `h` is standardised with training-set statistics. Because `A` starts at zero, training begins exactly at the zero-shot readout and can only move away from it if the data says so. If your backbone applies logit soft-capping, as Gemma does, preserve that inside the head, or your probabilities will not match the model's own arithmetic.

Second, LoRA on the attention and MLP projections, rank 32, trained jointly with the head. Merge the adapter back afterwards and inference is still one readout.

Now the measurement that tells you where the capability lives:

- Head alone, frozen backbone: **78.9**, roughly the zero-shot baseline. The head adds almost nothing on its own.
- LoRA with a frozen head: **84.9**. The adaptation is doing the work.
- Same recipe from a **non-instruct** base: 64.0 zero-shot, 70.3 after training.

All three are one backbone family under one protocol, so read them as a ranking rather than as constants you can quote for your own model.

**Figure 1: where the capability lives**

```
    head only                        LoRA plus frozen head
 +------------------+              +------------------+
 | backbone  FROZEN |              | backbone + LoRA  |   <- trained
 +------------------+              +------------------+
 | head      TRAINED|              | head      FROZEN |
 +------------------+              +------------------+
        78.9                              84.9
   about equal to zero-shot        the adaptation did the work
```

*The head adds nothing on a frozen backbone. The adaptation is where the capability was.*

Two conclusions, both load-bearing. Prefer an instruction-tuned base: the base model still trained, so this is a strong preference rather than an impossibility, and the gap is large. And do not buy the expensive head.

One more result in the same direction: when five readout designs were re-implemented under one protocol, they landed within **0.7 points** of each other, and a 0.53M-parameter head matched a 27.3M-parameter joint head. The readout is close to solved. The backbone, the data, and the objective are not.

# How one actually gets trained

The best-documented recipe is public, and the interesting part is that it is boring.

**The data shape.** Training stores one row per question. The request bundles questions; the file does not. Here is one literal row, for the queue question:

```json
{
  "state": { "email": "Order #4471 was supposed to arrive Tuesday...", "attachment": "tracking.png" },
  "question": "Which intent matches this message?",
  "options": [
    { "id": "A", "description": "refund_request" },
    { "id": "B", "description": "payment_dispute" }
  ],
  "qtype": "choice",
  "label": "A",
  "target_distribution": [1.0, 0.0]
}
```

The other three questions are three more rows with the same `state` and a different `question`, `options`, and target. A soft target looks like `[0.86, 0.14]` instead of `[1.0, 0.0]`, and it comes from annotator votes or teacher probabilities. That is the point of soft targets: no single annotator is right about intent, so the target carries the disagreement rather than hiding it.

**The pool.** The reference recipe used about 418k questions: a large public decision mixture, four soft-label human-annotation datasets, and about 50k teacher-labelled synthetic business documents. Options per row are capped at 16, matching the readout.

**The run.** LoRA rank 32 on all attention and MLP projections, AdamW, learning rate around 1e-4 at 4B scale, warmup-then-decay, about 65k padded tokens per step, 400 steps. Roughly 76k questions, or 18% of the pool. Cost: **78 minutes on 4×H200 for the 31B run, about 23 minutes for the 4B run.** Five GPU-hours for a result that beat the closed reference model by 4.4 points.

That number is the reason this field moved quickly. The training run is not the barrier. The data and the evaluation are.

**The one detail people skip.** Shuffle the option order in every training example. Without it, order sensitivity is worse. With it, a 4B model still changes its answer on roughly 6% of questions when you reverse the options.

**The calibration step, and why it is plural.** Fit a temperature per question type by NLL on held-out questions, then clamp to `T ≥ 1` so the model never becomes sharper than raw. The reference serving rule stores three temperatures, one each for choice, yes/no, and score, plus an edge value for the yes/no case. That is not fussiness. Question 2 is a binary threshold decision and question 3 is an ordered distribution; one shared temperature would fit neither. The reference run needed temperatures around 6–7 on a 31B backbone, which tells you how overconfident the raw readout is. Yes, that is a large correction. No, you cannot skip it.

# The objective decides calibration

This is the part I would put in front of anyone training one of these, ahead of architecture choices.

- Cross-entropy fits labels and grows overconfident as it runs.
- A correctness-only reward **collapses** the output distribution onto the top option. Confidence stops separating right from wrong, and temperature cannot restore the ordering, because temperature only rescales, and rescaling cannot recover information the model threw away.
- A **Brier term inside the reward** keeps most of that discrimination. Same for a soft-target cross-entropy term.

So the starting point is cross-entropy plus soft targets plus a Brier term. Reward-based training is an arm to test, not a foundation to assume.

Two definitions first, because the rest of this section is unusable without them. **ECE** groups predictions by stated confidence and measures the average gap to how often they were right. **AUROC** measures whether a higher stated confidence means a higher chance of being right. A model can pass the first and fail the second.

And calibration is three problems, not one. Ticket 4471 gives one example of each:

| Problem | What it means | What fixes it |
|---|---|---|
| Level | Question 2 says 0.81. Do 81% of similar tickets really contain a refund request? | Temperature scaling |
| Discrimination | Do the 0.95 tickets get routed correctly more often than the 0.60 ones? | A proper scoring term in the objective |
| Meaning | Is that 0.81 a property of this ticket, or of the batch of similar tickets it came from? | Lineage and aggregation discipline |

**Figure 2: one calibration number, two different problems** *(schematic, not measured)*

```
A. well scaled, no ranking power   B. badly scaled, ranking works

  1.0 |        *                 1.0 |        *            
      |      /                       |      /              
  0.5 |    *                     0.5 |  *                  
      |  /                           |  /                  
  0.0 |*                         0.0 |*                    
       0.0  0.5  1.0                  0.0  0.5  1.0        
      ECE 0.02, AUROC 0.51           ECE 0.18, AUROC 0.88  
      nothing to gate on             threshold is usable   

   /  = perfect calibration        *  = this model, observed
   stars on the guide: calibrated   stars below it: overconfident
```

*Panel A has the lower calibration error and the worse ranking. Panel B is worse calibrated and still usable, because its confidence separates the cases. Schematic: the point is the contrast, not the plotted points.*

A near-chance model can show a low ECE. A well-scaled model can rank its own errors at chance. Report all three or you will publish a number that means nothing.

Meaning is the row people skip, so one sentence on it. A probability describes a population as much as an item. If the label came from one annotator, one day, one instruction, then 0.81 means "81% of items labelled this way, under that instruction". Change the instruction and the number moves without the model changing. Lineage and aggregation discipline is the boring answer: record who labelled what, under which instruction, and how the sample was drawn.

# What the research supports, in five lines

| Status | Finding |
|---|---|
| Established | Joint candidate context is load-bearing for accuracy; isolation buys invariance and costs points |
| Established | The head choice is close to noise; the backbone, data, and objective carry the result |
| Established | Instruction-tuned base is required; the head alone on a frozen backbone gains nothing |
| Established | Distillation buys latency, not reasoning: a quarter or less of the thinking gain survives |
| Missing | No published comparison of the three architecture families at equal backbone, data, and option count |

Two of those lines carry jargon. **Distillation** means training the smaller model on a larger model's decisions rather than on its reasoning, and the result says most of the gain does not transfer.

The missing row matters more than it looks. The architecture recommendation everyone is quietly following rests on the absence of that experiment, not on its result.

# What it will not do

| Expectation | Reality |
|---|---|
| "It cannot hallucinate" | It cannot break the schema. It can be wrong, and it can be confidently wrong |
| Low ECE means the confidence is useful | ECE and error ranking are different measurements. Report both |
| A score distribution is a number | You can threshold it or report its expectation, and those are different products |
| Option order is irrelevant | Published flip rates for Jev range 5.8–20% across audits; ~6% survives shuffle-trained LoRA; tree attention removes the sensitivity at about a 1.1-point accuracy cost |
| Probabilities obey probability | Complement identity `P(X) + P(¬X) = 1` is violated by 0.064 in one Jev measurement, and three single-label probabilities summed to 1.14. A uniform reference model scores 89.4 on a metamorphic coherence test, above every real model measured |
| Confidence is portable | Three serving stacks compute `confidence` with three different formulas. Recompute it from the probability map if you compare across runtimes |
| Downloadable means open source | Licences differ by size and version. One family is permissive at 31B and 4B, non-commercial at 27B and 12B. Read the weight licence, not the base licence |
| It reasons | One pass weighs declared options. It does not think. If the answer needs computation, you want a different tool |

**Figure 3: the coherence floor**

```
coherence score, 0 - 100, higher is better

uniform reference model|#######################################     | 89.4
best real model        |=====================================       | 83.9
mid real model         |===================================         | ~79
worst real model       |=========================                   | 56.5
                       +--------------------------------------------+
                        0                     50                   100
```

*A model that guesses uniformly outscores every real model on this coherence test. Read coherence results as a floor, not a score.*

That last row of the table is the honest scope of the architecture, and it is why the category keeps being oversold in both directions. A decision model is not a small reasoner. It is a fast, calibrated multiple-choice reader over options you defined, several times over, against one reading of a state.

# Where the field actually is

As of mid-December 2026, the public claim ledger for "beats Jev" contains 120 records over about 119 distinct identifiers. Six survive independent review, each on a named workload, each narrow.

**Figure 4: every claim, sorted by who measured it**

```
120 claim records over ~119 identifiers      retrieved 2026-12-13
  |
  +-- 104 in the audit spine
  |     55  vendor-reported only          (the claimant ran it)
  |     21  contradicted                  (a second board reverses it)
  |      9  mixed / task dependent
  |      8  unresolved                    (a claim exists, no measurement)
  |      6  independently supported      <== the six wins
  |      3  ties mislabelled as wins
  |      1  class-level academic result   (not a head-to-head)
  |      1  duplicate record
  |   ----  sums to 104
  |
  +--  16 added from sibling tracks
        12  vendor-reported or unresolved
         2  operator board results
         1  mixed
         1  contradicted
```

*Every claim in the public ledger, sorted by who measured it. Six survive.*

The most instructive single result is Clef, Cloudflare's open-weight decision model. It measured **94.20** against Jev's **80.00** macro-F1 on Banking77 in a third-party paired run. Macro-F1 averages per-class F1, so every intent counts equally instead of the common ones dominating: zero-shot, bare label list. Add five retrieved labelled examples to both requests and the gap narrows to **95.1 against 93.9**, about 1.1 points. The zero-shot win is real for that request shape. It is not a general capability claim, and it costs 6.2× Jev per message.

**Figure 5: the Clef gap, two request shapes**

```
BANKING77 macro-F1, paired run, same day, same items

zero-shot, bare label list
  Clef  94.20  |#########################################| 94.20
  Jev   80.00  |###################################  80.00
               gap +14.2

with five retrieved labelled examples
  Clef  95.1   |##########################################| 95.1
  Jev   93.9   |#########################################| 93.9
               gap +1.1
```

*The same two models, the same day, two request shapes. The example set moves Jev 13 points and Clef one.*

What Jev still leads on is the thing most vendors do not publish: **ranking its own errors by stated confidence**, with AUROC around 0.85–0.86 against 0.56–0.52 for GLiDE on the same comparison. Accuracy at 27–31B is commoditised. Calibration under perturbation, option-count handling, and cost per correct decision are not.

One trap worth carrying with you: version drift. Jev 1.13.0 scored Capability 77.1 on the public board; 1.14.0 scored 75.0. Capability there is the board's composite: chance-corrected accuracy and calibration, averaged. Any post-October claim quoting 77.1 has overstated its margin by about two points. Pin the version, pin the board edition, and quote them next to the number.

# Where the bill actually lands

Jev bills $0.042 per million input tokens and nothing per output token, which looks unbeatable until you count what a request actually contains.

A decision request bills the state, the question, **and every option** as input. Ticket 4471 has one short state and four questions. Question 1 alone carries 77 option descriptions. At four options this is nothing; at 77 options you are paying for the whole list on every call, and in a request with several questions the state is billed once but each option list is billed too.

Cheap per token does not mean cheap per decision, and the gap grows with option count. It also grows with how many questions you ask against the same state, which is exactly the reason to ask them together.

**Figure 6: where the tokens go**

```
   one generation call            one decision request
                                  (4 questions, 77 options)
 +---------------------+     +---------------------------------+
 | state               |     | state       (billed once)       |
 |                     |     |                                 |
 | output tokens       |     | 4 option lists (billed each)    |
 | (the loop)          |     | output tokens: none             |
 +---------------------+     +---------------------------------+

   illustrative arithmetic from public prices, not a benchmark
```

*Illustrative arithmetic from public prices, not a measured benchmark. The option lists are the part a per-token comparison hides.*

# What to expect

This is the section both parts have been building toward, and the honest answer is that part of it does not exist yet.

**No published end-to-end number covers a 77-way router built this way.** The components have numbers. The pipeline does not. Anyone who quotes you an accuracy for "Jev-style routing at 77 options" is quoting one of the pieces below and calling it the whole.

Reference points on full Banking77, from published work, none of it a paired run on your data:

| Setup | Number | What it is |
|---|---:|---|
| Fine-tuned BERT, 10k labelled examples | 93.7 | The classical ceiling on this benchmark |
| Frozen embedding plus logistic regression | 93.3 | 9 ms per decision, no fine-tuning |
| Jev, zero-shot, all 77 options | 0.79–0.83 | Hosted reference model |
| 4B letter-readout model, numbered, LoRA | 75.4 | Your likely floor if you skip retrieval |
| Retrieval-augmented Jev, 24 labelled examples | 92.4 | One author's run, not zero-shot |

Read the table as a spread of regimes, not as a ranking. Retrieval and labelled data get you near the classical ceiling. A zero-shot readout is 15 points below it.

**Three things bound what you get.** The first is retriever recall: if the correct intent is not in the top 16, the decision stage cannot recover it, and everything downstream is capped there. The second is base rate: an intent that appears twice a month behaves differently under a threshold than one that appears hourly, and no model in this ledger ships a base-rate correction. The third is your labelled data, because every number above the 80s came from a setup that had some.

**Latency and cost are the well-measured part.** Jev quotes 70–500 ms per request. A self-hosted 4B decision pass measured 46.5 ms at full depth, single request, on a 4B backbone, and 34.7 ms with an early exit. Published estimates put self-hosting a 4B near $0.005 per thousand decisions against roughly $0.032 for a hosted API, both before you count option-list tokens. Those are estimates from other people's runs and other people's prices, so treat them as an order of magnitude.

**What stays unknown for Ticket 4471.** Question 4, the bounding box, exists only behind a hosted API and is marked beta. If that question is in your product, you are not self-hosting this workflow today.

# When to reach for one

Five conditions. If you cannot tick four, a decision model is probably the wrong tool.

1. A **bounded option list** exists, or you can build one.
2. The same decision repeats **at volume**.
3. A **probability** is operationally useful: a threshold, an escalation, a review budget.
4. **Latency or cost** matters enough to remove a generation loop.
5. The output is a **choice or a number**, not prose.

Ticket 4471 is a good fit on all five, and it is a better fit than a single question would be. Three of its four decisions share one reading of the same email. Paying once for that reading and three times for the option lists is the whole economic argument.

And the adoption ladder, cheapest first:

| Step | What you get | Cost |
|---|---|---|
| Hosted API | The interface, including `box`, with no model work | Per-decision pricing; option lists and images on your bill |
| Zero-shot readout on your own model | Text questions only, self-hosted, no training | About one GPU-day on one 24 GB card, 4B class |
| LoRA on your own decisions | The published gains, on your data | One overnight run on the same card |
| Retrieval in front of the readout | Full-cardinality choice without a tournament | One retriever plus a recall target |

The recall target is where I would start. If your retriever cannot place the correct option in the top 16 for 97% of items, the decision stage cannot recover it, and every later number is capped by that miss rate.

# If you want to check any of this yourself

Six steps, in this order, each cheap. Ticket 4471 is enough data to start.

1. **Measure retriever recall@16** on question 1. This is your accuracy ceiling. One day, no training.
2. **Measure the zero-shot readout wall**: letter readout over the top 16 candidates against numbered readout over all 77, no training. Compare accuracy, calibration, and latency.
3. **Compare three objectives** at fixed backbone, fixed data, one seed: hard-label cross-entropy, cross-entropy plus soft targets, cross-entropy plus a Brier term. Gate: one of the last two lifts error ranking without losing accuracy.
4. **Run a coherence battery**: complement additivity on question 2, an option-name swap on question 1, three option permutations, plus a uniform reference model as the floor. If you cannot beat the uniform model on coherence, you have nothing to claim.
5. **Fit temperature per question type on a held-out domain slice**, not on test data, and report the signed gap per domain. Question 2 and question 3 should not share a temperature.
6. **If the router sits in front of a bigger model**, measure cost per routed correct decision against a placebo arm. Classifier accuracy does not survive that test on its own.

Two cheap differentiators the vendors do not report, and both are in scope of a single afternoon: a negation battery on the yes/no question, and an option-permutation flip rate on the choice question.

# Scope and evidence

Every number above was read from a paper, a model card, a repository, or a benchmark operator's page. None of it was trained, served, or benchmarked by me. Each win in the ledger is somebody else's measurement, bounded to the workload it was measured on. That is what decides which of these numbers you can put in a slide.

What this part leaves out on purpose: multimodal decision models beyond the `box` primitive, multilingual calibration, decision models as controllers inside agent loops, and the security surface, where instruction injection into judged content produced 0.0–4.7% attack success on five models and 16.7–49.0% on nine, a split that follows neither vendor nor size.

The unfilled cell in this field is a comparison of the three architecture families at equal backbone, data, and option count. Until someone publishes it, the recommendation to use a language-probability readout rests on absence of evidence rather than on a result. That is the honest state of the art, and it is a good place to start reading.

# Sources

**The training recipe and its data**
- [Releasing the Inner Jev](https://arxiv.org/abs/2610.17205): pool, LoRA configuration, schedule, cost, temperature fitting
- [Jeff repository](https://github.com/j-geuter/Jeff): training code and the serving rule with one temperature per question type
- [DecisionBank](https://huggingface.co/datasets/jgeuter/DecisionBank): 625k and 260k configurations, licence terms, do-not-use-commercially notice
- [OpenDecisions](https://huggingface.co/datasets/jgeuter/OpenDecisions): 2,352-row evaluation set

**Calibration, ordering, objective**
- [When Can You Trust a Jev Probability?](https://arxiv.org/abs/2612.07552): level, discrimination, meaning; the correctness-only collapse; the Brier-in-reward result
- [On Calibration of Modern Neural Networks](https://arxiv.org/abs/1706.04599): temperature scaling, the 2017 baseline
- [PACT](https://arxiv.org/abs/2609.35865): ordinal transport for score questions; 0.232 against 0.311 ordinal error
- [Evaluating and Benchmarking the System One Model Jev](https://arxiv.org/abs/2609.37647): independent Banking77 numbers and selective-accuracy behaviour

**Coherence, order, failure modes**
- [Probabilistic coherence of System One decisions](https://arxiv.org/abs/2609.33971): complement violation, sum-to-1.14
- [Metamorphic decision benchmark](https://arxiv.org/abs/2611.31533): the uniform-model floor at 89.4
- [Reducing Order Sensitivity in Decision Models](https://arxiv.org/abs/2611.31174): flip rates and the 1.1-point tree-attention fix

**Challengers and evaluation mechanics**
- [Clef model card](https://huggingface.co/Cloudflare/clef) and [announcement](https://blog.cloudflare.com/clef-decision-models/)
- [Clef versus Jev, paired Banking77 run](https://modelfatigue.news/v/clef-vs-jev/)
- [Independent Banking77 harness](https://github.com/Obebe11/banking77-eval)
- [To Jev or Not to Jev](https://arxiv.org/abs/2611.00505): Scale AI judge study and injection robustness

Part 1 covers the interface, the request shape, the readout, and the option-count routes: [Decisions don't need essays](/blog/genai/system-one-models-part1/).
