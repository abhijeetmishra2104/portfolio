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
];

export const caseStudyOf = (slug: string | undefined) => caseStudies.find((c) => c.slug === slug);

/** The address of a case study on this page, and the slug in an address. */
export const caseHref = (slug: string) => `#case/${slug}`;
export const caseSlugIn = (hash: string) => (hash.startsWith('#case/') ? decodeURIComponent(hash.slice(6)) : '');
