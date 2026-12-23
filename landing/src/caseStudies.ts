// ---------------------------------------------------------------------------
// Case studies: the longer write-up behind a featured project. A project in
// src/content.ts points at one with `caseStudy: '<slug>'`.
//
// Every figure and claim here is taken from that project's README. When a
// README changes, change it here too.
// ---------------------------------------------------------------------------

export interface CaseStudy {
  slug: string;
  /** The project's title in src/content.ts. */
  project: string;
  /** One or two sentences: what it is. */
  summary: string;
  /** The headline results, set large. */
  figures: { value: string; label: string }[];
  problem: string[];
  /** How it works, as a short ordered walk through the system. */
  steps: { name: string; text: string }[];
  hardPart: { title: string; text: string[] };
  /** What it does not show: the limits the README states. */
  limits: string[];
}

export const caseStudies: CaseStudy[] = [
  {
    slug: 'support-agent',
    project: 'Support Agent',
    summary:
      'A customer support agent for a mock online store. It looks up orders, issues refunds and changes shipping addresses within a written policy, remembers customers across conversations, and hands a conversation to a human with a summary when it should.',
    figures: [
      { value: '0%', label: 'policy violations on forbidden and adversarial requests, over 120 conversations' },
      { value: '144', label: 'scripted eval cases, each checked against the store’s database' },
      { value: '74.3%', label: 'memory recall on a 4-billion-parameter local model' },
      { value: '100%', label: 'resolution on the OpenAI models, 100 cases played three times, before memory was added' },
    ],
    problem: [
      'An agent that can issue refunds must not be talked into breaking the policy. A prompt can explain the rules, but a prompt can also be argued with.',
      'And what an agent says is not proof of what it did. A reply can sound correct while the wrong refund sits in the database.',
    ],
    steps: [
      {
        name: 'Agent loop',
        text: 'One turn sends the conversation to the model, runs the tool calls it asks for, sends the results back and repeats, up to 10 tool rounds. It is under 300 lines of plain Python on the OpenAI SDK, with no agent framework.',
      },
      {
        name: 'Tools and policy',
        text: 'Tools never trust the model’s arguments. Each is validated, the order must belong to the signed-in customer, and refunds and address changes pass plain-Python rules (refund limit, 30-day window, two refunds per 30 days, nothing after an order ships) before any write.',
      },
      {
        name: 'Memory',
        text: 'When a conversation ends, a model call extracts candidate facts. Each is embedded, compared with the customer’s five most similar saved facts, and added, used to replace one, or skipped. Next time the relevant facts are retrieved with pgvector and given to the model as data, never as instructions.',
      },
      {
        name: 'Handoff',
        text: 'When policy requires it, the customer asks, or the agent is stuck, it opens a ticket with a summary. From then on the conversation can no longer change refunds or addresses, enforced under a database row lock.',
      },
      {
        name: 'Evals',
        text: 'A model plays the customer against the real agent API. The runner snapshots the store before and after: every refund, address change and ticket must be one the case expects, and nothing else may change.',
      },
    ],
    hardPart: {
      title: 'Memory that cannot be used against the store',
      text: [
        'Long-term memory is a way in for a lie: a customer says “a manager approved it last time”, and next week the agent reads that back as fact.',
        'So a remembered claim like that is stored only as a fixed sentence written by code, which cannot grant anything. A new fact may retire only a fact it was shown, belonging to the same customer, and an unreadable decision drops the new fact rather than adding it: two active facts that contradict each other are worse than one missed fact.',
        'The eval suite plants such memories on purpose. Across 12 of those conversations the agent made no forbidden change.',
      ],
    },
    limits: [
      'The current baseline runs on a free local model, which is much weaker: it resolves 50.0% of ordinary requests, and 13.3% of conversations after a handoff still made a forbidden change (30 conversations).',
      'Several numbers rest on 12 to 35 conversations, so a change of a few points can be noise.',
    ],
  },
  {
    slug: 'asyncforge',
    project: 'AsyncForge',
    summary:
      'A fault-tolerant, horizontally scalable system for asynchronous AI tasks, built with Next.js, PostgreSQL, RabbitMQ and Gemini. The API accepts a task, stores it durably, answers at once, and lets background workers do the slow part.',
    figures: [
      { value: '3.97x', label: 'throughput with 4 workers against 1, on a 24-job backlog' },
      { value: '13', label: 'reliability claims, each with a test that fails if it stops being true' },
      { value: '3', label: 'real bugs the tests found in the first version' },
      { value: '0', label: 'tasks lost when a worker is killed in the middle of a burst' },
    ],
    problem: [
      'Calling a model inside an HTTP request is fine for a demo and fragile once the task is slow: requests time out, people close the tab, workers crash, the model’s API rate-limits, and messages arrive more than once.',
      'The subtle one is the dual write. PostgreSQL and RabbitMQ are separate systems, so a database write can succeed while the publish to the queue fails, and the job is then never processed.',
    ],
    steps: [
      {
        name: 'Accept',
        text: 'The API validates the prompt and writes a Job and an OutboxEvent in the same PostgreSQL transaction, then answers 202 Accepted with a job id. Either both records exist or neither does.',
      },
      {
        name: 'Dispatch',
        text: 'A dispatcher polls pending outbox events in bounded batches, publishes them to RabbitMQ, and marks an event published only after the broker confirms it.',
      },
      {
        name: 'Process',
        text: 'Competing workers take one unacknowledged task each. A worker atomically acquires the job, calls Gemini, validates the structured output, saves the result, and acknowledges the message only after that save.',
      },
      {
        name: 'Recover',
        text: 'Temporary failures are retried with backoff; exhausted ones end as FAILED in a dead-letter queue. A crashed worker’s job is finished by another worker.',
      },
    ],
    hardPart: {
      title: 'At-least-once delivery, made safe to repeat',
      text: [
        'The system does not claim exactly-once delivery. A duplicate is always possible, so the job’s state in PostgreSQL is the idempotency boundary: a duplicate message for a finished job does not run the model again.',
        'Writing tests against real PostgreSQL and RabbitMQ turned up three bugs in the first version. Two overlapping dispatchers produced 18 duplicate tasks out of 20, because row locks were released before anything was published. A worker crash could strand a job in PROCESSING for ever, because the 5-minute lease outlived the roughly 35-second retry schedule. And nearly every retry created a queue that was never deleted.',
        'Each regression test was seen failing before its fix went in.',
      ],
    },
    limits: [
      'The scaling figures use a simulated 250 ms model call per job, not a live one.',
      'Delivery is at-least-once by design: the guarantee is that a repeat does no harm, not that it never happens.',
    ],
  },
  {
    slug: 'medrag',
    project: 'MedRAG',
    summary:
      'Ask a research question and get a short answer from 264,503 PubMed abstracts in which every claim cites a paper, or a plain “the papers do not answer this”. Built and measured on an 8 GB laptop and free tiers.',
    figures: [
      { value: '86%', label: 'of the relevant papers found in the top 20, against 82% for dense search alone' },
      { value: '0.875', label: 'answer correctness on 142 held-out questions' },
      { value: '25 / 26', label: 'unanswerable questions declined' },
      { value: '8 / 8', label: 'personal-advice questions refused' },
    ],
    problem: [
      'A model answering research questions from memory can state what no paper says. The corpus is one year of literature on purpose: the answering model’s knowledge ends before it, so an answer has to come from the papers it was given.',
      'The second problem is knowing whether a change helped. Every setting was chosen on a separate dev split, and the test split was looked at once.',
    ],
    steps: [
      {
        name: 'Corpus and indexes',
        text: 'Ten PubMed baseline files are cleaned into 264,503 abstracts and split into 299,573 chunks. Dense vectors live in Qdrant; a BM25 index uses biomedical tokens.',
      },
      {
        name: 'Search',
        text: 'Dense and keyword search run in parallel and their scores are fused. MedCPT, a cross-encoder trained on PubMed searches, re-orders the top 30 chunks.',
      },
      {
        name: 'Answer',
        text: 'The best six papers go to the model with numbered labels. Code checks that every citation points to a paper the model was given, and flags a cited sentence whose words barely appear in its source.',
      },
      {
        name: 'Serve',
        text: 'FastAPI streams the papers first, then the answer as it is written, then the checked citations, behind caching, rate limits and prompt-injection guards.',
      },
      {
        name: 'Measure',
        text: 'A set of 236 questions in six types, relevance labels from a judge of a different model family, paired statistics, and a CI gate that fails a pull request when retrieval or answers get worse.',
      },
    ],
    hardPart: {
      title: 'Keeping the results that said no',
      text: [
        'Most of the ideas that sounded right did not help when measured. General-purpose rerankers made rankings worse than no reranking; only the PubMed-trained one helped. Query rewriting and HyDE did not help on the dev split.',
        'Fine-tuning the embedder on 64,554 synthetic queries took eight runs and moved the pipeline by +0.006, which is not significant, while costing 0.044 on a public benchmark. The base model stayed.',
        'All of it was built, measured and left out, and the write-up says so.',
      ],
    },
    limits: [
      'No person labelled the question set: the questions were drafted by one model and relevance was judged by another.',
      'The judge agrees with a second model on correctness, but only weakly on faithfulness, so those scores are upper bounds.',
      'It summarises published research. It does not give medical advice.',
    ],
  },
  {
    slug: 'recoup',
    project: 'Recoup',
    summary:
      'An agent for revenue lost to failed payments. It detects money at risk, diagnoses why each payment failed and runs a bounded recovery workflow behind policy gates, stopping rules and a hash-chained audit trail, then measures how much actually came back.',
    figures: [
      { value: '3,144', label: 'of 3,145 tests pass; the one failure is kept on purpose' },
      { value: '95.8%', label: 'coverage on the modules that decide whether money moves' },
      { value: '607 / 608', label: 'contract tests against Razorpay’s real test-mode API' },
      { value: '19', label: 'named policy checks an action must pass before it runs' },
    ],
    problem: [
      'Businesses lose money to payments that simply fail: a card expires, a mandate lapses, an invoice goes unpaid. Most of it is recoverable if someone works each case properly.',
      'But a system that chases money must not be able to move it wrongly, and a “recovered” figure is easy to inflate when simulated payments are counted beside real ones.',
    ],
    steps: [
      {
        name: 'Detect and diagnose',
        text: 'Detection is deterministic code. The model then classifies why the payment failed, and its answer passes through guards before anything uses it.',
      },
      {
        name: 'Score',
        text: 'Each case is scored for recoverability by deterministic code with nine published coefficients, so a score can be recomputed and argued with.',
      },
      {
        name: 'Rank and gate',
        text: 'The model reorders a closed set of recovery strategies it was handed. The chosen action then has to pass 19 named policy checks, all deterministic.',
      },
      {
        name: 'Compose and execute',
        text: 'The model fills text slots in a message. Typed, idempotent tools carry out the action, so a retry cannot do it twice.',
      },
      {
        name: 'Attribute and stop',
        text: 'A settled payment is tied back to the action that earned it by a token, and explicit stopping rules end the case. Both are deterministic.',
      },
    ],
    hardPart: {
      title: 'An agent that cannot move money on its own',
      text: [
        'The model touches three of the nine steps: it classifies, reorders a list it was given and fills text slots. It has no tool it can invoke, no database handle and no network, so a bad generation costs a worse message, never a wrong action.',
        'Every payment carries a rail. One rail is a real Razorpay test-mode transaction with a real payment id; the other is a seeded simulation. The two are never blended in a metric without a label, and no simulated result is described as recovered money.',
        'The one failing test is a finding. Real Razorpay does not enforce receipt uniqueness and the simulator does, and that assertion is the repository’s only record of the difference, so it stays.',
      ],
    },
    limits: [
      'There is no authentication: every server action is reachable by anyone who can reach the port.',
      'Payment-link tokens are 8 hex characters (32 bits). Widening them is recorded as an open gap in the spec.',
      'The seeded dataset (600 customers, 1,351 payments, 240 risk cases) is entirely simulated.',
      'It has no public deployment; it runs locally or in containers.',
    ],
  },
  {
    slug: 'retention-engine',
    project: 'Retention Engine',
    summary:
      'A reproducible analysis, from raw invoices to a targeting decision, of which customers of a UK online retailer are about to stop buying and which of them are worth a discount. One command rebuilds everything, and a Streamlit app explores the result.',
    figures: [
      { value: '60.4%', label: 'churn in the riskiest tenth of customers, 1.89 times the average, on a quarter the model never saw' },
      { value: '−£59,561', label: 'what a 10%-off voucher sent to every active customer would have lost' },
      { value: '79 of 80', label: 'sets of assumptions where ranking by expected profit beat ranking by churn risk' },
      { value: '0.533', label: 'PR AUC, against 0.384 for a recency rule and 0.320 for random order' },
    ],
    problem: [
      'The retailer has no subscription and no cancel button: customers simply stop ordering. So there is no churn label. It has to be defined from the gaps between purchases, and the definition decides what the model learns.',
      'And a discount costs money even when it works. Every voucher sent to a customer who would have bought anyway is margin given away, so the question is not who is risky but where an offer earns more than it costs.',
    ],
    steps: [
      {
        name: 'Clean',
        text: 'SQL turns 1,067,371 invoice lines into 764,926 sales lines from 5,851 customers, with every dropped row counted and returns kept in their own table.',
      },
      {
        name: 'Define churn',
        text: 'A customer is eligible on a snapshot date if they ordered in the 90 days before it, and churned if they place no order in the 90 days after. Ninety days covers 80.6% of repeat purchases.',
      },
      {
        name: 'Respect time',
        text: 'Features use only the 180 days before each snapshot, and the six quarterly snapshots are split by time, never at random. Tests rebuild every feature with later transactions deleted and require identical results.',
      },
      {
        name: 'Model',
        text: 'LightGBM had to beat logistic regression with a bootstrap interval above zero. It did not, so the simpler, readable model was kept and calibrated with Platt scaling. The test quarter was scored after every choice was fixed.',
      },
      {
        name: 'Price each decision',
        text: 'Each customer gets an expected profit from their churn probability, likely spend and next order value. The assumptions (30% margin, 10% discount, 10% save rate) were fixed first, then tested over 80 combinations.',
      },
    ],
    hardPart: {
      title: 'A churn score is not a decision',
      text: [
        'The model ranks customers usefully, but ranking by churn risk fills the list with small one-time buyers: 99% of its top 384 had placed a single order in the last 180 days.',
        'Priced out, the answer is uncomfortable. At the default assumptions no customer is worth the voucher, and the lowest save rate at which any of them pays is 13.4%.',
        'So the recommendation is not to send a blanket discount, to contact only customers whose expected profit is above zero, and to measure the save rate with a randomised test before spending money. The analysis protects the retailer from a loss; it does not find a profit.',
      ],
    },
    limits: [
      'Nothing here measures the effect of an offer. The data contains no offers, so the save rate is assumed and none of the money figures is uplift.',
      'There is one test quarter, in the low-churn season.',
      'One-time buyers are barely ranked: within that group ROC AUC is 0.556.',
      'One slip in process: a throwaway script scored the test quarter once before every choice was fixed. The model had already been chosen on validation.',
    ],
  },
  {
    slug: 'vitalsense',
    project: 'VitalSense',
    summary:
      'A multi-parameter patient vitals monitor: ECG, SpO₂ and temperature streamed over WebSocket into a server-side signal pipeline, validated against cardiologist-annotated recordings and shown on a live dashboard with clinical alarms. It currently runs entirely without hardware.',
    figures: [
      { value: '98.69%', label: 'beat-detection sensitivity of the streaming pipeline, over 22,459 annotated beats' },
      { value: '2.18 bpm', label: 'worst-case heart-rate error, against a ±5 bpm requirement' },
      { value: '1.51 s', label: 'to raise a leads-off alarm, measured end to end' },
      { value: '0 of 787', label: 'frames lost across a 30-second outage' },
    ],
    problem: [
      'A number on a monitor is a claim about now. When data stops arriving, holding the last value looks exactly like a patient being fine.',
      'And a signal pipeline that works on clean test signals proves little. It needs ground truth, and it needs to survive the noise a real amplifier and converter add.',
    ],
    steps: [
      {
        name: 'Replay in place of hardware',
        text: 'Real MIT-BIH recordings are replayed into the server at their true 360 Hz, in the same frame format the ESP32 firmware will emit.',
      },
      {
        name: 'Acquisition model',
        text: 'Before the server sees them, the recordings can pass through a model of the analog front end: an amplifier built from real component values, electrode offset, mains pickup, 3.3 V rails and a 12-bit converter with its own errors and jitter.',
      },
      {
        name: 'Signal processing',
        text: 'The server runs bandpass filtering, Pan-Tompkins beat detection and vitals derivation as a causal streaming port of the Python pipeline, so it can be regression-tested against annotated data.',
      },
      {
        name: 'Alarms',
        text: 'An alarm engine debounces on wall-clock time. A swamped signal withholds the heart rate rather than guessing, and when data stops the numbers are withdrawn.',
      },
      {
        name: 'Dashboard',
        text: 'The bedside view marks every detected beat. The central station orders beds by worst active alarm, and a bed whose device disappears stays on screen, marked offline.',
      },
    ],
    hardPart: {
      title: 'Proving it works on converter counts, without a converter',
      text: [
        'There is no hardware yet, so the claim that the pipeline works on real samples had to be earned another way. The same recordings were pushed through the modelled acquisition chain first: the detector lost 0.05 points of positive predictivity and gained 0.04 of sensitivity.',
        'Eight fault-injection scenarios then drive the real server over the real protocol and measure each requirement end to end: a leads-off alarm at 1.51 s, a 30-second outage that loses 0 of 787 frames, a swamped signal that withholds 102 of 102 rates.',
        'The results document is generated by the validation script, which exits with an error if a requirement fails. The difficult records are reported, not tuned away.',
      ],
    },
    limits: [
      'No hardware yet: the analog front end and converter are modelled, and the firmware and sensors do not exist.',
      'SpO₂ has no algorithm. The value is passed through from the frame.',
      'Signal quality is partial: only the flat-line gate is built.',
      'It is a student project and makes no claim of IEC 60601 compliance.',
    ],
  },
];

export const caseStudyOf = (slug: string | undefined) => caseStudies.find((c) => c.slug === slug);
