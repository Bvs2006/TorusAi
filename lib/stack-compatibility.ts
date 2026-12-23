import { getToolById, type TechTool, type ToolCategory } from '@/lib/tools-data';

export type CompatStatus = 'ok' | 'warn' | 'error';

export interface CompatIssue {
  id: string;
  severity: 'warn' | 'error';
  nodeIds: string[];
  categories: ToolCategory[];
  message: string;
  suggestion?: string;
  fixTool?: { category: ToolCategory; toolId: string; label: string };
}

export interface CompatReport {
  overall: CompatStatus;
  score: number; // 0-100
  issues: CompatIssue[];
  nodeStatus: Record<string, { status: CompatStatus; reasons: string[] }>;
}

/**
 * Evaluates a set of active nodes (id + toolId) for vibe-coder stack compatibility.
 * Pure client-side rule engine so feedback is instantaneous when swapping tools.
 */
export function evaluateStackCompatibility(
  nodes: { id: string; toolId: string; category: string }[]
): CompatReport {
  const byCategory = new Map<string, { id: string; toolId: string }[]>();
  const toolIds = new Set<string>();

  for (const node of nodes) {
    toolIds.add(node.toolId);
    const list = byCategory.get(node.category) || [];
    list.push({ id: node.id, toolId: node.toolId });
    byCategory.set(node.category, list);
  }

  const getIds = (cat: string) => (byCategory.get(cat) || []).map((n) => n.id);
  const firstTool = (cat: string) => (byCategory.get(cat) || [])[0]?.toolId;

  const fe = firstTool('frontend');
  const be = firstTool('backend');
  const db = firstTool('database');
  const auth = firstTool('auth');
  const deploy = firstTool('deployment');
  const storage = firstTool('storage');

  const issues: CompatIssue[] = [];

  // Next.js API routes require Next.js frontend
  if (be === 'nextapi' && fe && fe !== 'nextjs') {
    issues.push({
      id: 'nextapi-needs-nextjs',
      severity: 'error',
      nodeIds: [...getIds('backend'), ...getIds('frontend')],
      categories: ['backend', 'frontend'],
      message: 'Next.js API Routes only work inside a Next.js frontend.',
      suggestion: 'Switch backend to Node.js/Express, Hono, or FastAPI — or switch frontend to Next.js.',
      fixTool: { category: 'backend', toolId: 'hono', label: 'Use Hono API' },
    });
  }

  // Vercel + Python/Go backend heads-up
  if ((be === 'python' || be === 'go' || be === 'node') && deploy === 'vercel') {
    issues.push({
      id: 'separate-backend-vercel',
      severity: 'warn',
      nodeIds: [...getIds('backend'), ...getIds('deployment')],
      categories: ['backend', 'deployment'],
      message: 'Standalone Express/FastAPI/Go servers are better hosted on Railway or Render (Vercel is optimized for Next.js).',
      suggestion: 'Keep Vercel for frontend and deploy your API on Railway/Render, or use Next.js API Routes.',
      fixTool: { category: 'deployment', toolId: 'railway', label: 'Switch to Railway' },
    });
  }

  // Supabase Auth without Supabase DB
  if (auth === 'supabase-auth' && db && db !== 'supabase') {
    issues.push({
      id: 'supabase-auth-mismatch',
      severity: 'warn',
      nodeIds: [...getIds('auth'), ...getIds('database')],
      categories: ['auth', 'database'],
      message: 'Supabase Auth works best paired with Supabase Postgres (RLS). With another DB you will need to sync user IDs manually.',
      suggestion: 'Use Clerk or Better Auth for standalone databases like Neon, Turso, or MongoDB.',
      fixTool: { category: 'auth', toolId: 'clerk', label: 'Use Clerk' },
    });
  }

  // Firebase Auth + SQL/external DB
  if (auth === 'firebase-auth' && db && db !== 'firebase-db') {
    issues.push({
      id: 'firebase-auth-external-db',
      severity: 'warn',
      nodeIds: [...getIds('auth'), ...getIds('database')],
      categories: ['auth', 'database'],
      message: 'Firebase Auth + external DB requires verifying Firebase ID tokens on your API server before querying.',
      suggestion: 'Keep it if you prefer Firebase Auth, or switch to Clerk/Better Auth for easier SQL integration.',
      fixTool: { category: 'auth', toolId: 'clerk', label: 'Use Clerk' },
    });
  }

  // UploadThing requires Next.js/React
  if (storage === 'uploadthing' && fe && fe !== 'nextjs' && fe !== 'react') {
    issues.push({
      id: 'uploadthing-non-react',
      severity: 'warn',
      nodeIds: [...getIds('storage'), ...getIds('frontend')],
      categories: ['storage', 'frontend'],
      message: 'UploadThing shines on Next.js/React. For Flutter/mobile or Vue, Cloudflare R2 is more flexible.',
      fixTool: { category: 'storage', toolId: 'r2', label: 'Use Cloudflare R2' },
    });
  }

  // Convex + separate SQL/NoSQL DB might be redundant
  if (db === 'convex' && (be === 'python' || be === 'go')) {
    issues.push({
      id: 'convex-separate-backend',
      severity: 'warn',
      nodeIds: [...getIds('database'), ...getIds('backend')],
      categories: ['database', 'backend'],
      message: 'Convex already includes a TypeScript backend runtime — you may not need a separate Python/Go server.',
      suggestion: 'Use Next.js API Routes alongside Convex unless you have dedicated ML workloads.',
    });
  }

  // Mobile frontend with NextAuth
  if ((fe === 'flutter' || fe === 'reactnative') && auth === 'nextauth') {
    issues.push({
      id: 'mobile-nextauth',
      severity: 'error',
      nodeIds: [...getIds('frontend'), ...getIds('auth')],
      categories: ['frontend', 'auth'],
      message: 'Auth.js (NextAuth) relies on web cookies and is awkward to configure for native mobile apps.',
      suggestion: 'Switch to Clerk, Supabase Auth, or Firebase Auth for clean mobile token support.',
      fixTool: { category: 'auth', toolId: 'firebase-auth', label: 'Use Firebase Auth' },
    });
  }

  // Better Auth with Firestore
  if (auth === 'better-auth' && db === 'firebase-db') {
    issues.push({
      id: 'better-auth-firestore',
      severity: 'warn',
      nodeIds: [...getIds('auth'), ...getIds('database')],
      categories: ['auth', 'database'],
      message: 'Better Auth is designed for SQL/Mongo adapters — pairing it with Firestore requires extra adapter glue.',
      suggestion: 'Switch to Firebase Auth or move the database to Neon Postgres.',
      fixTool: { category: 'database', toolId: 'neon', label: 'Use Neon Postgres' },
    });
  }

  // Netlify + Next.js API heavy usage hint (mild warning only if no issue)
  if (fe === 'nextjs' && deploy === 'cloudflare') {
    issues.push({
      id: 'nextjs-cloudflare-edge',
      severity: 'warn',
      nodeIds: [...getIds('frontend'), ...getIds('deployment')],
      categories: ['frontend', 'deployment'],
      message: 'Next.js on Cloudflare Workers requires the OpenNext adapter and Edge-compatible libraries.',
      suggestion: 'Vercel is zero-config for Next.js if you want the fastest setup.',
      fixTool: { category: 'deployment', toolId: 'vercel', label: 'Use Vercel' },
    });
  }

  const nodeStatus: Record<string, { status: CompatStatus; reasons: string[] }> = {};
  for (const node of nodes) {
    nodeStatus[node.id] = { status: 'ok', reasons: [] };
  }

  let penalty = 0;
  for (const issue of issues) {
    penalty += issue.severity === 'error' ? 28 : 10;
    for (const id of issue.nodeIds) {
      if (!nodeStatus[id]) continue;
      nodeStatus[id].reasons.push(issue.message);
      if (issue.severity === 'error') {
        nodeStatus[id].status = 'error';
      } else if (nodeStatus[id].status === 'ok') {
        nodeStatus[id].status = 'warn';
      }
    }
  }

  const score = Math.max(20, Math.min(100, 100 - penalty));
  const overall: CompatStatus = issues.some((i) => i.severity === 'error')
    ? 'error'
    : issues.length > 0
    ? 'warn'
    : 'ok';

  return { overall, score, issues, nodeStatus };
}

export function estimateMonthlyCost(tools: TechTool[]): {
  mvpUsd: number;
  label: string;
  paidTools: TechTool[];
} {
  const paidTools = tools.filter((t) => (t.estimatedMonthlyUsd || 0) > 0);
  const mvpUsd = tools.reduce((sum, t) => sum + (t.estimatedMonthlyUsd || 0), 0);
  const label = mvpUsd === 0 ? '$0/mo (free tiers)' : `~$${mvpUsd}/mo est.`;
  return { mvpUsd, label, paidTools };
}

export function generateEnvTemplate(tools: TechTool[]): string {
  const lines: string[] = [
    '# Auto-generated by Torus AI Architecture Canvas',
    '# Never commit real keys to Git. Copy to .env.local',
    '',
  ];
  const seen = new Set<string>();
  for (const tool of tools) {
    const vars = tool.envVars || [];
    if (!vars.length) continue;
    lines.push(`# ${tool.name} (${tool.category})`);
    for (const key of vars) {
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(`${key}=`);
    }
    lines.push('');
  }
  return lines.join('\n').trim() + '\n';
}

export function generateCursorRules(
  projectName: string,
  idea: string,
  tools: TechTool[],
  compatIssues: CompatIssue[]
): string {
  const stackLines = tools.map(
    (t) => `- **${t.category.toUpperCase()}**: ${t.name}${t.aiRecommended ? ` (${t.aiRecommended})` : ''} — ${t.whyThisTool || ''}`
  );
  const envKeys = Array.from(new Set(tools.flatMap((t) => t.envVars || [])));
  const warnings = compatIssues.map((i) => `- [${i.severity.toUpperCase()}] ${i.message}`);

  return [
    `# ${projectName} — Architecture & AI Coding Rules`,
    '',
    `## Project Goal`,
    idea || 'Build a clean, shippable MVP.',
    '',
    '## Approved Tech Stack (DO NOT swap without asking)',
    ...stackLines,
    '',
    '## Rules for AI Coding Agents',
    '1. Always use TypeScript and keep secrets strictly server-side (never prefix private keys with `NEXT_PUBLIC_` or `VITE_`).',
    '2. Validate every API route payload and protect private routes with the configured auth layer.',
    '3. Keep components modular, responsive, and include loading + error states.',
    '4. Reuse the existing stack tools listed above instead of introducing duplicate libraries.',
    ...(envKeys.length ? ['', '## Required Environment Variables', ...envKeys.map((k) => `- \`${k}\``)] : []),
    ...(warnings.length ? ['', '## Compatibility Notes to Handle', ...warnings] : []),
    '',
  ].join('\n');
}

export function generateArchitectureMarkdown(
  projectName: string,
  idea: string,
  tools: TechTool[],
  features: any[],
  compat: CompatReport
): string {
  const cost = estimateMonthlyCost(tools);
  const rows = tools.map(
    (t) =>
      `| ${t.category} | ${t.name} | ${t.costPerMonth || '$0'} | ${t.difficulty || 'beginner'} | ${(t.aiDevTools || []).join(', ') || 'Cursor'} |`
  );
  const featLines = features.slice(0, 20).map((f) => `- **${f.name}** — ${f.description || 'Core feature'}`);

  return [
    `# ${projectName} — System Architecture`,
    '',
    `> ${idea || 'Generated with Torus AI'}`,
    '',
    `- **Estimated MVP Cost:** ${cost.label}`,
    `- **Compatibility Score:** ${compat.score}/100`,
    '',
    '## Stack Map',
    '| Layer | Tool | Cost | Difficulty | Recommended AI Dev Tools |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...rows,
    '',
    '## Environment Variables',
    '```env',
    generateEnvTemplate(tools).trim(),
    '```',
    ...(featLines.length ? ['', '## Features', ...featLines] : []),
    ...(compat.issues.length
      ? ['', '## Warnings & Trade-offs', ...compat.issues.map((i) => `- **${i.severity.toUpperCase()}**: ${i.message}`)]
      : []),
    '',
  ].join('\n');
}

export function generateNodePrompt(
  projectName: string,
  idea: string,
  tool: TechTool,
  allTools: TechTool[]
): string {
  const otherStack = allTools
    .filter((t) => t.id !== tool.id)
    .map((t) => `${t.category}: ${t.name}`)
    .join(', ');

  return [
    `You are building the **${tool.category}** layer for "${projectName}".`,
    `Project idea: ${idea || 'Full-stack web application'}.`,
    `Selected tool: **${tool.name}** (${tool.aiRecommended || tool.name}).`,
    otherStack ? `Rest of the stack: ${otherStack}.` : '',
    '',
    `Please implement:`,
    `1. Minimal, production-ready setup for ${tool.name} following current best practices.`,
    tool.setupHint ? `2. Note: ${tool.setupHint}` : `2. Clean helper module inside \`lib/\` or the standard framework location.`,
    tool.envVars?.length
      ? `3. Read required environment variables safely: ${tool.envVars.join(', ')} (update \`.env.example\`, never hardcode keys).`
      : `3. Include safe configuration and error handling.`,
    `4. Add a quick smoke test / verification step so I can confirm it works locally.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Deduplicates generated features with near-identical names (e.g. two "User Authentication" rows).
 */
export function deduplicateFeatures<T extends { name?: string; description?: string; priority?: string }>(
  features: T[]
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const feat of features) {
    const raw = (feat.name || '').toLowerCase().trim();
    const key = raw.replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|and|for|with|api|real time|realtime)\b/g, '').replace(/\s+/g, ' ').trim();
    if (!key) continue;
    if (seen.has(key) || seen.has(raw)) continue;
    seen.add(key);
    seen.add(raw);
    result.push(feat);
  }
  return result;
}

/**
 * Guess which stack categories a feature touches so clicking a feature highlights its nodes on the canvas.
 */
export function inferFeatureCategories(feature: { name?: string; description?: string }): ToolCategory[] {
  const text = `${feature.name || ''} ${feature.description || ''}`.toLowerCase();
  const cats = new Set<ToolCategory>(['frontend', 'backend', 'database']);

  if (/auth|login|sign\s?up|sign\s?in|password|oauth|session|role|permission|user/.test(text)) {
    cats.add('auth');
  }
  if (/ai|llm|gpt|gemini|claude|prompt|chat|diagnos|summar|smart|recommend|agent|vector|embed/.test(text)) {
    cats.add('ai');
  }
  if (/upload|image|file|media|avatar|pdf|export|attachment|video/.test(text)) {
    cats.add('storage');
  }
  if (/alert|email|notif|webhook|invite|report|digest/.test(text)) {
    cats.add('email');
    cats.add('monitoring');
  }
  if (/pay|billing|subscri|stripe|checkout|plan|pricing|invoice/.test(text)) {
    cats.add('payments');
  }
  if (/error|log|trace|metric|telemetry|monitor|uptime|alert|crash/.test(text)) {
    cats.add('monitoring');
  }
  if (/analytic|funnel|dashboard|chart|heatmap|track|event|metric/.test(text)) {
    cats.add('analytics');
  }
  if (/deploy|ci\/cd|hosting|pipeline|preview|vercel|docker/.test(text)) {
    cats.add('deployment');
  }

  return Array.from(cats);
}

export function getSuggestedAlternative(tool: TechTool): TechTool | undefined {
  if (!tool.alternative) return undefined;
  return getToolById(tool.alternative.toLowerCase());
}
