---
title: "Decisions don't need essays"
date: "2026-12-13"
summary: "System One models, Part 1: typed questions in, probabilities out, with no generated text."
description: "The architecture of System One decision models: typed requests, shared state, probability readouts, and handling more than 16 options."
toc: true
readTime: true
autonumber: true
math: false
tags: ["DeepDive", "LLM", "GenAI"]
showTags: true
hideBackToTop: false
---

The usual explanation of a decision model collapses into one of two shapes. Either it sounds like a classifier with a marketing budget, or it sounds like a model that thinks faster than a language model. Both readings are wrong, and both cost you a week of engineering.

So let me state the whole thing before explaining it.

**A System One model takes a state, one or more typed questions about that state, and a bounded list of options per question. It returns one probability per option, without generating text.**

The famous implementation is Jev, released by TypeSafe AI in September 2026. The shape is no longer unusual. By December 2026 a sweep of vendor documentation, model hubs, and two benchmark boards counted 71–72 closed or hosted decision products, 312 measured self-hosted rows, and 74 open projects. Those three counts measure different things and do not add up. Almost all of them share the same interface. The interesting differences sit one level below it.

A decision is a readout. A generation is a loop with a stop condition. Remove the loop and two numbers move: latency, where Jev reports 70–500 ms per request, and price, where it bills $0.042 per million input tokens and nothing per output token.

This part is the architecture: the interface, the request shape, the three families, the readout, and the option-count wall. Part 2 covers training, calibration, and what the published numbers are worth. One real ticket runs through both, because the thing most explainers get wrong is not the mechanism: it is that a single state usually needs several different kinds of answer.

# One ticket, four kinds of answer

A customer writes to a shop:

> Order #4471 was supposed to arrive Tuesday. Tracking says delivered, but nothing came. I paid for express shipping. I want my money back.

Attached: a screenshot of the tracking page showing the delivery timestamp.

That one ticket is a normal piece of support work. It is also four separate decisions, and they do not have the same answer shape:

| # | Question | Type | Answer shape |
|---|---|---|---|
| 1 | Which of 77 queues does this belong to? | `choice` | One option plus a probability for each of the 77 |
| 2 | Is the customer asking for a refund? | `noul` (yes/no) | A single probability that the statement is true |
| 3 | How urgent is this? | `score` | One probability per level on an ordered scale |
| 4 | Where is the tracking number in the screenshot? | `box` | Coordinates |

**Figure 1: one ticket, four answer shapes**

```
+----------------------------------------------------+
| TICKET #4471                                       |
| Order #4471 was supposed to arrive Tuesday.        |
| Tracking says delivered, but nothing came.         |
| I paid for express shipping. I want my money       |
| back.                            [ tracking.png ]  |
+----------------------------------------------------+
                          |
                          v
+----------------------------------------------------+
| 1  choice   which of 77 queues                     |
|      |.|.|.|.|.|.|.|(refund_request)|.|.|          |
+----------------------------------------------------+
| 2  noul     is the customer asking for a refund?   |
|             0.81  [==========-------]              |
+----------------------------------------------------+
| 3  score    urgency 1..5                           |
|     .02   .05   .18   .45   .30                    |
+----------------------------------------------------+
| 4  box      tracking number in the screenshot      |
|     +--------+                                     |
|     |  [#]   |                                     |
|     +--------+                                     |
+----------------------------------------------------+
```

*One ticket. Four questions. Three of these answers are a distribution over declared options, and one is not.*

Three of those four types are in the open-source recipes. The fourth is not, and that asymmetry is worth knowing before you design around it.

Keep this ticket in mind. Every mechanism below answers the same question: how do you get a trustworthy probability for `refund_request` and not for `payment_dispute`, and how do you get it four times over without paying four times for the same reading of the message.

# What goes in and what comes out

| Part | Content | Constraint |
|---|---|---|
| State | Text, JSON, or an image describing the situation | Encoded once and shared by every question |
| Questions | One or more typed questions about that state | `choice`, `noul`, `score`, and in one vendor's contract `box` |
| Options | A bounded list with descriptions, per choice question | 2 to 255 on Jev |
| Answers | One chosen option plus one probability per option, per question | Schema-valid by construction |

Each type has its own arithmetic:

- **`choice`** returns the picked option and a distribution over all options. The 77-queue question is this type.
- **`noul`** returns the probability that a stated proposition is true. Two outcomes, one number. Jev's name for it, and yes, the spelling is unusual.
- **`score`** returns a distribution over ordered levels. Scales are small and vendor-defined: one contract allows 2 to 255 levels, another caps scores at 10. The levels are ordered, which is more information than a flat choice and less than a calibrated regression, a distinction part 2 returns to.
- **`box`** returns coordinates. Jev 1.14 introduced it, Cloudflare marks image inputs and `box` as beta and not for production, and no open recipe ships an equivalent. If question 4 is in your product, you are on the hosted path whether you planned to be or not.

Now the distinction that decides whether you can trust any of it:

**Schema validity is not judgment.** The model cannot return an option you did not declare. That is a real engineering property, and it removes an entire class of parsing and retry logic from your application. It says nothing about whether the chosen option is correct. In one independent audit of 16,377 requests, 19 responses were still contract-invalid, so even the schema claim is near-total rather than absolute. A wrong queue with confidence 0.96 is a perfectly valid response.

# One request, not four

Four questions is the part people underrate. You send the state once and ask all four questions in one request. What happens next depends on the implementation, and the difference matters because it separates the bill from the compute.

A **prefill** is the pass that reads the prompt and builds the cache a model would generate from. A **readout** then reads one position. Three patterns are in production:

- **Joint head.** One prefill covers all questions, and every option of every question is scored from it. Compute once.
- **One pass per question.** The request is still one call, but the reference open implementation runs a separate pass per question and disables the cache between them. The prompt is re-read each time. The bill counts the tokens once; the compute does not.
- **Per-question split.** Some contracts cut a long request into separate per-question calls and repeat the full state in each. Here you are billed for the state several times, and the pricing advantage narrows.

So the durable claim is "one call, shared state, no generated text". The number of forward passes under that call is an implementation detail with a real cost. Ask which pattern the vendor runs before you benchmark the bill.

**Figure 2: three ways to spend one call**

```
(a) joint head: everything inside one prefill
    +------------------------------------------+
    | state + questions 1..4 + all options     |--> 1 2 3 4 readouts
    +------------------------------------------+
    state billed once

(b) one pass per question, cache off
    +------------------------------------------+  <- prompt re-read each time
    | state + options                         |
    +------------------------------------------+
       |--> q1 readout
       |--> q2 readout
       |--> q3 readout
       |--> q4 readout
    state billed once

(c) split per question, state repeated
    +---------+    +---------+    +---------+
    | state   |    | state   |    | state   |
    | + opt 1 |    | + opt 2 |    | + opt 4 |
    +---------+    +---------+    +---------+
    state billed four times
```

*Same call. Three ways to spend it. Only the third charges you for the email four times.*

# Core architecture: three families

Everyone in this field is solving the same problem: turn a language model into something that emits a distribution over declared options. Three families do it, and they differ in where the comparison between options happens.

| Family | Mechanism | Strength | Weakness |
|---|---|---|---|
| Language-probability readout | Restrict the last-position distribution to the tokens that represent the options: letters `A`–`P`, or numbered `[1]`…`[K]` | Zero or few new parameters; arbitrary option descriptions; multimodal variants work | Single-letter form caps at 16 options; numbered form needs care to stay prefix-free; inherits LM-head bias |
| Candidate-based scoring | Score each candidate in its own block, or with a learned similarity head | Structural order invariance; arbitrary K; encoder speed | Options cannot see each other, which costs accuracy on comparative questions, plus K× prefill unless batched |
| Decision-native | A purpose-built model with a decision head trained end to end | 15–40 ms, CPU or edge, INT8 | Collapses at high option counts unless trained in-domain; needs labels |

**Figure 3: where the comparison happens**

```
A. language-probability readout
   +--------------------------------------+
   | A  B  C  D     options share context |
   +--------------------------------------+
                  |  softmax over letter slots
                  v
   P(A)  P(B)  P(C)  P(D)

B. candidate-based scoring
   +--------+   +--------+   +--------+
   | opt A  |   | opt B  |   | opt D  |    no attention between blocks
   +--------+   +--------+   +--------+
        \           |           /
         \          v          /
            normalise the scores
   P(A)  P(B)  P(C)  P(D)

C. decision-native
   [ A ][ B ][ C ][ D ]  ->  [ encoder ] --> [ decision head ] --> k scores
                             options enter before the encoder
                             fast, needs in-domain labels
```

*The three families differ in one thing: whether options can see each other before the score is computed.*

Jev's own architecture is undisclosed, so nobody outside TypeSafe can place it in this table with confidence. The open work converges on the first family, because it needs no new architecture and no new pretraining. That convergence is the useful fact: the capability was already inside instruction-tuned language models, and the recipe is closer to "read the right row of the output matrix" than to "build a new model class".

Let me take that apart, because it is the core of the whole design.

# The mechanism, one level deeper

Everything below is the open recipe. Jev's own internals are not published, and nobody outside TypeSafe can say which of the three families it uses. This mechanism is what the open work converged on, which is why it is worth understanding even if you never train one.

Start with question 1 of the ticket: choose among 16 candidate queues labelled `A` to `P`. Sixteen because that keeps every option inside one token, and one token is what makes the readout cheap. Question 1 really has 77 candidates, and we will deal with that in the next section.

**Step 1. Format the prompt.** State, question, then options with letter labels. Standard chat template, thinking disabled. Nothing exotic.

**Step 2. Run one forward pass** over that prompt, and take the final hidden state `h` at the last position, the same vector a language model would use to predict the next token.

**Step 3. Take the rows of the output matrix that correspond to the answer letters.** The LM head is a matrix that maps `h` to one logit per vocabulary token. Sixteen of those rows belong to `A` through `P`. Extract only those:

```
z[j] = W0[j] · h        for j in A..P      (W0 is the letter rows of the LM head)
```

So `z` is not a new quantity. It is a slice of a computation the model was already doing.

**Step 4. Softmax over the real options only.** If you asked for 12 candidates but labelled 16 slots, softmax over the 12 that exist and ignore the rest.

**Step 5. Apply a temperature**, fit per question type on held-out data:

```
p[j] = softmax(z[j] / T)
```

**Figure 4: the readout, one tensor at a time**

```
1  PROMPT                                      ~1500 x d
   +--------------------------------------+
   | state | question | options A .. P    |
   +--------------------------------------+
                     |
                     v
2  FINAL HIDDEN STATE, last position
                                              +-------------+
                                              |      h      |
                                              +-------------+
                                                    |
                                                    v
3  OUTPUT MATRIX  H x V   (V = whole vocabulary, only 16 rows used)
   +======================================================+
   | row "A"   z_A = W0[A] . h                            |
   | row "B"   z_B = W0[B] . h                            |
   |   ...                                                |
   | row "P"   z_P = W0[P] . h                            |
   +------------------------------------------------------+
   | every other vocabulary row: ignored                  |
   +======================================================+
                     |
                     v
4  SIXTEEN LOGITS  --->  softmax(z / T)  --->  P(A) .. P(P)
```

*Nothing here is a new computation. Step 3 takes sixteen rows of a matrix the model was already multiplying.*

That is the whole inference path. One pass, one softmax over a small slice, one division.

Why does this work at all? Because in an instruction-tuned model the next-token distribution is already almost entirely about the answer. Reported for several instruction-tuned backbones, over 99.4% of the next-token probability mass lands on the answer letters when options are formatted this way. Treat it as a strong regularity rather than a constant. You are not teaching the model a new task. You are reading a distribution it already has, and refusing to sample from it.

**Figure 5: the mass is already there**

```
next-token distribution, instruction-tuned backbone, options A..P in the prompt

 +-----------------------------------------------------------------+
 | A B C D E F G H I J K L M N O P | every other vocabulary token   |
 |             0.994               |             0.006              |
 +-----------------------------------------------------------------+
```

*In an instruction-tuned model the answer letters already hold almost all of the next-token mass. Reported measurement, not a local run.*

That sentence is the idea. Everything after it is engineering.

## The same machinery, four times, with different shapes

The readout does not change between question types. What changes is how many slots exist and what the number means.

**Figure 6: same readout, different slot counts**

```
choice   [A][B][C][D][E][F][G][H][I][J][K][L][ ][ ][ ][ ]    16 slots
noul     [ yes ][  no  ]                                    2 slots
score    [  1  ][  2  ][  3  ][  4  ][  5  ]                ordered slots
box                  (x1,y1)
                       +-----------+
                       |  [ # ]    |  coordinates, not a distribution
                       +-----------+
                                  (x2,y2)
```

*The same readout with a different number of slots. Only the first one has an option-count problem.*

| Question | Slots | What the distribution means |
|---|---|---|
| 1. Which queue | up to 16 letters in one pass, or a numbered/labelled path for 77 | A distribution over queues |
| 2. Refund request, yes/no | 2 (`yes`, `no`) | One probability, read twice |
| 3. Urgency 1–5 | 5 ordered | A distribution over levels, not a single number |
| 4. Tracking number location | continuous coordinates | Not a distribution over declared options at all |

Rows 1 to 3 are the same slice-and-softmax trick with a different slot count. Row 4 is a different output geometry, which is why it is the one type the open recipes do not reproduce with a letter readout.

Question 3 deserves a warning that question 1 does not need. You get a distribution over ordered levels, and the natural instinct is to collapse it: multiply each level by its probability and report 2.7. That number is not what the model produced. It is a summary you chose. It hides the spread, and it cannot tell a confident 3 from a coin flip between 1 and 5.

Measured on its own terms, a method that keeps the order structure scored an ordinal error of 0.232 against 0.311 for the flat version at equal accuracy. Ordinal error is the average distance from the true level, counted in levels. If urgency feeds a queue priority, keep the distribution and threshold it.

# The 16 is a format fact, not a model limit

`A`–`P` is 16 single-token letters. That is where the widely repeated "16-option cap" comes from, and it is a property of one formatting choice, not of decision models.

Question 1 of the ticket has 77 options, so it hits the wall immediately. There are four documented ways past it.

**Letter pairs.** Use `A`–`Z`, then ordered pairs like `AA`, `AB`, up to 255. Cheap, still one token per option, still one readout. One shipped runtime exposes a 255-code readout this way.

**Numbered identifiers.** Label options `[1]` … `[K]` and read the distribution after the prefix `Best answer: [`. The closing bracket makes the suffixes prefix-free: `1]` is not a prefix of `12]`, so any K works. A trie over the candidate suffixes lets you score all of them after a single prefill plus a few short steps. Published numbers at 4B on full Banking77, the 77-intent version of exactly this problem: **69.0% zero-shot, 75.4% after LoRA**.

**Grouped tournament.** Score groups of 16, then run a final round between group winners. That is what one published serving implementation does for up to 256 options, and the same paper says it has **not been evaluated systematically**. Treat it as an unevaluated mode, not a solution.

**Retrieval.** Shrink K before you decide. A retriever narrows 77 options to 12–16 candidates, and the letter readout scores those in one pass. The strongest published number for full Banking77 comes from this direction: **92.40%** with retrieved labelled examples in context, against **79.22%** with definitions only. That result is not zero-shot and it is the author's own run, so read it as an upper bound with its conditions attached.

**Figure 7: four ways past 16, and one that was never evaluated**

```
method           reach (options)    passes per decision   note
-----------------------------------------------------------------------------
letters A-P      16                 1                     one token each
letter pairs     255                1                     AA, AB, ... up to IV
numbered [1..K]  any K              1 prefill + 1-3 steps prefix-free suffixes
retrieval        16 after narrowing 1 + retriever         capped by recall@16
tournament       up to 256          up to 17              unevaluated
```

*The cap belongs to single-token letters. Three other routes exist, and one of them is still one pass.*

There is a cost to the isolation implied by candidate-based scoring, and it is large enough to design around. Scoring each option in its own prompt, then normalising, measured **76.2** against **81.4** for joint scoring on identical weights. Letting options see each other is worth about five points. Order-invariant encodings, which remove that comparison structurally, scored 0.6–2.4 points below the plain letter format, with the losses concentrated on questions where options must be compared.

So: joint context for accuracy, and a separate mechanism for the option count.

Questions 2 and 3 are unaffected by all of this. Two slots and five ordered slots never approach the cap. The entire option-count fight is a question-1 problem, which is why the cost of the whole architecture sits in one of the four questions.

# Where this stops

That is the whole machine. A typed request, one shared reading of the state, a slice of sixteen output rows, a softmax, and a temperature. Everything else in the category is a variation on those pieces: a different option-count route, a different place for the comparison between options, or a different output geometry.

What this part leaves out is everything about making one good. Part 2 opens with the two small additions that turn a zero-shot readout into a trained one, then the full training run. It covers the loss, because the objective decides whether you get accuracy, calibration, or neither. It covers the six claims that survive independent review out of 120, what to expect from one in production, and the cheap measurements that tell you whether any of this works on your problem.

One result from part 2 is worth previewing, because it changes how you read everything above. The small learned head you can bolt onto that slice of sixteen rows does almost nothing while the backbone stays frozen. The adaptation is where the capability comes from. That is the hinge between the two parts: [Confidence isn't accuracy](/blog/genai/system-one-models-part2/).

# Scope and evidence

Everything above was read from a paper, a model card, a repository, or a vendor's documentation. Nothing was trained, served, or benchmarked by me. Where a claim rests on a vendor's own run I have said so. Where it rests on a third party with no stake in the result, I have said that instead. That distinction changes what a number means, and it is the main thing I would carry into a purchase decision.

Ticket 4471 is a constructed example, not a customer's real message.

# Sources

**Interface and the reference product**
- [Introducing System One Models and Jev](https://typesafe.ai/blog/introducing-system-one-models-and-jev): TypeSafe AI, September 2026
- [Jev model documentation](https://docs.typesafe.ai/models): contract, primitives, context, pricing

**The readout and the open recipe**
- [Releasing the Inner Jev](https://arxiv.org/abs/2610.17205): letter readout, decision head, LoRA, model-size scaling, order-invariance appendix
- [Jeff repository](https://github.com/j-geuter/Jeff): training and serving code, including the per-question-type serving rule
- [LLM-as-Jev](https://arxiv.org/abs/2610.02076): numbered readout, prefix-free trie, joint against isolated scoring
- [Small Heads, Strong Decisions](https://arxiv.org/abs/2611.15592): five readouts under one protocol
- [Narrow Decision Models](https://arxiv.org/abs/2610.25553): structural order invariance
- [Evaluating and Benchmarking the System One Model Jev](https://arxiv.org/abs/2609.37647): independent Banking77 and CLINC150 numbers
- [Clef model card](https://huggingface.co/Cloudflare/clef): a shipped joint-schema head that scores all questions in one prefill

Part 2 covers training, calibration, the challenger ledger, and the validation steps: [Confidence isn't accuracy](/blog/genai/system-one-models-part2/).
