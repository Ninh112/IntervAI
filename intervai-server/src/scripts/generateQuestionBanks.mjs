/**
 * Generates profession question-bank TypeScript files (~100 Q&As each).
 * Run: node src/scripts/generateQuestionBanks.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '../data');

const HEADER = `type MultipleChoiceOption = {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  is_correct: boolean;
};

type QuestionBankItem = {
  profession: string;
  category: string;
  question: string;
  detailed_answer: string;
  multiple_choice_options: MultipleChoiceOption[];
};

`;

function q(profession, category, question, detailed_answer, correctText, wrongs) {
  const options = [
    { label: 'A', text: wrongs[0], is_correct: false },
    { label: 'B', text: wrongs[1], is_correct: false },
    { label: 'C', text: wrongs[2], is_correct: false },
    { label: 'D', text: correctText, is_correct: false },
  ];
  // Place correct answer in a rotating slot for variety
  const slot = (question.length + category.length) % 4;
  const labels = ['A', 'B', 'C', 'D'];
  const texts = [...wrongs.slice(0, 3), correctText];
  // reorder so correct is at slot
  const reordered = [];
  let wi = 0;
  for (let i = 0; i < 4; i++) {
    if (i === slot) {
      reordered.push({ label: labels[i], text: correctText, is_correct: true });
    } else {
      reordered.push({ label: labels[i], text: texts[wi++], is_correct: false });
    }
  }
  // Fix: wrongs are first 3 of texts before correct was appended - rebuild cleanly
  const wrongPool = wrongs.slice(0, 3);
  const final = [];
  let w = 0;
  for (let i = 0; i < 4; i++) {
    if (i === slot) {
      final.push({ label: labels[i], text: correctText, is_correct: true });
    } else {
      final.push({ label: labels[i], text: wrongPool[w++], is_correct: false });
    }
  }
  return { profession, category, question, detailed_answer, multiple_choice_options: final };
}

function esc(s) {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function serialize(exportName, items) {
  const body = items
    .map((item) => {
      const opts = item.multiple_choice_options
        .map(
          (o) =>
            `      { label: '${o.label}', text: '${esc(o.text)}', is_correct: ${o.is_correct} },`
        )
        .join('\n');
      return `  {
    profession: '${esc(item.profession)}',
    category: '${esc(item.category)}',
    question: '${esc(item.question)}',
    detailed_answer: '${esc(item.detailed_answer)}',
    multiple_choice_options: [
${opts}
    ],
  }`;
    })
    .join(',\n');
  return `${HEADER}export const ${exportName}: QuestionBankItem[] = [
${body},
];
`;
}

function padTo100(profession, base, extras) {
  const all = [...base, ...extras];
  if (all.length < 100) {
    throw new Error(`${profession}: only ${all.length} questions, need ~100`);
  }
  return all.slice(0, 100);
}

// ---------- IT ----------
function buildIT() {
  const P = 'IT';
  const items = [
    q(P, 'Algorithms', 'What is the average-case time complexity of quicksort, and why can its worst case degrade to O(n²)?', 'Quicksort averages O(n log n) because each partition roughly halves the input and each level costs O(n). Worst case is O(n²) when partitions are highly unbalanced. Random pivots or median-of-three reduce that risk.', 'Average O(n log n), worst O(n²) from unbalanced partitions.', ['Always O(n log n).', 'Average O(n), worst O(n log n).', 'Average O(n²), worst O(n³).']),
    q(P, 'Algorithms', 'When would you prefer a hash table over a balanced BST for lookups?', 'Hash tables give expected O(1) average ops when order is not needed. Balanced BSTs give O(log n) with ordered traversal and range queries. Prefer hash maps for unordered dictionaries.', 'Prefer a hash table for unordered key-value access with expected O(1) lookups.', ['Prefer hash tables for range queries.', 'Prefer BST for average O(1) lookups.', 'They are always equivalent.']),
    q(P, 'Algorithms', 'How does Dijkstra differ from Bellman-Ford for single-source shortest paths?', 'Dijkstra is efficient for non-negative weights. Bellman-Ford handles negatives and detects negative cycles but is slower O(VE).', 'Dijkstra for non-negative weights; Bellman-Ford handles negatives and negative cycles.', ['Dijkstra supports negatives; Bellman-Ford does not.', 'Both always run in O(V+E).', 'Bellman-Ford only works on unweighted graphs.']),
    q(P, 'Algorithms', 'Explain time and space complexity of merge sort.', 'Merge sort is O(n log n) time in all cases by recursively splitting and merging. It needs O(n) auxiliary space for the merge buffers, unlike in-place heapsort.', 'O(n log n) time and O(n) extra space.', ['O(n) time, O(1) space.', 'O(n²) time, O(n) space.', 'O(n log n) time, O(1) space always.']),
    q(P, 'Algorithms', 'What is the difference between BFS and DFS?', 'BFS explores level by level using a queue and finds shortest paths in unweighted graphs. DFS goes deep via a stack/recursion and is useful for cycle detection, topological sort, and path existence.', 'BFS uses a queue for level-order; DFS uses a stack/recursion for depth-first exploration.', ['BFS uses a stack; DFS uses a queue.', 'They always visit nodes in the same order.', 'DFS guarantees shortest paths in unweighted graphs.']),
    q(P, 'Algorithms', 'When is dynamic programming preferable to plain recursion?', 'DP is preferable when overlapping subproblems and optimal substructure exist. Memoization or tabulation avoids recomputing the same states, turning exponential recursion into polynomial time.', 'When overlapping subproblems can be memoized or tabulated.', ['When every subproblem is unique.', 'Only for sorting problems.', 'When you need randomized algorithms.']),
    q(P, 'Algorithms', 'What does big-O notation describe?', 'Big-O describes an upper bound on how resource usage grows with input size in the asymptotic worst case (commonly), abstracting constants and lower-order terms.', 'An asymptotic upper bound on growth of time/space with input size.', ['Exact runtime in milliseconds.', 'Only best-case runtime.', 'Memory addresses used by the CPU.']),
    q(P, 'Algorithms', 'How do you detect a cycle in a linked list?', 'Floyd’s tortoise and hare: advance one pointer by 1 and another by 2; if they meet, a cycle exists. Alternatively track visited nodes with a set using O(n) space.', 'Use two pointers at different speeds or track visited nodes.', ['Sort the list first.', 'Only check the tail pointer once.', 'Convert to an array and binary search.']),
    q(P, 'Algorithms', 'What is a stable sorting algorithm?', 'A stable sort preserves the relative order of equal keys. Merge sort and insertion sort are typically stable; heapsort and quicksort are not unless specially implemented.', 'It preserves relative order of equal keys.', ['It always runs in O(n).', 'It uses no extra memory.', 'It only sorts integers.']),
    q(P, 'Algorithms', 'Explain the difference between greedy and DP approaches.', 'Greedy makes locally optimal choices hoping for a global optimum and needs a proof of correctness. DP considers many overlapping subproblems systematically when greedy fails.', 'Greedy takes local optima; DP systematically combines subproblem solutions.', ['They are identical algorithms.', 'DP never uses tables.', 'Greedy always beats DP.']),
    q(P, 'System Design', 'How would you design a URL shortener for high read traffic?', 'Persist short-code to URL mappings, generate unique codes, and cache hot lookups. Optimize the read path and handle analytics asynchronously.', 'Unique code generator, durable mapping store, and caching for read-heavy traffic.', ['Store URLs only in browser localStorage.', 'Never store the mapping.', 'Use DNS alone for every short link.']),
    q(P, 'System Design', 'What is the CAP theorem implication for a global key-value store?', 'Under partition you trade consistency vs availability. Global stores often use tunable or eventual consistency with quorums.', 'Under partition, trade consistency vs availability; often tunable/eventual consistency.', ['You can always have C, A, and P fully.', 'CAP only applies to single-node DBs.', 'Partition tolerance can be ignored.']),
    q(P, 'System Design', 'Why use a message queue between an API and email workers?', 'Queues decouple slow side effects, absorb spikes, enable retries, and scale workers independently of the web tier.', 'Decouple the API from slow delivery, buffer spikes, and retry asynchronously.', ['Force email on the HTTP thread.', 'Replace SMTP with browser polling.', 'Store emails forever instead of sending.']),
    q(P, 'System Design', 'How do you design rate limiting for a public API?', 'Use token bucket or sliding window counters in Redis keyed by user/IP, return 429 with Retry-After, and apply limits at the gateway. Choose limits by plan and endpoint cost.', 'Token bucket/sliding window in a shared store with 429 responses.', ['Disable logging under load.', 'Only rate-limit admin users.', 'Rely on client-side sleeps only.']),
    q(P, 'System Design', 'What is the role of a CDN in a web architecture?', 'A CDN caches static and sometimes dynamic content at edge locations closer to users, cutting latency and origin load, and providing DDoS absorption and TLS termination.', 'Cache content at edge PoPs to reduce latency and origin load.', ['Replace the database entirely.', 'Only compress images on the origin.', 'Store all user passwords.']),
    q(P, 'System Design', 'How would you shard a large relational database?', 'Choose a shard key with even distribution and query locality, route by key ranges or hashes, and plan for resharding and cross-shard joins carefully.', 'Pick a well-distributed shard key and route queries by hash or range.', ['Duplicate every table on one machine.', 'Shard randomly per query without a key.', 'Only use vertical scaling forever.']),
    q(P, 'System Design', 'Explain idempotency in API design.', 'Idempotent operations can be safely retried without changing the result beyond the first successful application. Use idempotency keys for POSTs that create resources.', 'Safe retries that do not duplicate side effects beyond the first success.', ['Every GET must mutate state.', 'POSTs are always idempotent by default.', 'It means responses are never cached.']),
    q(P, 'System Design', 'How do you design a news feed at scale?', 'Fan-out on write for active users or fan-out on read with ranking; cache timelines, use ranked retrieval, and precompute heavy graphs asynchronously.', 'Combine fan-out strategies, caching, and async ranking pipelines.', ['Load all posts with a full table scan each request.', 'Store the feed only in the browser.', 'Ignore ranking and pagination.']),
    q(P, 'System Design', 'What is eventual consistency?', 'Replicas may temporarily diverge after writes but converge if updates stop. Useful for availability and partition tolerance when strong consistency is too costly.', 'Replicas can lag temporarily but converge over time.', ['All replicas always identical at all times.', 'Data is never replicated.', 'Consistency is checked only at deploy time.']),
    q(P, 'System Design', 'How do load balancers improve reliability?', 'They distribute traffic across healthy instances, perform health checks, and enable rolling deploys. Failure of one instance does not take down the service.', 'Distribute traffic and remove unhealthy instances from rotation.', ['Store session secrets in cookies only.', 'Replace monitoring tools.', 'Eliminate the need for replicas.']),
    q(P, 'Backend', 'What is the difference between authentication and authorization?', 'Authentication verifies identity; authorization decides what that identity may do. Secure APIs authenticate first, then enforce policies.', 'AuthN verifies identity; AuthZ checks permissions.', ['AuthN checks permissions; AuthZ verifies identity.', 'They are the same step.', 'Authorization happens before login.']),
    q(P, 'Backend', 'When would you choose REST vs GraphQL?', 'REST is simple, cacheable, and resource-oriented. GraphQL fits clients that need flexible shaped queries and fewer round trips, at the cost of complexity and caching challenges.', 'REST for simple resources; GraphQL when clients need flexible query shapes.', ['GraphQL cannot fetch nested data.', 'REST never uses HTTP verbs.', 'They cannot coexist in one company.']),
    q(P, 'Backend', 'What are database transactions and ACID?', 'Transactions group operations into all-or-nothing units. ACID means Atomicity, Consistency, Isolation, Durability for reliable state changes.', 'ACID transactions make multi-step updates reliable and all-or-nothing.', ['Transactions only apply to caches.', 'ACID means Always Cached In Disk.', 'Isolation means no concurrent users.']),
    q(P, 'Backend', 'How do you prevent SQL injection?', 'Use parameterized queries/prepared statements, never concatenate untrusted input into SQL, validate input, and least-privilege DB accounts.', 'Parameterized queries and never concatenating untrusted SQL.', ['Disable HTTPS.', 'Trust all query strings.', 'Store passwords in plaintext to simplify checks.']),
    q(P, 'Backend', 'What is the N+1 query problem?', 'Code fetches a list then runs one query per item for related data, exploding query count. Fix with joins, batching, or dataloader patterns.', 'One query for a list plus one query per related item; fix with joins/batching.', ['Using too many indexes.', 'A single slow full-table scan only.', 'Too many WebSocket connections.']),
    q(P, 'Backend', 'Explain horizontal vs vertical scaling.', 'Vertical scaling adds CPU/RAM to one machine. Horizontal scaling adds more machines behind a load balancer and usually needs stateless services.', 'Vertical upgrades one box; horizontal adds more instances.', ['Horizontal always means bigger disks only.', 'Vertical means more microservices.', 'They are marketing terms with no difference.']),
    q(P, 'Backend', 'What is a JWT and what should you watch for?', 'JWTs are signed tokens carrying claims. Watch expiry, secure storage, revocation limits, algorithm confusion, and never put secrets in the payload.', 'Signed claim tokens; manage expiry, storage, and verification carefully.', ['Unencrypted passwords stored in cookies.', 'Database foreign keys.', 'Only used for file uploads.']),
    q(P, 'Backend', 'How do you design retries for external APIs?', 'Use exponential backoff with jitter, cap attempts, retry only on transient errors, and make operations idempotent to avoid duplicates.', 'Exponential backoff with jitter on transient failures and idempotent ops.', ['Retry infinitely with no delay.', 'Retry on every 400 validation error.', 'Never retry network timeouts.']),
    q(P, 'Backend', 'What is circuit breaking?', 'A circuit breaker stops calling a failing dependency after a threshold, fails fast, and probes recovery later—protecting the caller from cascading failures.', 'Stop calling a failing dependency temporarily to prevent cascades.', ['A way to encrypt TCP packets.', 'A database sharding strategy.', 'A CSS animation technique.']),
    q(P, 'Backend', 'Why prefer structured logging?', 'Structured logs (JSON fields) enable filtering, correlation IDs, metrics, and alerting. Plain text is harder to query at scale.', 'Machine-parseable fields for search, correlation, and alerting.', ['Logs should never include timestamps.', 'Only print to stdout without levels.', 'Avoid any request IDs.']),
    q(P, 'Frontend', 'What is the virtual DOM and why does React use it?', 'A virtual DOM is an in-memory UI tree. React diffs it against the previous tree to apply minimal DOM updates, improving predictability and often performance.', 'An in-memory UI representation used to compute minimal DOM updates.', ['A replacement for CSS.', 'A database cache.', 'A browser networking protocol.']),
    q(P, 'Frontend', 'Explain controlled vs uncontrolled inputs in React.', 'Controlled inputs take value from React state via value+onChange. Uncontrolled inputs use refs and the DOM as source of truth. Controlled gives tighter validation and sync.', 'Controlled: state-driven value; uncontrolled: DOM/ref-driven.', ['Uncontrolled means no HTML inputs.', 'Controlled inputs cannot validate.', 'They only apply to class components.']),
    q(P, 'Frontend', 'How does browser caching of static assets work?', 'Cache-Control and ETag/Last-Modified headers let browsers reuse assets. Fingerprinted filenames enable long-lived immutable caches with safe deploys.', 'HTTP cache headers and fingerprinted filenames for safe long-lived caching.', ['Browsers never cache JS.', 'Only cookies control asset caching.', 'Disable HTTPS to enable cache.']),
    q(P, 'Frontend', 'What causes layout thrashing?', 'Alternating reads and writes of layout-affecting properties forces repeated reflow. Batch DOM reads then writes, or use transform/opacity for animations.', 'Interleaved layout reads/writes forcing repeated reflows.', ['Too many CSS variables.', 'Using flexbox.', 'HTTPS overhead.']),
    q(P, 'Frontend', 'How do you secure data in the browser?', 'Assume XSS risk: sanitize/escape, use CSP, HttpOnly Secure cookies for sessions, avoid storing secrets in localStorage, and validate on the server.', 'CSP, escaping, HttpOnly cookies; never trust the client with secrets.', ['Store API keys in localStorage freely.', 'Disable CORS entirely.', 'Put admin passwords in JS bundles.']),
    q(P, 'Frontend', 'What is code splitting?', 'Loading JS in smaller chunks on demand (dynamic import/routes) so initial page load is faster. Pair with lazy routes and prefetching.', 'Split bundles so users download code when needed.', ['Deleting TypeScript types.', 'Minifying CSS only.', 'Inlining all images as base64 always.']),
    q(P, 'Frontend', 'Explain CORS briefly.', 'CORS is a browser mechanism controlling which origins can read responses from another origin using HTTP headers. Servers must explicitly allow cross-origin access.', 'Browser-enforced cross-origin access control via response headers.', ['A database replication mode.', 'A CSS layout algorithm.', 'A Linux permission bit.']),
    q(P, 'Frontend', 'What is accessibility (a11y) in UI?', 'Designing so people with disabilities can use the product: semantics, keyboard navigation, labels, contrast, and ARIA where needed.', 'Inclusive UI via semantics, keyboard support, labels, and contrast.', ['Only supporting the latest Chrome.', 'Removing all alt text.', 'Using color alone for all meaning is fine.']),
    q(P, 'Frontend', 'How do you prevent XSS in a SPA?', 'Escape/encode untrusted HTML, avoid dangerous APIs like innerHTML with user data, use frameworks’ default escaping, sanitize rich text, and set a strong CSP.', 'Escape untrusted HTML, sanitize rich text, and use CSP.', ['Disable CSP.', 'Trust all query params in innerHTML.', 'Turn off HTTPS.']),
    q(P, 'Frontend', 'What is the difference between SSR and CSR?', 'CSR renders in the browser after downloading JS; SSR renders HTML on the server for faster first paint and SEO, then hydrates. Many apps use hybrids.', 'CSR renders in browser; SSR sends HTML from server then hydrates.', ['SSR cannot use JavaScript.', 'CSR always ranks better for SEO.', 'They are identical.']),
    q(P, 'Databases', 'When would you choose SQL vs NoSQL?', 'SQL fits relational data, strong consistency, and complex queries. NoSQL fits flexible schemas, horizontal scale, and simple access patterns—choose based on data model and query needs.', 'SQL for relational/complex queries; NoSQL for flexible scale and simple access patterns.', ['NoSQL never persists data.', 'SQL cannot use indexes.', 'Always pick NoSQL for finance ledgers.']),
    q(P, 'Databases', 'What is an index and what is the tradeoff?', 'Indexes speed lookups/sorts/filters but add write overhead and storage. Over-indexing slows inserts/updates; under-indexing slows reads.', 'Faster reads with extra write cost and storage.', ['Indexes delete duplicate rows automatically.', 'Indexes remove the need for primary keys.', 'Indexes only work on NoSQL.']),
    q(P, 'Databases', 'Explain normalization vs denormalization.', 'Normalization reduces redundancy and update anomalies. Denormalization duplicates data for read performance. Balance based on write patterns and consistency needs.', 'Normalize to reduce redundancy; denormalize for read speed with duplication.', ['Normalization always maximizes duplication.', 'Denormalization removes all indexes.', 'They mean the same thing.']),
    q(P, 'Databases', 'What is a deadlock?', 'Two or more transactions wait on each other’s locks indefinitely. Engines detect and abort one; prevent with consistent lock ordering and short transactions.', 'Circular lock waits between transactions.', ['A disk that is full.', 'A missing foreign key.', 'A slow DNS lookup.']),
    q(P, 'Databases', 'How does MVCC help concurrency?', 'Multi-version concurrency control keeps row versions so readers do not block writers as much, enabling snapshot isolation patterns with controlled anomalies.', 'Readers see snapshots/versions instead of blocking writers as often.', ['It deletes old backups nightly.', 'It replaces all indexes with views.', 'It forces table locks on every SELECT.']),
    q(P, 'Databases', 'What is a covering index?', 'An index that includes all columns needed by a query so the engine can answer from the index alone without looking up the base table.', 'An index containing all columns a query needs.', ['An index that covers the whole disk.', 'A foreign key constraint.', 'A full database backup.']),
    q(P, 'Databases', 'Explain eventual vs strong consistency in replicated DBs.', 'Strong consistency means all clients see the same latest data after a write is acknowledged. Eventual consistency allows temporary replica lag for availability/latency.', 'Strong: same latest view after ack; eventual: temporary replica lag allowed.', ['Eventual consistency forbids replication.', 'Strong consistency means no primary key.', 'They only apply to CSV files.']),
    q(P, 'Databases', 'How do you migrate a schema with zero downtime?', 'Expand-contract: add new columns/tables compatible with old code, dual-write or backfill, switch reads, then remove old structures after deploy safety.', 'Expand-contract migrations with backfill and compatible deploys.', ['Drop columns in production mid-request.', 'Rewrite the DB vendor overnight without dual support.', 'Only migrate when the site is permanently offline.']),
    q(P, 'Databases', 'What is connection pooling?', 'A pool reuses DB connections across requests to avoid expensive connect/handshake overhead and to limit concurrent connections to the database.', 'Reuse a limited set of DB connections across requests.', ['Opening a new TCP connection per query without reuse.', 'Caching SQL text only in Redis.', 'Sharding by cookie.']),
    q(P, 'Databases', 'When are database transactions too long a problem?', 'Long transactions hold locks/versions longer, increase contention, raise deadlock risk, and bloat MVCC storage. Keep transactions short and move slow I/O outside.', 'They hold locks longer and increase contention and bloat.', ['They always improve throughput.', 'Postgres forbids short transactions.', 'Long transactions speed up indexes.']),
    q(P, 'DevOps', 'What is CI/CD?', 'Continuous Integration frequently merges and tests code; Continuous Delivery/Deployment automates releasing validated builds to environments safely.', 'Automate build/test and frequent safe releases.', ['Manual FTP of binaries only.', 'Only writing Dockerfiles without tests.', 'Disabling unit tests in main.']),
    q(P, 'DevOps', 'Why containerize applications?', 'Containers package app + dependencies for consistent environments, faster deploys, and denser packing than full VMs, with orchestration for scale.', 'Consistent portable runtime packaging for deploy and scale.', ['They replace the need for tests.', 'Containers are only for databases.', 'They eliminate networking.']),
    q(P, 'DevOps', 'What is infrastructure as code?', 'Define infra in versioned config (Terraform/CloudFormation) for repeatable, reviewable environments instead of click-ops.', 'Versioned, reviewable definitions of infrastructure.', ['SSHing to edit servers with no history.', 'Only documenting servers in slides.', 'Storing secrets in public repos.']),
    q(P, 'DevOps', 'How do blue-green deployments reduce risk?', 'Run two environments; switch traffic to the new one after validation, enabling quick rollback by switching back.', 'Two parallel environments with traffic switch and fast rollback.', ['Deploying directly to prod with no standby.', 'Deleting the old version before testing.', 'Only using canaries without any rollback.']),
    q(P, 'DevOps', 'What should you monitor in production?', 'Latency, traffic, errors, saturation (golden signals), plus business KPIs, dependency health, and saturation of CPU/memory/disk/queues.', 'Golden signals plus dependency and resource saturation.', ['Only CPU on developer laptops.', 'Nothing if uptime looks fine.', 'Only marketing page views.']),
    q(P, 'DevOps', 'Explain the purpose of health checks.', 'Liveness/readiness probes tell orchestrators when to restart or remove instances from load balancing so traffic only hits ready pods.', 'Signal when instances should receive traffic or be restarted.', ['Encrypt disks.', 'Compile TypeScript.', 'Replace logging.']),
    q(P, 'DevOps', 'What is the principle of least privilege for cloud IAM?', 'Grant only the permissions required for a role/task, prefer short-lived credentials, and avoid long-lived root keys.', 'Grant minimal required permissions and prefer short-lived creds.', ['Give all services admin for convenience.', 'Share one access key across teams.', 'Disable MFA on root.']),
    q(P, 'DevOps', 'How does Kubernetes help run services?', 'It schedules containers, restarts failures, load-balances, scales replicas, and manages rollouts via declarative desired state.', 'Declarative container orchestration: schedule, heal, scale, roll out.', ['It replaces application code.', 'It is only a database.', 'It removes the need for networking.']),
    q(P, 'DevOps', 'What is a runbook?', 'A documented procedure for diagnosing and resolving incidents so on-call engineers can respond consistently under pressure.', 'Step-by-step incident response documentation.', ['A marketing launch plan.', 'A CSS stylesheet.', 'An ORM migration file.']),
    q(P, 'DevOps', 'Why separate build artifacts from config/secrets?', 'Images/artifacts stay immutable across envs; config and secrets vary. This enables promotion of the same build with safer secret handling.', 'Promote immutable builds; inject env-specific config/secrets separately.', ['Bake production passwords into every image.', 'Commit .env with secrets to git.', 'Rebuild differently per env with no promotion path.']),
    q(P, 'Security', 'What is the OWASP Top 10 used for?', 'It highlights the most critical web application security risks to guide secure design, testing, and remediation priorities.', 'A prioritized list of critical web app security risks.', ['A CSS framework.', 'A database vendor ranking.', 'A cloud pricing sheet.']),
    q(P, 'Security', 'How should passwords be stored?', 'Store salted slow hashes (bcrypt/argon2/scrypt), never plaintext or reversible encryption for passwords, and enforce breached-password checks where possible.', 'Salted slow hashes like bcrypt/argon2, never plaintext.', ['Plaintext for support convenience.', 'MD5 without salt.', 'Encrypt with a client-side only key.']),
    q(P, 'Security', 'What is CSRF and how do you mitigate it?', 'Cross-site request forgery tricks a logged-in browser into unwanted actions. Mitigate with anti-CSRF tokens, SameSite cookies, and careful CORS.', 'Forged cross-site state-changing requests; use tokens and SameSite cookies.', ['SQL injection via JSON.', 'DNS cache poisoning only.', 'A type of XSS in localStorage.']),
    q(P, 'Security', 'Explain defense in depth.', 'Multiple independent security layers—network, identity, app, data—so one failure does not fully compromise the system.', 'Layered controls so one breach does not equal total compromise.', ['Relying on a single firewall rule.', 'Security only at the UI.', 'Skipping auth for internal tools.']),
    q(P, 'Security', 'What is the purpose of TLS?', 'TLS encrypts data in transit, authenticates the server (and optionally client), and protects integrity against tampering on the network.', 'Encrypt and authenticate traffic in transit.', ['Compress images on disk.', 'Hash passwords.', 'Shard databases.']),
    q(P, 'Security', 'How do you handle secrets in applications?', 'Use a secrets manager, inject at runtime, rotate regularly, never commit secrets, and audit access.', 'Secrets manager, runtime injection, rotation, no git commits.', ['Hardcode in source.', 'Email secrets in plaintext.', 'Put secrets in public S3.']),
    q(P, 'Security', 'What is privilege escalation?', 'Gaining higher permissions than intended via bugs or misconfig. Prevent with least privilege, patching, and separating admin paths.', 'Obtaining higher access than authorized.', ['Upgrading npm packages.', 'Vertical scaling a VM.', 'Adding a CDN.']),
    q(P, 'Security', 'Why validate input on the server even if the client validates?', 'Clients can be bypassed. Server validation is the security boundary; client validation is UX.', 'Clients are untrusted; server is the security boundary.', ['Server validation is optional if UI has forms.', 'Browsers enforce all business rules.', 'APIs should trust mobile apps fully.']),
    q(P, 'Security', 'What is a security incident response plan?', 'Defined roles, severity levels, communication, containment, eradication, recovery, and postmortems for handling breaches quickly and consistently.', 'Prepared process for detecting, containing, and learning from breaches.', ['A marketing FAQ.', 'Only a legal disclaimer.', 'A database index strategy.']),
    q(P, 'Security', 'How does OAuth 2.0 authorization code flow protect SPAs/apps?', 'The app gets an auth code via redirect then exchanges it at the token endpoint (preferably with PKCE), keeping tokens out of the URL long-term and reducing interception risk.', 'Auth code + token exchange (often with PKCE) instead of exposing tokens in URLs.', ['Sending passwords to every API.', 'Embedding refresh tokens in HTML.', 'Disabling HTTPS redirects.']),
    q(P, 'Behavioral', 'Tell me about a production incident you owned end to end.', 'Describe detection, impact assessment, mitigation, root cause, fix, and prevention. Emphasize communication and measurable outcomes.', 'Cover detection, mitigation, root cause, fix, and prevention with clear impact.', ['Blame a teammate without specifics.', 'Say you never had incidents.', 'Only discuss unrelated school projects.']),
    q(P, 'Behavioral', 'How do you handle disagreement on a technical approach?', 'Seek shared goals and data, prototype or spike when useful, document tradeoffs, and escalate with options—not egos.', 'Align on goals, compare tradeoffs with data, and decide transparently.', ['Always insist your way wins.', 'Avoid the discussion.', 'Change requirements secretly.']),
    q(P, 'Behavioral', 'Describe a time you improved system performance.', 'State baseline metrics, hypothesis, change, validation, and lasting monitoring. Quantify latency/cost/error improvements.', 'Baseline, change, measure, and sustain performance gains with metrics.', ['Say you rewrote everything without numbers.', 'Ignore regressions.', 'Optimize without measuring.']),
    q(P, 'Behavioral', 'How do you prioritize tech debt vs features?', 'Balance customer value and risk: quantify debt cost, schedule strategic paydown, and avoid blocking critical reliability work.', 'Weigh risk and customer value; schedule debt strategically alongside features.', ['Never pay debt.', 'Only do debt forever.', 'Let leadership guess without data.']),
    q(P, 'Behavioral', 'How do you onboard onto an unfamiliar codebase?', 'Read architecture docs, run the app, trace critical paths, write a small fix, ask targeted questions, and document discoveries.', 'Run it, map critical paths, make a small change, and document learning.', ['Rewrite it immediately.', 'Avoid asking questions.', 'Only read one file.']),
    q(P, 'Behavioral', 'Give an example of mentoring a peer.', 'Share a concrete coaching loop: goal, guidance, feedback, and outcome for their growth and team delivery.', 'Specific coaching with goals, feedback, and measurable growth.', ['Say mentoring is not your job.', 'Take credit for their work.', 'Only criticize publicly.']),
    q(P, 'Behavioral', 'How do you communicate status on a delayed project?', 'Raise early with options, new dates, risks, and asks. Avoid surprise misses; propose scope cuts or parallelization.', 'Early transparency with options, risks, and revised plan.', ['Hide delays until the deadline.', 'Promise without a plan.', 'Blame silently.']),
    q(P, 'Behavioral', 'Describe working with a difficult cross-team dependency.', 'Clarify ownership, SLAs, shared milestones, written interfaces, and escalation paths while staying respectful.', 'Clarify ownership, interfaces, milestones, and escalate constructively.', ['Escalate personally first.', 'Ignore the dependency.', 'Bypass process secretly every time.']),
    q(P, 'Behavioral', 'What do you do when requirements are ambiguous?', 'Ask clarifying questions, propose assumptions in writing, deliver a thin slice, and iterate with stakeholders.', 'Clarify assumptions in writing and iterate with thin slices.', ['Build the largest possible version first.', 'Guess silently for months.', 'Refuse to start.']),
    q(P, 'Behavioral', 'How do you ensure code quality on a fast-moving team?', 'Automate tests/linters/CI, keep PRs reviewable, define standards, and protect critical paths with stronger review and monitoring.', 'Automate quality gates and keep reviews focused on risk.', ['Skip tests to go faster always.', 'Ban all refactors.', 'Only review after production outages.']),
    q(P, 'Networking', 'What happens when you type a URL in a browser?', 'DNS resolves the host, TCP/TLS connects, HTTP request/response follows, then the browser parses, fetches subresources, and renders.', 'DNS, TCP/TLS, HTTP, then parse/fetch/render.', ['Only a single UDP packet forever.', 'The DB is queried from the browser directly.', 'No TLS is involved on HTTPS sites.']),
    q(P, 'Networking', 'Difference between TCP and UDP?', 'TCP is reliable, ordered, connection-oriented. UDP is connectionless and unreliable but lower overhead—used for latency-sensitive media and DNS.', 'TCP reliable/ordered; UDP lightweight/unreliable.', ['UDP guarantees delivery order.', 'TCP never retransmits.', 'They use different IP versions only.']),
    q(P, 'Networking', 'What is DNS?', 'Domain Name System maps human-readable names to IPs via a hierarchical, cached lookup process.', 'Hierarchical name-to-IP resolution with caching.', ['A password hashing algorithm.', 'A CSS selector engine.', 'A load balancer algorithm only.']),
    q(P, 'Networking', 'Explain HTTP/2 benefits vs HTTP/1.1.', 'HTTP/2 multiplexes streams over one connection, reducing head-of-line blocking at the HTTP layer and improving efficiency with header compression.', 'Multiplexing and header compression over fewer connections.', ['Removes TLS entirely.', 'Makes UDP mandatory.', 'Eliminates cookies.']),
    q(P, 'Networking', 'What is a reverse proxy?', 'A reverse proxy sits in front of servers, terminating client connections, routing, TLS, caching, and shielding origins.', 'Front-door proxy for routing, TLS, and protecting origin servers.', ['A client-side service worker only.', 'A database replica.', 'An email protocol.']),
    q(P, 'Networking', 'How does HTTPS certificate validation work?', 'The client verifies the cert chain to a trusted CA, checks hostname and validity period, then completes TLS handshake for encrypted communication.', 'Validate cert chain, hostname, and expiry during TLS handshake.', ['The browser skips CA checks for speed.', 'Certificates encrypt the database at rest.', 'Self-signed is always trusted by default.']),
    q(P, 'Networking', 'What is WebSocket used for?', 'Full-duplex persistent connections for real-time updates like chat, collaboration, and live dashboards, after an HTTP upgrade.', 'Persistent bidirectional real-time channels after HTTP upgrade.', ['Only file downloads.', 'Replacing SQL.', 'DNS resolution.']),
    q(P, 'Networking', 'Explain the difference between latency and bandwidth.', 'Latency is delay for a bit/message to travel; bandwidth is throughput capacity. High bandwidth does not fix high latency apps alone.', 'Latency is delay; bandwidth is throughput capacity.', ['They are the same metric.', 'Bandwidth measures round-trip only.', 'Latency measures disk size.']),
    q(P, 'Networking', 'What is NAT?', 'Network Address Translation maps private IPs to public ones, allowing many devices to share addresses and complicating inbound connections.', 'Maps private IPs to shared public addresses.', ['A new TLS version.', 'A React hook.', 'A sorting algorithm.']),
    q(P, 'Networking', 'How do you debug intermittent network timeouts?', 'Check DNS, TLS, connection pools, load balancer idle timeouts, MTU/path issues, retries, and dependency latency percentiles with tracing.', 'Use tracing and check DNS/TLS/pools/timeouts/dependency tails.', ['Only restart the laptop once.', 'Ignore p99 and watch averages only.', 'Disable all logging.']),
    q(P, 'Testing', 'What is the test pyramid?', 'Prefer many fast unit tests, fewer integration tests, and few end-to-end tests for balance of speed and confidence.', 'Many unit, fewer integration, few E2E tests.', ['Only E2E tests.', 'No unit tests.', 'Manual testing only.']),
    q(P, 'Testing', 'Difference between mocks and stubs?', 'Stubs provide canned answers; mocks also verify interactions/expectations. Prefer fakes that stay simple and avoid over-mocking.', 'Stubs return canned data; mocks assert interactions.', ['They are identical always.', 'Mocks replace production DBs permanently.', 'Stubs only work in browsers.']),
    q(P, 'Testing', 'What makes a good unit test?', 'Fast, deterministic, isolated, readable, and tests behavior not implementation details. Failures should clearly indicate regressions.', 'Fast, deterministic tests of behavior with clear failures.', ['Depending on production network.', 'Sleeping for 30s randomly.', 'Asserting private internals only.']),
    q(P, 'Testing', 'How do you test asynchronous code?', 'Use async-aware assertions, fake timers when appropriate, and avoid racey sleeps. Wait on conditions or promises explicitly.', 'Await conditions/promises; avoid flaky sleeps.', ['Add fixed 10s sleeps everywhere.', 'Never test async paths.', 'Only test in production.']),
    q(P, 'Testing', 'What is contract testing?', 'Verifies that provider and consumer agree on API shapes/behavior, catching breaking changes early between services.', 'Ensure provider/consumer API agreement across services.', ['UI visual regression only.', 'Load testing exclusively.', 'Encrypting test data.']),
    q(P, 'Testing', 'Why are flaky tests harmful?', 'They erode trust in CI, cause ignored failures, and hide real bugs. Quarantine and fix root causes like races and shared state.', 'They destroy CI trust and hide real regressions.', ['They speed up deploys.', 'They improve coverage automatically.', 'They are preferred over stable tests.']),
    q(P, 'Testing', 'How do you approach testing a legacy module?', 'Characterize with characterization tests, add seams, cover critical paths first, then refactor safely behind the suite.', 'Add characterization tests around critical paths before refactoring.', ['Rewrite with zero tests.', 'Delete the module silently.', 'Only test CSS.']),
    q(P, 'Testing', 'What is mutation testing?', 'Intentionally mutating code to see if tests fail; surviving mutants indicate weak tests.', 'Change code slightly to check whether tests catch the change.', ['Randomizing production traffic.', 'Mutating DNS records.', 'A type of XSS.']),
    q(P, 'Testing', 'When is end-to-end testing most valuable?', 'For critical user journeys spanning UI and backend where integration risk is high—kept few, stable, and high-signal.', 'Few critical cross-system user journeys.', ['Replacing all unit tests.', 'Testing every CSS pixel nightly only.', 'Skipping CI entirely.']),
    q(P, 'Testing', 'How should you test authorization rules?', 'Explicitly test allowed and denied cases per role/resource, including vertical and horizontal privilege checks, automated in CI.', 'Assert allow/deny matrices for roles and resources.', ['Only test the happy path as admin.', 'Rely on UI hiding buttons alone.', 'Skip auth tests for APIs.']),
  ];
  if (items.length !== 100) throw new Error(`IT count ${items.length}`);
  return items;
}

// Continue in next part of script - other professions
export { q, padTo100, serialize, HEADER, dataDir, buildIT };
