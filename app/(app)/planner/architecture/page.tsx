'use client'

import { addDoc, collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from 'reactflow'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  KeyRound,
  Layers3,
  LayoutGrid,
  PanelLeft,
  RefreshCw,
  Save,
  Sparkles,
  Terminal,
  Undo2,
  Redo2,
  User,
  Users,
  XCircle,
} from 'lucide-react'
import { StepIndicator, showToast } from '@/components/ui'
import ArchitectureCanvas from '@/components/ArchitectureCanvas'
import ToolPalette from '@/components/ToolPalette'
import NodeInspector from '@/components/NodeInspector'
import ImpactPreviewModal, { type RebuildDiffPreview } from '@/components/ImpactPreviewModal'
import { db } from '@/utils/firebase/client'
import {
  STACK_PRESETS,
  getCategoryMeta,
  getToolById,
  type TechTool,
  type ToolCategory,
} from '@/lib/tools-data'
import {
  autoLayoutNodes,
  buildDefaultEdges,
  buildGraphFromStack,
  buildStackFromNodes,
  serializeGraphState,
  type StackNodeData,
} from '@/lib/architecture-graph'
import {
  deduplicateFeatures,
  estimateMonthlyCost,
  evaluateStackCompatibility,
  generateArchitectureMarkdown,
  generateCursorRules,
  generateEnvTemplate,
  inferFeatureCategories,
} from '@/lib/stack-compatibility'
import type { RecommendedLayerTool } from '@/types'

type Snapshot = {
  nodes: Node<StackNodeData>[]
  edges: Edge[]
}

export default function ArchitecturePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const projectId = searchParams?.get('project')

  const [project, setProject] = useState<any>(null)
  const [rawFeatures, setRawFeatures] = useState<any[]>([])
  const [aiTools, setAiTools] = useState<RecommendedLayerTool[]>([])
  const [aiToolsLoading, setAiToolsLoading] = useState(false)
  const [aiToolsFallback, setAiToolsFallback] = useState(false)
  const [loading, setLoading] = useState(true)

  const [nodes, setNodes, onNodesChange] = useNodesState<StackNodeData>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null)
  const [showPalette, setShowPalette] = useState(true)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [showPresetMenu, setShowPresetMenu] = useState(false)

  const [saving, setSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showImpactModal, setShowImpactModal] = useState(false)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [rebuildingPlan, setRebuildingPlan] = useState(false)
  const [impactDiff, setImpactDiff] = useState<RebuildDiffPreview | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [historyPast, setHistoryPast] = useState<Snapshot[]>([])
  const [historyFuture, setHistoryFuture] = useState<Snapshot[]>([])
  const exportMenuRef = useRef<HTMLDivElement | null>(null)
  const presetMenuRef = useRef<HTMLDivElement | null>(null)

  const features = useMemo(() => deduplicateFeatures(rawFeatures), [rawFeatures])
  const mvpFeatures = useMemo(
    () => features.filter((f) => (f.priority || 'must') === 'must'),
    [features]
  )
  const laterFeatures = useMemo(
    () => features.filter((f) => (f.priority || 'must') !== 'must'),
    [features]
  )

  const compat = useMemo(
    () =>
      evaluateStackCompatibility(
        nodes.map((n) => ({
          id: n.id,
          toolId: n.data.tool.id,
          category: n.data.category,
        }))
      ),
    [nodes]
  )

  const activeTools = useMemo(() => nodes.map((n) => n.data.tool), [nodes])
  const cost = useMemo(() => estimateMonthlyCost(activeTools), [activeTools])

  const activeToolIds = useMemo(() => new Set(activeTools.map((t) => t.id)), [activeTools])
  const activeCategoryMap = useMemo(() => {
    const map = new Map<ToolCategory, string>()
    nodes.forEach((n) => {
      if (!map.has(n.data.category)) map.set(n.data.category, n.id)
    })
    return map
  }, [nodes])

  const toolsByLayer = useMemo(() => {
    return aiTools.reduce<Record<string, RecommendedLayerTool[]>>((acc, tool) => {
      const layer = tool.layer || 'Frontend'
      if (!acc[layer]) acc[layer] = []
      acc[layer].push(tool)
      return acc
    }, {})
  }, [aiTools])

  const highlightedCategories = useMemo(() => {
    if (!selectedFeatureId) return null
    const feat = features.find((f) => (f.id || f.name) === selectedFeatureId)
    if (!feat) return null
    return new Set<ToolCategory>(inferFeatureCategories(feat))
  }, [selectedFeatureId, features])

  // Decorate nodes with live compatibility & feature highlight state
  const decoratedNodes = useMemo(() => {
    return nodes.map((node) => {
      const st = compat.nodeStatus[node.id] || { status: 'ok', reasons: [] }
      const isHighlighted = highlightedCategories ? highlightedCategories.has(node.data.category) : false
      const isDimmed = highlightedCategories ? !highlightedCategories.has(node.data.category) : false
      return {
        ...node,
        selected: node.id === selectedNodeId,
        data: {
          ...node.data,
          compatStatus: st.status,
          compatReasons: st.reasons,
          isValid: st.status !== 'error',
          highlighted: isHighlighted,
          dimmed: isDimmed,
        },
      }
    })
  }, [nodes, compat, highlightedCategories, selectedNodeId])

  const decoratedEdges = useMemo(() => {
    const nodeMap = new Map(decoratedNodes.map((n) => [n.id, n]))
    return edges.map((edge) => {
      const src = nodeMap.get(edge.source)
      const tgt = nodeMap.get(edge.target)
      const dimmed = highlightedCategories && (src?.data.dimmed || tgt?.data.dimmed)
      const hasErr = src?.data.compatStatus === 'error' || tgt?.data.compatStatus === 'error'
      return {
        ...edge,
        animated: !dimmed,
        style: {
          stroke: hasErr ? '#ef4444' : 'var(--accent-teal)',
          strokeWidth: dimmed ? 1.2 : 2,
          opacity: dimmed ? 0.16 : 0.78,
        },
      }
    })
  }, [edges, decoratedNodes, highlightedCategories])

  const selectedNode = useMemo(
    () => decoratedNodes.find((n) => n.id === selectedNodeId) || null,
    [decoratedNodes, selectedNodeId]
  )

  const pushHistory = useCallback(() => {
    setHistoryPast((prev) => [...prev.slice(-19), { nodes, edges }])
    setHistoryFuture([])
  }, [nodes, edges])

  const fetchLayerAiTools = useCallback(
    async (projectData: any, loadedFeatures: any[], stackOverride?: Record<string, any>) => {
      setAiToolsLoading(true)
      try {
        const res = await fetch('/api/ai/recommend-tools', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectIdea: projectData?.idea,
            features: loadedFeatures,
            platform: projectData?.platform,
            stack: stackOverride || projectData?.stack || {},
          }),
        })
        const data = await res.json()
        if (Array.isArray(data.tools)) {
          setAiTools(data.tools)
          setAiToolsFallback(Boolean(data.fallback))
          const grouped = data.tools.reduce((acc: Record<string, RecommendedLayerTool[]>, tool: RecommendedLayerTool) => {
            const layer = tool.layer || 'Frontend'
            if (!acc[layer]) acc[layer] = []
            acc[layer].push(tool)
            return acc
          }, {})
          updateDoc(doc(db as any, 'projects', projectData.id), {
            ai_tools_by_layer: grouped,
          }).catch(() => {})
          const cacheKey = `torus-architecture-tools:${projectData.id}`
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ tools: data.tools, fallback: Boolean(data.fallback) }))
          } catch {
            // ignore storage quota errors
          }
        }
      } catch (err) {
        console.warn('Could not fetch AI layer tools:', err)
      } finally {
        setAiToolsLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (!projectId) {
      router.push('/planner')
      return
    }

    async function load() {
      try {
        const projectSnap = await getDoc(doc(db as any, 'projects', projectId!))
        if (!projectSnap.exists()) {
          setLoading(false)
          return
        }

        const projectData = { id: projectSnap.id, ...(projectSnap.data() as any) }
        setProject(projectData)

        const featureSnap = await getDocs(
          query(collection(db as any, 'features'), where('project_id', '==', projectId))
        )
        const loadedFeatures = featureSnap.docs
          .map((d: any) => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        setRawFeatures(loadedFeatures)

        const initial = buildGraphFromStack(projectData.stack, projectData.architecture_graph)
        setNodes(initial.nodes)
        setEdges(initial.edges)

        // Restore persisted AI tools from Firestore or sessionStorage first
        const cacheKey = `torus-architecture-tools:${projectId}`
        let hadCached = false
        if (projectData.ai_tools_by_layer && typeof projectData.ai_tools_by_layer === 'object') {
          const flat = Object.values(projectData.ai_tools_by_layer).flat().filter(Boolean) as RecommendedLayerTool[]
          if (flat.length > 0) {
            setAiTools(flat)
            hadCached = true
          }
        }
        if (!hadCached) {
          try {
            const cached = sessionStorage.getItem(cacheKey)
            if (cached) {
              const parsed = JSON.parse(cached)
              if (Array.isArray(parsed.tools) && parsed.tools.length > 0) {
                setAiTools(parsed.tools)
                setAiToolsFallback(Boolean(parsed.fallback))
                hadCached = true
              }
            }
          } catch {
            sessionStorage.removeItem(cacheKey)
          }
        }

        if (!hadCached) {
          fetchLayerAiTools(projectData, loadedFeatures)
        }

        updateDoc(doc(db as any, 'projects', projectId!), { current_step: 'architecture' }).catch(() => {})
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [projectId, router, setNodes, setEdges, fetchLayerAiTools])

  // Close menus on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as globalThis.Node)) {
        setShowExportMenu(false)
      }
      if (presetMenuRef.current && !presetMenuRef.current.contains(e.target as globalThis.Node)) {
        setShowPresetMenu(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleConnect = useCallback(
    (connection: Connection) => {
      pushHistory()
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'smoothstep',
            animated: true,
            style: { stroke: 'var(--accent-teal)', strokeWidth: 2, opacity: 0.78 },
          },
          eds
        )
      )
      setHasUnsavedChanges(true)
    },
    [pushHistory, setEdges]
  )

  const handleSwapTool = useCallback(
    (nodeId: string, nextTool: TechTool) => {
      pushHistory()
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== nodeId) return n
          return {
            ...n,
            data: {
              ...n.data,
              tool: nextTool,
              reason: nextTool.whyThisTool,
              aiDevTools: nextTool.aiDevTools || ['Cursor'],
            },
          }
        })
      )
      setHasUnsavedChanges(true)
      showToast(`Swapped to ${nextTool.name}`)
    },
    [pushHistory, setNodes]
  )

  const handleAddOrSwapTool = useCallback(
    (tool: TechTool, dropPosition?: { x: number; y: number }) => {
      const existingNodeId = activeCategoryMap.get(tool.category)
      if (existingNodeId) {
        handleSwapTool(existingNodeId, tool)
        setSelectedNodeId(existingNodeId)
        return
      }

      pushHistory()
      const newId = `node-${tool.category}-${Date.now().toString(36).slice(-4)}`
      const newNode: Node<StackNodeData> = {
        id: newId,
        type: 'architectureNode',
        position: dropPosition || { x: 620, y: 380 + nodes.length * 16 },
        data: {
          nodeId: newId,
          tool,
          category: tool.category,
          reason: tool.whyThisTool,
          compatStatus: 'ok',
          compatReasons: [],
          aiDevTools: tool.aiDevTools || ['Cursor'],
          isValid: true,
        },
      }

      setNodes((prev) => {
        const updated = [...prev, newNode]
        // Auto-wire to sensible neighbor if backend or frontend exists
        const backendNode = prev.find((n) => n.data.category === 'backend')
        const frontendNode = prev.find((n) => n.data.category === 'frontend')
        const anchor = tool.category === 'analytics' ? frontendNode : backendNode || frontendNode
        if (anchor) {
          setEdges((eds) =>
            addEdge(
              {
                id: `e-${anchor.id}-${newId}`,
                source: anchor.id,
                target: newId,
                label: getCategoryMeta(tool.category).shortLabel.toLowerCase(),
                type: 'smoothstep',
                animated: true,
                style: { stroke: 'var(--accent-teal)', strokeWidth: 2, opacity: 0.78 },
                labelStyle: { fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 },
                labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92, stroke: 'var(--border-subtle)', strokeWidth: 1 },
                labelBgPadding: [6, 3] as [number, number],
                labelBgBorderRadius: 6,
              },
              eds
            )
          )
        }
        return updated
      })

      setSelectedNodeId(newId)
      setHasUnsavedChanges(true)
      showToast(`Added ${tool.name} to canvas`)
    },
    [activeCategoryMap, handleSwapTool, nodes.length, pushHistory, setNodes, setEdges]
  )

  const handleRemoveNode = useCallback(
    (nodeId: string) => {
      pushHistory()
      setNodes((nds) => nds.filter((n) => n.id !== nodeId))
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId))
      setSelectedNodeId(null)
      setHasUnsavedChanges(true)
      showToast('Removed node from stack')
    },
    [pushHistory, setNodes, setEdges]
  )

  const handleApplyFix = useCallback(
    (category: ToolCategory, toolId: string) => {
      const tool = getToolById(toolId)
      if (!tool) return
      handleAddOrSwapTool(tool)
    },
    [handleAddOrSwapTool]
  )

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = STACK_PRESETS.find((p) => p.id === presetId)
      if (!preset) return
      pushHistory()

      const nextStack: Record<string, any> = {}
      for (const [cat, tId] of Object.entries(preset.stack)) {
        const tool = getToolById(tId)
        if (!tool) continue
        nextStack[cat] = {
          id: tool.id,
          name: tool.name,
          reason: tool.whyThisTool,
          free: (tool.estimatedMonthlyUsd || 0) === 0,
        }
      }

      const built = buildGraphFromStack(nextStack)
      setNodes(built.nodes)
      setEdges(built.edges)
      setSelectedNodeId(null)
      setShowPresetMenu(false)
      setHasUnsavedChanges(true)
      showToast(`Applied "${preset.label}" preset`)
    },
    [pushHistory, setNodes, setEdges]
  )

  const handleAutoLayout = useCallback(() => {
    pushHistory()
    const arranged = autoLayoutNodes(nodes)
    setNodes(arranged)
    setEdges(buildDefaultEdges(arranged.map((n) => ({ id: n.id, category: n.data.category }))))
    setHasUnsavedChanges(true)
  }, [nodes, pushHistory, setNodes, setEdges])

  const handleUndo = useCallback(() => {
    if (!historyPast.length) return
    const last = historyPast[historyPast.length - 1]
    setHistoryPast((p) => p.slice(0, -1))
    setHistoryFuture((f) => [{ nodes, edges }, ...f.slice(0, 19)])
    setNodes(last.nodes)
    setEdges(last.edges)
    setHasUnsavedChanges(true)
  }, [historyPast, nodes, edges, setNodes, setEdges])

  const handleRedo = useCallback(() => {
    if (!historyFuture.length) return
    const next = historyFuture[0]
    setHistoryFuture((f) => f.slice(1))
    setHistoryPast((p) => [...p.slice(-19), { nodes, edges }])
    setNodes(next.nodes)
    setEdges(next.edges)
    setHasUnsavedChanges(true)
  }, [historyFuture, nodes, edges, setNodes, setEdges])

  const handleSaveStack = useCallback(async () => {
    if (!projectId) return
    setSaving(true)
    try {
      const updatedStack = buildStackFromNodes(nodes)
      const graphState = serializeGraphState(nodes, edges)
      await updateDoc(doc(db as any, 'projects', projectId), {
        stack: updatedStack,
        architecture_graph: graphState,
        stack_dirty: true,
      })
      setProject((prev: any) => ({
        ...prev,
        stack: updatedStack,
        architecture_graph: graphState,
        stack_dirty: true,
      }))
      setHasUnsavedChanges(false)
      setShowImpactModal(false)
      showToast('Stack saved! Use Rebuild Plan to refresh your 7 phases & prompts.')
    } catch (err) {
      console.error('Failed to save architecture:', err)
      showToast('Could not save stack. Please try again.')
    } finally {
      setSaving(false)
    }
  }, [projectId, nodes, edges])

  const openImpactModal = useCallback(async () => {
    setShowImpactModal(true)
    setLoadingPreview(true)
    setImpactDiff(null)
    try {
      const newStack = buildStackFromNodes(nodes)
      const res = await fetch('/api/ai/rebuild-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          projectName: project?.name,
          idea: project?.idea,
          platform: project?.platform,
          experience: project?.experience,
          features,
          oldStack: project?.stack || {},
          newStack,
          mode: 'preview',
        }),
      })
      const data = await res.json()
      if (data.diff) setImpactDiff(data.diff)
    } catch (err) {
      console.warn('Could not load impact preview:', err)
      showToast('Could not preview impact. Please try again.')
      setShowImpactModal(false)
    } finally {
      setLoadingPreview(false)
    }
  }, [nodes, projectId, project, features])

  const handleSaveAndRebuildPlan = useCallback(async () => {
    if (!projectId) return
    setRebuildingPlan(true)
    try {
      const updatedStack = buildStackFromNodes(nodes)
      const graphState = serializeGraphState(nodes, edges)

      const res = await fetch('/api/ai/rebuild-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          projectName: project?.name,
          idea: project?.idea,
          platform: project?.platform,
          experience: project?.experience,
          features,
          oldStack: project?.stack || {},
          newStack: updatedStack,
          mode: 'apply',
        }),
      })
      const data = await res.json()
      const nextPhases = Array.isArray(data.phases) ? data.phases : []

      // Update existing phases in Firestore & clear stale prompts so Cockpit regenerates them
      if (nextPhases.length > 0) {
        const phasesSnap = await getDocs(
          query(collection(db as any, 'phases'), where('project_id', '==', projectId))
        )
        const existingDocs = phasesSnap.docs
          .map((d: any) => ({ id: d.id, ...(d.data() as any) }))
          .sort((a: any, b: any) => (a.phase_number || 0) - (b.phase_number || 0))

        await Promise.all(
          nextPhases.map((phase: any, idx: number) => {
            const match = existingDocs[idx]
            if (match) {
              return updateDoc(doc(db as any, 'phases', match.id), {
                name: phase.name,
                tool: phase.tool,
                duration: phase.duration,
                phase_number: phase.phase_number || idx + 1,
                prompt: '',
              })
            }
            return addDoc(collection(db as any, 'phases'), {
              project_id: projectId,
              name: phase.name,
              tool: phase.tool,
              duration: phase.duration,
              phase_number: phase.phase_number || idx + 1,
              status: 'pending',
              prompt: '',
            })
          })
        )
      }

      await updateDoc(doc(db as any, 'projects', projectId), {
        stack: updatedStack,
        architecture_graph: graphState,
        stack_dirty: false,
        plan_rebuilt_at: new Date().toISOString(),
      })

      setProject((prev: any) => ({
        ...prev,
        stack: updatedStack,
        architecture_graph: graphState,
        stack_dirty: false,
      }))
      setHasUnsavedChanges(false)
      setShowImpactModal(false)
      showToast(data.summary || 'Rebuilt 7 phases & synced your new stack!')
      fetchLayerAiTools(project, rawFeatures, updatedStack)
    } catch (err) {
      console.error('Failed to rebuild plan:', err)
      showToast('Could not rebuild plan. Try saving stack only.')
    } finally {
      setRebuildingPlan(false)
    }
  }, [projectId, nodes, edges, project, features, rawFeatures, fetchLayerAiTools])

  async function copyText(key: string, text: string, label: string) {
    await navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setShowExportMenu(false)
    showToast(`Copied ${label}!`)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  function downloadFile(filename: string, content: string, mime = 'text/markdown') {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }

  if (loading) {
    return (
      <div style={{ padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)' }}>
        <div style={{ width: 16, height: 16, border: '2px solid rgba(15,118,110,.3)', borderTopColor: 'var(--accent-teal)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        Loading interactive architecture canvas...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  const slugName = (project?.name || 'torus-project').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)

  return (
    <div style={{ minHeight: 'calc(100vh - 58px)', background: 'var(--bg)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Header */}
      <header style={{ padding: '14px 22px 12px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-overlay)' }}>
        <StepIndicator steps={['Idea', 'Features', 'Architecture', 'Prompts', 'Blueprint', 'Deploy']} current={2} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
          <div style={{ minWidth: 240, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-teal)', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.9 }}>
              <Layers3 size={14} /> Visual Stack Builder
            </div>
            <h1 style={{ margin: '4px 0 4px', fontFamily: 'Syne, sans-serif', fontSize: 20, fontWeight: 800, color: 'var(--text-heading)', lineHeight: 1.2 }}>
              {project?.name || 'Project'}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-muted)' }}>
              <span style={{ padding: '2px 8px', borderRadius: 999, background: cost.mvpUsd === 0 ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.14)', color: cost.mvpUsd === 0 ? '#059669' : '#d97706', fontWeight: 700, fontFamily: 'DM Mono, monospace' }}>
                {cost.label}
              </span>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontWeight: 700,
                  background: compat.overall === 'error' ? 'rgba(239,68,68,0.12)' : compat.overall === 'warn' ? 'rgba(245,158,11,0.14)' : 'rgba(16,185,129,0.12)',
                  color: compat.overall === 'error' ? '#dc2626' : compat.overall === 'warn' ? '#d97706' : '#059669',
                }}
              >
                Compat {compat.score}/100
              </span>
              <span>{project?.platform || 'Web'}</span>
              <span>·</span>
              <span>{features.length} unique features{rawFeatures.length > features.length ? ` (${rawFeatures.length - features.length} duplicates hidden)` : ''}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={openImpactModal}
              disabled={saving || rebuildingPlan}
              title="Preview impact and rebuild your 7-phase plan for this stack"
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: hasUnsavedChanges || project?.stack_dirty ? 'none' : '1px solid var(--border-subtle)',
                background: hasUnsavedChanges || project?.stack_dirty ? 'var(--accent-teal)' : 'var(--bg-2)',
                color: hasUnsavedChanges || project?.stack_dirty ? '#fff' : 'var(--text-heading)',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                opacity: saving || rebuildingPlan ? 0.7 : 1,
              }}
            >
              {hasUnsavedChanges || project?.stack_dirty ? <RefreshCw size={14} /> : <Save size={14} />}
              {saving ? 'Saving...' : hasUnsavedChanges || project?.stack_dirty ? 'Save & Rebuild*' : 'Save / Rebuild'}
            </button>

            <button
              onClick={() => router.push(`/workspace?project=${projectId}`)}
              style={{
                padding: '9px 14px',
                background: 'var(--bg-2)',
                color: 'var(--text-heading)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Terminal size={14} /> Open Cockpit
            </button>

            <button
              onClick={() => router.push(`/planner/architecture/guide?project=${projectId}`)}
              style={{
                padding: '9px 13px',
                background: 'var(--bg-2)',
                color: 'var(--text-heading)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <User size={14} /> Solo Guide
            </button>

            <button
              onClick={() => router.push(`/planner/architecture/team-guide?project=${projectId}`)}
              style={{
                padding: '9px 14px',
                background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-cyan))',
                color: '#fff',
                border: 'none',
                borderRadius: 10,
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 6px 18px rgba(15,118,110,0.2)',
              }}
            >
              <Users size={14} /> Team Guide <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </header>

      {/* Canvas Toolbar */}
      <div
        style={{
          padding: '8px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowPalette((v) => !v)}
            style={toolbarBtnStyle(showPalette)}
          >
            <PanelLeft size={13} /> Tools
          </button>

          {/* Presets dropdown */}
          <div ref={presetMenuRef} style={{ position: 'relative' }}>
            <button onClick={() => setShowPresetMenu((v) => !v)} style={toolbarBtnStyle(showPresetMenu)}>
              <Sparkles size={13} /> Presets ▾
            </button>
            {showPresetMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  width: 268,
                  background: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  boxShadow: '0 14px 36px rgba(0,0,0,0.14)',
                  padding: 6,
                  zIndex: 40,
                }}
              >
                {STACK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleApplyPreset(preset.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'block',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-heading)' }}>{preset.label}</span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent-teal)', background: 'var(--accent-teal-transparent)', padding: '1px 6px', borderRadius: 999 }}>
                        {preset.badge}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{preset.tagline}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleAutoLayout} style={toolbarBtnStyle(false)} title="Arrange nodes cleanly">
            <LayoutGrid size={13} /> Auto-layout
          </button>

          <button onClick={handleUndo} disabled={!historyPast.length} style={{ ...toolbarBtnStyle(false), opacity: historyPast.length ? 1 : 0.4 }} title="Undo">
            <Undo2 size={13} />
          </button>
          <button onClick={handleRedo} disabled={!historyFuture.length} style={{ ...toolbarBtnStyle(false), opacity: historyFuture.length ? 1 : 0.4 }} title="Redo">
            <Redo2 size={13} />
          </button>

          {selectedFeatureId && (
            <button
              onClick={() => setSelectedFeatureId(null)}
              style={{ ...toolbarBtnStyle(true), fontSize: 11 }}
            >
              Clear feature filter ✕
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>
            Click any node to swap tools · Drag wires to connect
          </span>

          {/* Export menu */}
          <div ref={exportMenuRef} style={{ position: 'relative' }}>
            <button onClick={() => setShowExportMenu((v) => !v)} style={toolbarBtnStyle(showExportMenu)}>
              <Download size={13} /> Export ▾
            </button>
            {showExportMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  width: 228,
                  background: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  boxShadow: '0 14px 36px rgba(0,0,0,0.14)',
                  padding: 6,
                  zIndex: 40,
                  display: 'grid',
                  gap: 2,
                }}
              >
                <button
                  onClick={() =>
                    copyText(
                      'cursorrules',
                      generateCursorRules(project?.name || 'Project', project?.idea || '', activeTools, compat.issues),
                      '.cursorrules'
                    )
                  }
                  style={menuItemStyle}
                >
                  {copiedKey === 'cursorrules' ? <Check size={13} /> : <FileCode2 size={13} />} Copy .cursorrules
                </button>
                <button
                  onClick={() => copyText('env', generateEnvTemplate(activeTools), '.env.example')}
                  style={menuItemStyle}
                >
                  {copiedKey === 'env' ? <Check size={13} /> : <KeyRound size={13} />} Copy .env.example
                </button>
                <button
                  onClick={() =>
                    copyText(
                      'md',
                      generateArchitectureMarkdown(project?.name || 'Project', project?.idea || '', activeTools, features, compat),
                      'ARCHITECTURE.md'
                    )
                  }
                  style={menuItemStyle}
                >
                  {copiedKey === 'md' ? <Check size={13} /> : <Copy size={13} />} Copy ARCHITECTURE.md
                </button>
                <button
                  onClick={() =>
                    downloadFile(
                      `${slugName}-architecture.md`,
                      generateArchitectureMarkdown(project?.name || 'Project', project?.idea || '', activeTools, features, compat)
                    )
                  }
                  style={menuItemStyle}
                >
                  <Download size={13} /> Download .md Spec
                </button>
                <button
                  onClick={() => downloadFile(`${slugName}.env.example`, generateEnvTemplate(activeTools), 'text/plain')}
                  style={menuItemStyle}
                >
                  <Download size={13} /> Download .env.example
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main 3-Pane n8n-Style Studio */}
      <div style={{ display: 'flex', height: 590, borderBottom: '1px solid var(--border-subtle)', position: 'relative' }}>
        {showPalette && (
          <ToolPalette
            activeToolIds={activeToolIds}
            activeCategoryMap={activeCategoryMap}
            onAddOrSwapTool={(tool) => handleAddOrSwapTool(tool)}
          />
        )}

        <div style={{ flex: 1, minWidth: 0, height: '100%' }}>
          <ArchitectureCanvas
            nodes={decoratedNodes}
            edges={decoratedEdges}
            onNodesChange={(changes) => {
              onNodesChange(changes)
              if (changes.some((c) => c.type === 'position' && c.dragging === false)) {
                setHasUnsavedChanges(true)
              }
            }}
            onEdgesChange={(changes) => {
              onEdgesChange(changes)
              if (changes.some((c) => c.type === 'remove')) setHasUnsavedChanges(true)
            }}
            onConnect={handleConnect}
            onSelectNode={setSelectedNodeId}
            onDropTool={(tool, pos) => handleAddOrSwapTool(tool, pos)}
          />
        </div>

        {selectedNode && (
          <NodeInspector
            projectName={project?.name || 'Project'}
            projectIdea={project?.idea || ''}
            nodeId={selectedNode.id}
            category={selectedNode.data.category}
            tool={selectedNode.data.tool}
            reason={selectedNode.data.reason}
            allTools={activeTools}
            layerAiTools={toolsByLayer[getCategoryMeta(selectedNode.data.category).layer] || []}
            compatIssues={compat.issues}
            onSwapTool={handleSwapTool}
            onRemoveNode={handleRemoveNode}
            onApplyFix={handleApplyFix}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>

      {/* Below Canvas: Compatibility Checks, Feature Highlighting & AI Dev Tools */}
      <main style={{ padding: '20px 24px 36px', maxWidth: 1400, width: '100%', margin: '0 auto', display: 'grid', gap: 18 }}>
        {/* Unsaved / Out-of-sync Stack Banner */}
        {(hasUnsavedChanges || project?.stack_dirty) && (
          <div
            style={{
              padding: '11px 16px',
              borderRadius: 12,
              background: 'var(--accent-teal-transparent)',
              border: '1px solid var(--accent-teal)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              fontSize: 12.5,
            }}
          >
            <span>
              <strong>{hasUnsavedChanges ? 'Unsaved stack changes.' : 'Your build phases are out of sync with this stack.'}</strong>{' '}
              Preview the impact and rebuild your 7-phase roadmap so Solo Guide, Team Guide, and Cockpit prompts match your tools.
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {hasUnsavedChanges && (
                <button
                  onClick={handleSaveStack}
                  disabled={saving}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--accent-teal)',
                    background: 'var(--surface)',
                    color: 'var(--accent-teal)',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {saving ? 'Saving...' : 'Save Stack Only'}
                </button>
              )}
              <button
                onClick={openImpactModal}
                disabled={rebuildingPlan}
                style={{
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: 'var(--accent-teal)',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <RefreshCw size={12} /> Preview &amp; Rebuild Plan
              </button>
            </div>
          </div>
        )}

        {/* Live Compatibility Bar */}
        <section style={{ background: 'var(--surface)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: 14 }}>
          {compat.issues.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#059669', fontSize: 13, fontWeight: 700 }}>
              <CheckCircle2 size={16} />
              All {nodes.length} nodes work cleanly together — ready to build!
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-heading)' }}>
                Stack Compatibility Checks ({compat.issues.length})
              </div>
              {compat.issues.map((issue) => {
                const isErr = issue.severity === 'error'
                const Icon = isErr ? XCircle : AlertTriangle
                const color = isErr ? '#dc2626' : '#d97706'
                return (
                  <div
                    key={issue.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                      padding: '9px 12px',
                      borderRadius: 10,
                      background: isErr ? 'rgba(239,68,68,0.07)' : 'rgba(245,158,11,0.09)',
                      border: `1px solid ${isErr ? 'rgba(239,68,68,0.28)' : 'rgba(245,158,11,0.28)'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flex: 1, minWidth: 220 }}>
                      <Icon size={15} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: 12, lineHeight: 1.45 }}>
                        <strong style={{ color }}>{issue.message}</strong>
                        {issue.suggestion && <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{issue.suggestion}</div>}
                      </div>
                    </div>
                    {issue.fixTool && (
                      <button
                        onClick={() => handleApplyFix(issue.fixTool!.category, issue.fixTool!.toolId)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: 8,
                          border: `1px solid ${color}`,
                          background: 'var(--surface)',
                          color,
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Fix: {issue.fixTool.label}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Feature-to-Canvas Highlighter */}
        <section style={{ background: 'var(--surface)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontSize: 16, fontWeight: 800, color: 'var(--text-heading)' }}>
                Trace Features Across Your Stack ({features.length})
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                Click any feature below to light up the exact tools on the canvas that power it.
              </p>
            </div>
            {selectedFeatureId && (
              <button onClick={() => setSelectedFeatureId(null)} style={toolbarBtnStyle(true)}>
                Show all nodes
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {mvpFeatures.length > 0 && (
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: 'var(--accent-teal)', marginBottom: 7 }}>
                  Must-Have MVP ({mvpFeatures.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {mvpFeatures.map((feat) => {
                    const key = feat.id || feat.name
                    const active = selectedFeatureId === key
                    return (
                      <button
                        key={key}
                        onClick={() => setSelectedFeatureId(active ? null : key)}
                        title={feat.description}
                        style={{
                          padding: '7px 12px',
                          borderRadius: 10,
                          border: `1px solid ${active ? 'var(--accent-teal)' : 'var(--border-subtle)'}`,
                          background: active ? 'var(--accent-teal)' : 'var(--bg-2)',
                          color: active ? '#fff' : 'var(--text-heading)',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {feat.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {laterFeatures.length > 0 && (
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7, color: 'var(--text-subtle)', marginBottom: 7 }}>
                  Later / Nice-to-Have ({laterFeatures.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {laterFeatures.map((feat) => {
                    const key = feat.id || feat.name
                    const active = selectedFeatureId === key
                    return (
                      <button
                        key={key}
                        onClick={() => setSelectedFeatureId(active ? null : key)}
                        title={feat.description}
                        style={{
                          padding: '6px 11px',
                          borderRadius: 10,
                          border: `1px solid ${active ? 'var(--accent-teal)' : 'var(--border-subtle)'}`,
                          background: active ? 'var(--accent-teal)' : 'transparent',
                          color: active ? '#fff' : 'var(--text-muted)',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {feat.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {features.length === 0 && (
              <div style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                No features yet — add features in Step 2 to trace them across your stack.
              </div>
            )}
          </div>
        </section>

        {/* Recommended AI Dev Tools by Layer */}
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontSize: 16, fontWeight: 800, color: 'var(--text-heading)' }}>
                Recommended AI Dev Tools by Layer
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                {aiToolsFallback ? 'Curated defaults shown — click Refresh for project-specific AI suggestions.' : 'Tailored to your current project stack.'}
              </p>
            </div>
            <button
              onClick={() => project && fetchLayerAiTools(project, rawFeatures, buildStackFromNodes(nodes))}
              disabled={aiToolsLoading}
              style={toolbarBtnStyle(false)}
            >
              <RefreshCw size={12} style={{ animation: aiToolsLoading ? 'spin 1s linear infinite' : undefined }} />
              {aiToolsLoading ? 'Generating...' : 'Refresh'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            {([
              { layer: 'Frontend', color: '#6366f1' },
              { layer: 'Backend', color: '#f97316' },
              { layer: 'Data', color: '#06b6d4' },
              { layer: 'DevOps', color: '#10b981' },
            ] as const).map(({ layer, color }) => {
              const items = toolsByLayer[layer] || []
              return (
                <div
                  key={layer}
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 14,
                    padding: 14,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: 'var(--text-heading)' }}>{layer}</h3>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: color }} />
                  </div>
                  {aiToolsLoading && items.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text-subtle)', padding: '10px 0' }}>Loading recommendations...</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {items.slice(0, 3).map((t, i) => (
                        <div
                          key={`${layer}-${t.id || t.name}-${i}`}
                          style={{
                            padding: '9px 10px',
                            borderRadius: 10,
                            background: 'var(--bg-2)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-heading)' }}>{t.name}</span>
                            {typeof t.relevance === 'number' && (
                              <span style={{ fontSize: 10.5, fontWeight: 800, color }}>{t.relevance}%</span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.4 }}>
                            {t.reason || t.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <ImpactPreviewModal
        open={showImpactModal}
        loadingPreview={loadingPreview}
        rebuilding={rebuildingPlan}
        savingOnly={saving}
        diff={impactDiff}
        onClose={() => setShowImpactModal(false)}
        onSaveOnly={handleSaveStack}
        onSaveAndRebuild={handleSaveAndRebuildPlan}
      />
    </div>
  )
}

function toolbarBtnStyle(active: boolean): React.CSSProperties {
  return {
    padding: '6px 11px',
    borderRadius: 8,
    border: `1px solid ${active ? 'var(--accent-teal)' : 'var(--border-subtle)'}`,
    background: active ? 'var(--accent-teal-transparent)' : 'var(--bg-2)',
    color: active ? 'var(--accent-teal)' : 'var(--text-heading)',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
  }
}

const menuItemStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 8,
  border: 'none',
  background: 'transparent',
  color: 'var(--text-heading)',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  textAlign: 'left',
}
