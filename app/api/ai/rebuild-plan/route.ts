import { NextRequest, NextResponse } from 'next/server'
import { askGroq } from '@/lib/groq'
import { findToolByName, getToolById, type ToolCategory } from '@/lib/tools-data'
import { estimateMonthlyCost } from '@/lib/stack-compatibility'

type StackMap = Record<string, { id?: string; name?: string; reason?: string; free?: boolean } | undefined>

export interface StackChangeItem {
  category: string
  type: 'swapped' | 'added' | 'removed'
  fromName?: string
  toName?: string
  fromId?: string
  toId?: string
}

function resolveTool(cat: string, item?: { id?: string; name?: string }) {
  if (!item) return undefined
  return (item.id && getToolById(item.id)) || findToolByName(item.name, cat as ToolCategory)
}

function computeStackDiff(oldStack: StackMap = {}, newStack: StackMap = {}) {
  const allCats = new Set([...Object.keys(oldStack), ...Object.keys(newStack)])
  const changes: StackChangeItem[] = []
  const oldTools: any[] = []
  const newTools: any[] = []

  for (const cat of Array.from(allCats)) {
    const oldItem = oldStack[cat]
    const newItem = newStack[cat]
    const oldTool = resolveTool(cat, oldItem)
    const newTool = resolveTool(cat, newItem)
    if (oldTool) oldTools.push(oldTool)
    if (newTool) newTools.push(newTool)

    const oldName = oldTool?.name || oldItem?.name
    const newName = newTool?.name || newItem?.name

    if (!oldName && newName) {
      changes.push({ category: cat, type: 'added', toName: newName, toId: newTool?.id })
    } else if (oldName && !newName) {
      changes.push({ category: cat, type: 'removed', fromName: oldName, fromId: oldTool?.id })
    } else if (oldName && newName && oldName.toLowerCase() !== newName.toLowerCase()) {
      changes.push({
        category: cat,
        type: 'swapped',
        fromName: oldName,
        toName: newName,
        fromId: oldTool?.id,
        toId: newTool?.id,
      })
    }
  }

  const oldEnv = new Set<string>(oldTools.flatMap((t) => t.envVars || []))
  const newEnv = new Set<string>(newTools.flatMap((t) => t.envVars || []))

  const addedEnv = Array.from(newEnv).filter((k) => !oldEnv.has(k))
  const removedEnv = Array.from(oldEnv).filter((k) => !newEnv.has(k))

  const oldCost = estimateMonthlyCost(oldTools)
  const newCost = estimateMonthlyCost(newTools)

  // Determine which of the 7 standard build phases are impacted
  const affectedPhaseNumbers = new Set<number>([1])
  for (const ch of changes) {
    if (['database', 'backend', 'auth', 'storage'].includes(ch.category)) {
      affectedPhaseNumbers.add(2)
      affectedPhaseNumbers.add(4)
    }
    if (['frontend', 'analytics'].includes(ch.category)) {
      affectedPhaseNumbers.add(3)
    }
    if (['ai', 'email', 'payments'].includes(ch.category)) {
      affectedPhaseNumbers.add(4)
      affectedPhaseNumbers.add(5)
    }
    if (['deployment', 'cdn', 'monitoring'].includes(ch.category)) {
      affectedPhaseNumbers.add(7)
    }
  }

  return {
    changes,
    addedEnv,
    removedEnv,
    costDelta: {
      fromUsd: oldCost.mvpUsd,
      toUsd: newCost.mvpUsd,
      fromLabel: oldCost.label,
      toLabel: newCost.label,
    },
    affectedPhaseNumbers: Array.from(affectedPhaseNumbers).sort((a, b) => a - b),
  }
}

function buildFallbackPhases(newStack: StackMap) {
  const fe = newStack.frontend?.name || 'Next.js'
  const auth = newStack.auth?.name || 'Clerk'
  const be = newStack.backend?.name || 'Next.js API Routes'
  const db = newStack.database?.name || 'Neon Postgres'
  const ai = newStack.ai?.name || 'Gemini Flash'
  const deploy = newStack.deployment?.name || 'Vercel'

  return [
    {
      phase_number: 1,
      name: `Project Setup & ${fe} Environment`,
      tool: 'Cursor',
      duration: '1–2 hrs',
    },
    {
      phase_number: 2,
      name: `Data Layer (${db}), ${auth} & ${be} API`,
      tool: 'Cursor',
      duration: '3–4 hrs',
    },
    {
      phase_number: 3,
      name: `${fe} Core Screens & State Flows`,
      tool: 'v0 / Cursor',
      duration: '4–5 hrs',
    },
    {
      phase_number: 4,
      name: `Integrate ${ai}, APIs & Live Data`,
      tool: 'Cursor',
      duration: '3–4 hrs',
    },
    {
      phase_number: 5,
      name: 'Validation, Auth Guards & Edge Cases',
      tool: 'Windsurf / Cursor',
      duration: '2–3 hrs',
    },
    {
      phase_number: 6,
      name: 'End-to-End Testing & UI Polish',
      tool: 'Cursor',
      duration: '2–3 hrs',
    },
    {
      phase_number: 7,
      name: `Production Deploy to ${deploy}`,
      tool: deploy,
      duration: '1–2 hrs',
    },
  ]
}

export async function POST(req: NextRequest) {
  try {
    const {
      projectName,
      idea,
      platform,
      experience,
      features,
      oldStack = {},
      newStack = {},
      mode = 'preview',
    } = await req.json()

    const diff = computeStackDiff(oldStack, newStack)

    if (mode === 'preview') {
      return NextResponse.json({ diff })
    }

    const changeSummary = diff.changes
      .map((c) =>
        c.type === 'swapped'
          ? `Swapped ${c.category}: ${c.fromName} -> ${c.toName}`
          : c.type === 'added'
          ? `Added ${c.category}: ${c.toName}`
          : `Removed ${c.category}: ${c.fromName}`
      )
      .join('; ')

    try {
      const prompt = `You are Torus AI updating a 7-phase build roadmap after the developer changed their tech stack.

PROJECT: "${projectName || 'App'}"
IDEA: "${idea || 'Full-stack web application'}"
PLATFORM: ${platform || 'web'}
EXPERIENCE: ${experience || 'beginner'}
FEATURES: ${(features || []).slice(0, 12).map((f: any) => f.name || f).join(', ')}
STACK CHANGES: ${changeSummary || 'Updated stack layout'}
NEW STACK: ${JSON.stringify(newStack)}

Return EXACTLY 7 concise, sequential implementation phases tailored to the NEW stack. Mention the actual chosen tools (like ${Object.values(newStack).map((v: any) => v?.name).filter(Boolean).slice(0, 6).join(', ')}) inside phase names where relevant.

Respond with ONLY valid JSON (no markdown, no code fences):
{
  "summary": "1-sentence summary of what changed in the plan.",
  "phases": [
    { "phase_number": 1, "name": "...", "tool": "Cursor", "duration": "1-2 hrs" }
  ]
}`

      const raw = await askGroq(prompt, 1400)
      let jsonStr = raw.trim()
      if (jsonStr.includes('```json')) jsonStr = jsonStr.split('```json')[1].split('```')[0].trim()
      else if (jsonStr.includes('```')) jsonStr = jsonStr.split('```')[1].split('```')[0].trim()
      const parsed = JSON.parse(jsonStr)

      if (Array.isArray(parsed.phases) && parsed.phases.length >= 5) {
        return NextResponse.json({
          diff,
          summary: parsed.summary || `Updated 7 build phases for your new stack.`,
          phases: parsed.phases.slice(0, 7).map((p: any, idx: number) => ({
            phase_number: p.phase_number || idx + 1,
            name: String(p.name || `Phase ${idx + 1}`),
            tool: String(p.tool || 'Cursor'),
            duration: String(p.duration || '2-3 hrs'),
          })),
          fallback: false,
        })
      }
    } catch (aiErr: any) {
      console.warn('rebuild-plan fallback used:', aiErr?.message)
    }

    return NextResponse.json({
      diff,
      summary: changeSummary
        ? `Updated 7 phases to reflect: ${changeSummary}.`
        : 'Updated 7 build phases for your current stack.',
      phases: buildFallbackPhases(newStack),
      fallback: true,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to compute stack rebuild plan' },
      { status: 500 }
    )
  }
}
