'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/utils/firebase/client'
import {
  Terminal,
  Settings,
  Layout,
  Server,
  Database,
  Lock,
  Wand2,
  TestTube2,
  BookOpen,
  ChevronRight,
  LayoutList,
  ArrowLeftRight,
} from 'lucide-react'

const PHASES = [
  { name: 'Setup IDE', stackKey: null, icon: Terminal, desc: 'Prepare your editor, repo, extensions, and AI workspace before writing code.', outcome: 'Ready-to-code workspace', checks: ['Project opened in IDE', 'Git initialized', 'AI assistant configured'] },
  { name: 'Environment Setup', stackKey: 'deployment', icon: Settings, desc: 'Create the app, install dependencies, and configure safe environment variables.', outcome: 'Running local app', checks: ['Dev server starts', '.env.local created', 'Dependencies installed'] },
  { name: 'Frontend Development', stackKey: 'frontend', icon: Layout, desc: 'Build reusable layouts, pages, and components with responsive behavior.', outcome: 'Clickable UI flow', checks: ['Pages render', 'Mobile layout works', 'Components reused'] },
  { name: 'Backend Development', stackKey: 'backend', icon: Server, desc: 'Implement API routes, validation, business logic, and server utilities.', outcome: 'Stable API layer', checks: ['Routes tested', 'Errors handled', 'Inputs validated'] },
  { name: 'Database Integration', stackKey: 'database', icon: Database, desc: 'Create schemas, connect the data layer, and verify read/write flows.', outcome: 'Persistent data flow', checks: ['Schema ready', 'Reads work', 'Writes work'] },
  { name: 'Authentication', stackKey: 'auth', icon: Lock, desc: 'Add login, sessions, route protection, and user-specific data access.', outcome: 'Secure user access', checks: ['Login works', 'Private routes protected', 'Session persists'] },
  { name: 'AI Feature Integration', stackKey: 'ai', icon: Wand2, desc: 'Connect AI providers through server routes with fallbacks and loading states.', outcome: 'Reliable AI feature', checks: ['API key secured', 'AI response shown', 'Fallback handled'] },
  { name: 'Testing', stackKey: 'monitoring', icon: TestTube2, desc: 'Verify core behavior with focused tests and manual user-flow checks.', outcome: 'Confidence before launch', checks: ['Core tests pass', 'Main flow checked', 'Edge cases reviewed'] },
  { name: 'Documentation', stackKey: null, icon: BookOpen, desc: 'Write setup, usage, architecture, and deployment notes for future developers.', outcome: 'Submission-ready docs', checks: ['README complete', 'Env vars listed', 'Deploy steps clear'] }
]

export default function ArchitectureGuidePage({ searchParams }: { searchParams?: { project?: string } }) {
  const projectId = searchParams?.project || ''
  const [project, setProject] = useState<any>(null)

  useEffect(() => {
    if (!projectId) return
    getDoc(doc(db as any, 'projects', projectId))
      .then((snap) => {
        if (snap.exists()) setProject({ id: snap.id, ...(snap.data() as any) })
      })
      .catch(() => {})
  }, [projectId])

  const stack = project?.stack || {}

  return (
    <div style={{ padding: '40px', maxWidth: '940px', margin: '0 auto', position: 'relative', background: 'var(--bg)', minHeight: 'calc(100vh - 58px)' }}>
      <div style={{ position: 'absolute', top: -50, right: -100, width: 400, height: 400, background: 'radial-gradient(circle, rgba(66,127,131,.08) 0%, transparent 60%)', zIndex: 0, pointerEvents: 'none' }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ marginBottom: '28px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-teal)', marginBottom: '10px' }}>
              <LayoutList size={22} />
              <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'DM Mono, monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>Solo Development Guide</span>
            </div>
            <h1 style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontSize: '30px', fontWeight: 800, color: 'var(--text-heading)' }}>
              {project?.name ? `${project.name} — Build Guide` : 'Development Guide'}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '8px', maxWidth: '600px', lineHeight: '1.6' }}>
              Build one verified phase at a time — synced live to your selected tools from the Visual Stack Builder.
            </p>
          </div>
          <Link
            href={`/planner/architecture?project=${projectId}`}
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-overlay)',
              color: 'var(--text-heading)',
              textDecoration: 'none',
              fontSize: '12.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <ArrowLeftRight size={14} color="var(--accent-teal)" /> Edit Stack Canvas
          </Link>
        </div>

        {/* Active Stack Summary Strip */}
        {Object.keys(stack).length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px', padding: '12px 14px', background: 'var(--surface-overlay)', border: '1px solid var(--border-subtle)', borderRadius: '14px' }}>
            {Object.entries(stack)
              .filter(([, item]: any) => item?.name)
              .map(([cat, item]: any) => (
                <span
                  key={cat}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    background: 'var(--bg-2)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-heading)',
                  }}
                >
                  <span style={{ color: 'var(--accent-teal)', textTransform: 'uppercase', fontSize: '9.5px', marginRight: '6px' }}>{cat}</span>
                  {item.name}
                </span>
              ))}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '28px' }}>
          {[
            { title: '1. Prepare', text: 'Set up the exact files, tools, keys, and project context needed before prompting AI.' },
            { title: '2. Build', text: 'Use the ready-made prompt, then inspect and integrate the generated code carefully.' },
            { title: '3. Verify', text: 'Run the app, check the expected output, and mark the phase complete only when it works.' },
          ].map(item => (
            <div key={item.title} style={{ background: 'var(--surface-overlay)', border: '1px solid var(--border-subtle)', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--accent-teal)', marginBottom: '8px' }}>{item.title}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>{item.text}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {PHASES.map((phase, idx) => {
            const Icon = phase.icon
            const chosenTool = phase.stackKey ? stack?.[phase.stackKey]?.name : null
            return (
              <Link
                key={phase.name}
                href={`/planner/architecture/guide/step/${idx + 1}?project=${projectId}`}
                className="phase-card"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '24px', borderRadius: '16px', background: 'var(--surface-overlay)',
                  border: '1px solid var(--border-subtle)', textDecoration: 'none',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', backdropFilter: 'var(--glass-blur)',
                  position: 'relative', overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flex: 1 }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(66,127,131,.1)', border: '1px solid rgba(66,127,131,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-teal)', flexShrink: 0 }}>
                    <Icon size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span style={{ fontSize: '12px', fontFamily: 'DM Mono, monospace', color: 'var(--text-subtle)', fontWeight: 600 }}>Phase {idx + 1}</span>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, fontFamily: 'Syne, sans-serif', color: 'var(--text-heading)' }}>
                        {phase.name}
                      </h3>
                      {chosenTool && (
                        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent-teal)', background: 'var(--accent-teal-transparent)', padding: '3px 9px', borderRadius: '999px' }}>
                          {chosenTool}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                      {phase.desc}
                    </p>
                    <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent-teal)', background: 'rgba(66,127,131,.08)', padding: '5px 8px', borderRadius: '999px' }}>
                        Outcome: {phase.outcome}
                      </span>
                      {phase.checks.map(check => (
                        <span key={check} style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-2)', padding: '5px 8px', borderRadius: '999px', border: '1px solid var(--border-subtle)' }}>
                          {check}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="open-btn" style={{
                  display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px',
                  background: 'var(--bg-3)', color: 'var(--accent-teal)', borderRadius: '10px',
                  fontSize: '13px', fontWeight: 700, transition: 'all 0.2s', border: '1px solid var(--border-subtle)'
                }}>
                  Open Phase <ChevronRight size={16} />
                </div>
              </Link>
            )
          })}
        </div>

        <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: '30px' }}>
          <Link
            href={`/planner/deploy?project=${projectId}`}
            style={{
              padding: '14px 28px', background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-cyan))',
              border: 'none', borderRadius: '12px', color: '#fff', fontFamily: 'Syne, sans-serif',
              fontSize: '15px', fontWeight: 800, textDecoration: 'none', display: 'inline-flex',
              alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(66,127,131,.25)',
              transition: 'transform 0.2s'
            }}
          >
            Continue to Deployment Guide →
          </Link>
        </div>
      </div>

      <style>{`
        .phase-card:hover {
          background: var(--bg) !important;
          border-color: var(--accent-teal) !important;
          box-shadow: 0 12px 32px rgba(66,127,131,.12);
          transform: translateY(-2px);
        }
        .phase-card:hover .open-btn {
          background: linear-gradient(135deg, var(--accent-teal), var(--accent-cyan)) !important;
          color: #ffffff !important;
          border-color: transparent !important;
        }
      `}</style>
    </div>
  )
}
