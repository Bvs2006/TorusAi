// app/api/ai/recommend-tools/route.ts
import { askGroq } from '@/lib/groq'

const FALLBACK_TOOLS = [
  {
    id: 'fb-v0',
    name: 'v0 by Vercel',
    description: 'Generate clean React & Tailwind UI components from plain English prompts.',
    category: 'Code',
    layer: 'Frontend',
    reason: 'Fastest way to scaffold responsive screens and dashboards.',
    relevance: 94,
  },
  {
    id: 'fb-cursor-fe',
    name: 'Cursor',
    description: 'AI-first code editor for assembling pages, state, and API integrations.',
    category: 'Code',
    layer: 'Frontend',
    reason: 'Keeps full component context while vibe coding.',
    relevance: 96,
  },
  {
    id: 'fb-claude-code',
    name: 'Claude Code / Windsurf',
    description: 'Agentic coding tools ideal for writing typed API routes and validation.',
    category: 'Agents',
    layer: 'Backend',
    reason: 'Handles multi-file backend wiring and error handling safely.',
    relevance: 92,
  },
  {
    id: 'fb-postman-ai',
    name: 'Postman AI',
    description: 'Generate API tests and inspect request/response payloads quickly.',
    category: 'Code',
    layer: 'Backend',
    reason: 'Verifies endpoints before connecting frontend forms.',
    relevance: 85,
  },
  {
    id: 'fb-drizzle-studio',
    name: 'Drizzle / Schema Studio',
    description: 'Visual database explorer for reviewing tables, relations, and seed data.',
    category: 'Vector DB',
    layer: 'Data',
    reason: 'Makes inspecting records simple without memorizing SQL.',
    relevance: 90,
  },
  {
    id: 'fb-gemini-studio',
    name: 'Google AI Studio',
    description: 'Test prompts, structured JSON outputs, and model limits interactively.',
    category: 'LLMs',
    layer: 'Data',
    reason: 'Quickly tune AI prompts before embedding them in API routes.',
    relevance: 88,
  },
  {
    id: 'fb-sentry-ai',
    name: 'Sentry Autofix',
    description: 'Captures runtime errors and suggests root-cause fixes automatically.',
    category: 'Agents',
    layer: 'DevOps',
    reason: 'Catches production crashes vibe coders might miss manually.',
    relevance: 91,
  },
  {
    id: 'fb-vercel-previews',
    name: 'Vercel Preview Deploys',
    description: 'Automatic live URLs for every commit to test builds safely.',
    category: 'Code',
    layer: 'DevOps',
    reason: 'Zero-config deployments with instant rollback.',
    relevance: 93,
  },
]

export async function POST(req: Request) {
  try {
    const { projectIdea, features, platform, stack } = await req.json()

    const prompt = `You are an expert AI tools architect helping vibe coders pick AI development tools for each layer.

Project Idea: "${projectIdea || 'Full-stack web app'}"
Platform: ${platform || 'web'}
Features: ${features?.map((f: any) => f.name || f.title).filter(Boolean).slice(0, 12).join(', ') || 'Not specified'}
Tech Stack: ${JSON.stringify(stack || {})}

Recommend 2 SPECIFIC AI dev/workflow tools for EACH layer: Frontend, Backend, Data, DevOps.

Format your response as ONLY valid JSON (no markdown, no code blocks):
{
  "tools": [
    {
      "id": "unique_id",
      "name": "Tool Name",
      "description": "Brief description",
      "category": "LLMs|Agents|Image Generation|Speech-to-Text|Search|Vector DB|Code|Embeddings",
      "layer": "Frontend|Backend|Data|DevOps",
      "reason": "Why this tool helps build this specific project",
      "relevance": 95
    }
  ]
}

RESPOND ONLY WITH JSON:`

    const response = await askGroq(prompt, 1800)

    let jsonStr = response.trim()
    if (jsonStr.includes('```json')) {
      jsonStr = jsonStr.split('```json')[1].split('```')[0].trim()
    } else if (jsonStr.includes('```')) {
      jsonStr = jsonStr.split('```')[1].split('```')[0].trim()
    }

    const result = JSON.parse(jsonStr)
    const tools = Array.isArray(result.tools) && result.tools.length > 0 ? result.tools : FALLBACK_TOOLS

    return Response.json({
      tools,
      fallback: !Array.isArray(result.tools) || result.tools.length === 0,
    })
  } catch (error: any) {
    console.warn('Tools recommendation fallback used:', error?.message)
    return Response.json(
      {
        tools: FALLBACK_TOOLS,
        fallback: true,
        warning: error?.message || 'Using curated AI tool recommendations.',
      },
      { status: 200 }
    )
  }
}
