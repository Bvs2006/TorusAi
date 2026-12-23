'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, GripVertical, Plus, ArrowLeftRight, Search, Check } from 'lucide-react';
import { CATEGORIES, TECH_TOOLS, type TechTool, type ToolCategory } from '@/lib/tools-data';

interface ToolPaletteProps {
  activeToolIds: Set<string>;
  activeCategoryMap: Map<ToolCategory, string>;
  onAddOrSwapTool: (tool: TechTool) => void;
}

export default function ToolPalette({
  activeToolIds,
  activeCategoryMap,
  onAddOrSwapTool,
}: ToolPaletteProps) {
  const [search, setSearch] = useState('');
  const [openCategories, setOpenCategories] = useState<Set<string>>(
    () => new Set(['frontend', 'auth', 'backend', 'database', 'ai', 'deployment'])
  );

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CATEGORIES.map((cat) => {
      const tools = TECH_TOOLS.filter((t) => {
        if (t.category !== cat.id) return false;
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q) ||
          (t.whyThisTool || '').toLowerCase().includes(q) ||
          (t.aliases || []).some((a) => a.includes(q))
        );
      });
      return { cat, tools };
    }).filter((g) => g.tools.length > 0);
  }, [search]);

  function toggleCategory(id: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleDragStart(e: React.DragEvent, tool: TechTool) {
    e.dataTransfer.setData('application/torus-tool-id', tool.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  return (
    <aside
      style={{
        width: 248,
        flexShrink: 0,
        background: 'var(--surface)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '14px 12px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 0.7,
            textTransform: 'uppercase',
            color: 'var(--accent-teal)',
            marginBottom: 8,
          }}
        >
          Tools Library
        </div>
        <div style={{ position: 'relative' }}>
          <Search
            size={13}
            color="var(--text-subtle)"
            style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Neon, Clerk, Resend..."
            style={{
              width: '100%',
              padding: '7px 10px 7px 29px',
              fontSize: 12,
              background: 'var(--bg-2)',
              color: 'var(--text)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 9,
              outline: 'none',
            }}
          />
        </div>
        <div style={{ fontSize: 10.5, color: 'var(--text-subtle)', marginTop: 7, lineHeight: 1.35 }}>
          Drag onto the canvas or click to swap/add.
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px 16px' }}>
        {grouped.map(({ cat, tools }) => {
          const isOpen = search.trim().length > 0 || openCategories.has(cat.id);
          const hasNode = activeCategoryMap.has(cat.id);

          return (
            <div key={cat.id} style={{ marginBottom: 4 }}>
              <button
                onClick={() => toggleCategory(cat.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 8px',
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--text-heading)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                  {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: cat.accent }} />
                  {cat.label}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: hasNode ? cat.accent : 'var(--text-subtle)',
                    fontWeight: 700,
                    fontFamily: 'DM Mono, monospace',
                  }}
                >
                  {tools.length}
                </span>
              </button>

              {isOpen && (
                <div style={{ display: 'grid', gap: 4, padding: '2px 2px 6px 6px' }}>
                  {tools.map((tool) => {
                    const isActive = activeToolIds.has(tool.id);
                    const willSwap = !isActive && hasNode;

                    return (
                      <div
                        key={tool.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, tool)}
                        onClick={() => onAddOrSwapTool(tool)}
                        title={willSwap ? `Click or drag to swap into ${cat.label}` : isActive ? 'Already on canvas' : `Click or drag to add ${tool.name}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          padding: '6px 7px',
                          borderRadius: 9,
                          background: isActive ? `${cat.accent}12` : 'var(--bg-2)',
                          border: `1px solid ${isActive ? `${cat.accent}55` : 'var(--border-subtle)'}`,
                          cursor: 'grab',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <GripVertical size={12} color="var(--text-subtle)" style={{ flexShrink: 0, opacity: 0.6 }} />
                        <span style={{ fontSize: 14, width: 18, textAlign: 'center', flexShrink: 0 }}>
                          {tool.emoji}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: 'var(--text-heading)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {tool.name}
                          </div>
                          <div style={{ fontSize: 9.5, color: 'var(--text-subtle)' }}>
                            {tool.costPerMonth || '$0'} · {tool.difficulty || 'beginner'}
                          </div>
                        </div>
                        <span
                          style={{
                            width: 19,
                            height: 19,
                            borderRadius: 6,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isActive ? cat.accent : 'var(--surface)',
                            color: isActive ? '#fff' : 'var(--text-muted)',
                            border: isActive ? 'none' : '1px solid var(--border-subtle)',
                            flexShrink: 0,
                          }}
                        >
                          {isActive ? <Check size={10} /> : willSwap ? <ArrowLeftRight size={10} /> : <Plus size={10} />}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {grouped.length === 0 && (
          <div style={{ padding: 16, fontSize: 12, color: 'var(--text-subtle)', textAlign: 'center' }}>
            No tools match &ldquo;{search}&rdquo;.
          </div>
        )}
      </div>
    </aside>
  );
}
