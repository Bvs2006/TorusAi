import type { Edge, Node } from 'reactflow';
import {
  findToolByName,
  getCategoryMeta,
  getToolById,
  getToolsByCategory,
  type TechTool,
  type ToolCategory,
} from '@/lib/tools-data';
import type { ArchitectureGraphState } from '@/types';

export interface StackNodeData {
  nodeId: string;
  tool: TechTool;
  category: ToolCategory;
  reason?: string;
  compatStatus: 'ok' | 'warn' | 'error';
  compatReasons: string[];
  highlighted?: boolean;
  dimmed?: boolean;
  aiDevTools: string[];
  isValid: boolean;
}

const DEFAULT_POSITIONS: Record<ToolCategory, { x: number; y: number }> = {
  frontend: { x: 40, y: 170 },
  auth: { x: 320, y: 40 },
  backend: { x: 320, y: 200 },
  email: { x: 320, y: 370 },
  payments: { x: 320, y: 500 },
  database: { x: 620, y: 40 },
  ai: { x: 620, y: 200 },
  storage: { x: 620, y: 370 },
  analytics: { x: 620, y: 500 },
  deployment: { x: 920, y: 120 },
  cdn: { x: 920, y: 280 },
  monitoring: { x: 920, y: 430 },
};

const CORE_DEFAULTS: Record<string, string> = {
  frontend: 'nextjs',
  auth: 'clerk',
  backend: 'nextapi',
  database: 'neon',
  ai: 'gemini',
  deployment: 'vercel',
};

const DEFAULT_EDGE_DEFS: { source: ToolCategory; target: ToolCategory; label: string }[] = [
  { source: 'frontend', target: 'auth', label: 'login / session' },
  { source: 'frontend', target: 'backend', label: 'REST / RPC' },
  { source: 'backend', target: 'database', label: 'read / write' },
  { source: 'backend', target: 'ai', label: 'LLM prompt' },
  { source: 'backend', target: 'storage', label: 'upload files' },
  { source: 'backend', target: 'email', label: 'send alerts' },
  { source: 'backend', target: 'payments', label: 'checkout / webhook' },
  { source: 'frontend', target: 'analytics', label: 'track events' },
  { source: 'database', target: 'deployment', label: 'env secrets' },
  { source: 'backend', target: 'deployment', label: 'hosted on' },
  { source: 'deployment', target: 'cdn', label: 'edge cache' },
  { source: 'backend', target: 'monitoring', label: 'errors / traces' },
];

export function resolveToolForCategory(category: ToolCategory, stackItem?: { id?: string; name?: string }): TechTool {
  if (stackItem?.id) {
    const exact = getToolById(stackItem.id);
    if (exact) return exact;
  }
  if (stackItem?.name) {
    const matched = findToolByName(stackItem.name, category);
    if (matched) return matched;
  }
  const fallbackId = CORE_DEFAULTS[category];
  if (fallbackId) {
    const found = getToolById(fallbackId);
    if (found) return found;
  }
  return getToolsByCategory(category)[0];
}

export function buildDefaultEdges(nodes: { id: string; category: string }[]): Edge[] {
  const byCategory = new Map<string, string>();
  for (const n of nodes) {
    if (!byCategory.has(n.category)) byCategory.set(n.category, n.id);
  }

  const edges: Edge[] = [];
  for (const def of DEFAULT_EDGE_DEFS) {
    const sourceId = byCategory.get(def.source);
    const targetId = byCategory.get(def.target);
    if (!sourceId || !targetId) continue;
    edges.push({
      id: `e-${sourceId}-${targetId}`,
      source: sourceId,
      target: targetId,
      label: def.label,
      type: 'smoothstep',
      animated: true,
      style: { stroke: 'var(--accent-teal)', strokeWidth: 1.75, opacity: 0.72 },
      labelStyle: { fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, stroke: 'var(--border-subtle)', strokeWidth: 1 },
      labelBgPadding: [6, 3] as [number, number],
      labelBgBorderRadius: 6,
    });
  }
  return edges;
}

export function buildGraphFromStack(
  stack: Record<string, any> | undefined,
  savedGraph?: ArchitectureGraphState
): { nodes: Node<StackNodeData>[]; edges: Edge[] } {
  // If user already saved a custom graph, hydrate from it
  if (savedGraph?.nodes?.length) {
    const hydratedNodes: Node<StackNodeData>[] = savedGraph.nodes.map((gn) => {
      const cat = gn.category as ToolCategory;
      const tool = getToolById(gn.toolId) || resolveToolForCategory(cat, stack?.[cat]);
      const meta = getCategoryMeta(cat);
      return {
        id: gn.id,
        type: 'architectureNode',
        position: gn.position || DEFAULT_POSITIONS[cat] || { x: 100, y: 100 },
        data: {
          nodeId: gn.id,
          tool,
          category: cat,
          reason: gn.customReason || stack?.[cat]?.reason || tool.whyThisTool || meta.description,
          compatStatus: 'ok',
          compatReasons: [],
          aiDevTools: tool.aiDevTools || ['Cursor'],
          isValid: true,
        },
      };
    });

    const nodeIds = new Set(hydratedNodes.map((n) => n.id));
    const hydratedEdges: Edge[] = (savedGraph.edges || [])
      .filter((ge) => nodeIds.has(ge.source) && nodeIds.has(ge.target))
      .map((ge) => ({
        id: ge.id,
        source: ge.source,
        target: ge.target,
        label: ge.label,
        type: 'smoothstep',
        animated: true,
        style: { stroke: 'var(--accent-teal)', strokeWidth: 1.75, opacity: 0.72 },
        labelStyle: { fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 },
        labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, stroke: 'var(--border-subtle)', strokeWidth: 1 },
        labelBgPadding: [6, 3] as [number, number],
        labelBgBorderRadius: 6,
      }));

    return {
      nodes: hydratedNodes,
      edges: hydratedEdges.length ? hydratedEdges : buildDefaultEdges(hydratedNodes.map((n) => ({ id: n.id, category: n.data.category }))),
    };
  }

  // Otherwise build fresh from project.stack
  const activeCategories: ToolCategory[] = ['frontend', 'auth', 'backend', 'database', 'ai', 'deployment'];
  for (const optCat of ['storage', 'cdn', 'email', 'payments', 'monitoring', 'analytics'] as ToolCategory[]) {
    if (stack?.[optCat]?.name) activeCategories.push(optCat);
  }

  const nodes: Node<StackNodeData>[] = activeCategories.map((cat) => {
    const stackItem = stack?.[cat];
    const tool = resolveToolForCategory(cat, stackItem);
    const id = `node-${cat}`;
    return {
      id,
      type: 'architectureNode',
      position: DEFAULT_POSITIONS[cat] || { x: 100, y: 100 },
      data: {
        nodeId: id,
        tool,
        category: cat,
        reason: stackItem?.reason || tool.whyThisTool,
        compatStatus: 'ok',
        compatReasons: [],
        aiDevTools: tool.aiDevTools || ['Cursor'],
        isValid: true,
      },
    };
  });

  const edges = buildDefaultEdges(nodes.map((n) => ({ id: n.id, category: n.data.category })));
  return { nodes, edges };
}

export function autoLayoutNodes(nodes: Node<StackNodeData>[]): Node<StackNodeData>[] {
  const colOrder: Record<ToolCategory, number> = {
    frontend: 0,
    auth: 1,
    backend: 1,
    email: 1,
    payments: 1,
    database: 2,
    ai: 2,
    storage: 2,
    analytics: 2,
    deployment: 3,
    cdn: 3,
    monitoring: 3,
  };

  const buckets: Node<StackNodeData>[][] = [[], [], [], []];
  for (const node of nodes) {
    const col = colOrder[node.data.category] ?? 1;
    buckets[col].push(node);
  }

  const positioned: Node<StackNodeData>[] = [];
  buckets.forEach((bucket, colIdx) => {
    const x = 40 + colIdx * 290;
    const totalH = bucket.length * 150;
    const startY = Math.max(40, 260 - totalH / 2);
    bucket.forEach((node, rowIdx) => {
      positioned.push({
        ...node,
        position: { x, y: startY + rowIdx * 155 },
      });
    });
  });
  return positioned;
}

export function serializeGraphState(
  nodes: Node<StackNodeData>[],
  edges: Edge[],
  presetId?: string
): ArchitectureGraphState {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      category: n.data.category,
      toolId: n.data.tool.id,
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      customReason: n.data.reason,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === 'string' ? e.label : undefined,
    })),
    presetId,
    updated_at: new Date().toISOString(),
  };
}

export function buildStackFromNodes(nodes: Node<StackNodeData>[]): Record<string, any> {
  const stack: Record<string, any> = {};
  for (const node of nodes) {
    const t = node.data.tool;
    stack[node.data.category] = {
      id: t.id,
      name: t.name,
      reason: node.data.reason || t.whyThisTool || `Selected for ${node.data.category}`,
      free: (t.estimatedMonthlyUsd || 0) === 0,
      docs_url: t.docsUrl,
      cost_per_month: t.costPerMonth || '$0',
    };
  }
  return stack;
}
