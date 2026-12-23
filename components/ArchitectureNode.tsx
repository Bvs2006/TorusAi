'use client';

import { Handle, Position } from 'reactflow';
import { AlertTriangle, CheckCircle2, XCircle, Sparkles, ArrowLeftRight } from 'lucide-react';
import { getCategoryMeta, type TechTool, type ToolCategory } from '@/lib/tools-data';

interface ArchitectureNodeProps {
  data: {
    nodeId?: string;
    tool: TechTool;
    category?: ToolCategory;
    reason?: string;
    compatStatus?: 'ok' | 'warn' | 'error';
    compatReasons?: string[];
    highlighted?: boolean;
    dimmed?: boolean;
    aiDevTools?: string[];
    isValid?: boolean;
  };
  isConnectable: boolean;
  selected?: boolean;
}

export default function ArchitectureNode({ data, isConnectable, selected }: ArchitectureNodeProps) {
  const {
    tool,
    category,
    compatStatus = data.isValid === false ? 'error' : 'ok',
    highlighted = false,
    dimmed = false,
    aiDevTools = tool.aiDevTools || [],
  } = data;

  const meta = getCategoryMeta(category || tool.category);
  const accent = meta.accent;

  const statusColor =
    compatStatus === 'error' ? '#ef4444' : compatStatus === 'warn' ? '#f59e0b' : '#10b981';

  const borderColor = selected
    ? accent
    : compatStatus === 'error'
    ? '#ef4444'
    : compatStatus === 'warn'
    ? '#f59e0b'
    : highlighted
    ? accent
    : 'var(--border-subtle)';

  const boxShadow = selected
    ? `0 0 0 3px ${accent}33, 0 12px 28px rgba(0,0,0,0.12)`
    : highlighted
    ? `0 0 0 2px ${accent}44, 0 8px 20px ${accent}22`
    : compatStatus === 'error'
    ? '0 0 0 2px rgba(239,68,68,0.22), 0 6px 18px rgba(239,68,68,0.12)'
    : '0 4px 16px rgba(0,0,0,0.06)';

  const StatusIcon =
    compatStatus === 'error' ? XCircle : compatStatus === 'warn' ? AlertTriangle : CheckCircle2;

  return (
    <div
      style={{
        width: 222,
        background: 'var(--surface)',
        border: `1.5px solid ${borderColor}`,
        borderRadius: 14,
        boxShadow,
        opacity: dimmed ? 0.32 : 1,
        transition: 'all 0.2s cubic-bezier(.4,0,.2,1)',
        position: 'relative',
        overflow: 'visible',
        cursor: 'pointer',
      }}
    >
      {/* Top category accent bar */}
      <div
        style={{
          height: 4,
          background: accent,
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
        }}
      />

      {/* Left input handle */}
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={isConnectable}
        style={{
          background: 'var(--surface)',
          border: `2px solid ${accent}`,
          width: 11,
          height: 11,
          left: -6,
        }}
      />

      {/* Right output handle */}
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={isConnectable}
        style={{
          background: accent,
          border: '2px solid var(--surface)',
          width: 11,
          height: 11,
          right: -6,
        }}
      />

      {/* Top/Bottom handles for vertical flows */}
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        isConnectable={isConnectable}
        style={{
          background: 'var(--surface)',
          border: `2px solid ${accent}`,
          width: 9,
          height: 9,
          top: -5,
          opacity: 0.75,
        }}
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        isConnectable={isConnectable}
        style={{
          background: accent,
          border: '2px solid var(--surface)',
          width: 9,
          height: 9,
          bottom: -5,
          opacity: 0.75,
        }}
      />

      <div style={{ padding: '11px 12px 10px' }}>
        {/* Header row: category + status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 800,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              color: accent,
              background: `${accent}18`,
              padding: '2px 7px',
              borderRadius: 999,
            }}
          >
            {meta.label}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: (tool.estimatedMonthlyUsd || 0) === 0 ? '#059669' : '#d97706',
                background:
                  (tool.estimatedMonthlyUsd || 0) === 0
                    ? 'rgba(16,185,129,0.12)'
                    : 'rgba(245,158,11,0.14)',
                padding: '1px 6px',
                borderRadius: 6,
                fontFamily: 'DM Mono, monospace',
              }}
            >
              {tool.costPerMonth || '$0'}
            </span>
            <StatusIcon size={14} color={statusColor} />
          </div>
        </div>

        {/* Main tool identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 34,
              height: 34,
              flexShrink: 0,
              borderRadius: 10,
              background: `${accent}16`,
              border: `1px solid ${accent}33`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: tool.emoji.length === 1 ? 15 : 17,
              fontWeight: 900,
              color: accent,
            }}
          >
            {tool.emoji}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 800,
                color: 'var(--text-heading)',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tool.name}
            </div>
            <div
              style={{
                fontSize: 10.5,
                color: 'var(--text-muted)',
                marginTop: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tool.aiRecommended || meta.description}
            </div>
          </div>
        </div>

        {/* Footer: AI dev tools + Swap hint */}
        <div
          style={{
            marginTop: 9,
            paddingTop: 8,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden' }}>
            <Sparkles size={10} color="var(--accent-teal)" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: 9.5,
                color: 'var(--text-subtle)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {aiDevTools.slice(0, 2).join(' · ') || 'Cursor'}
            </span>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 9.5,
              fontWeight: 700,
              color: selected ? accent : 'var(--text-subtle)',
              flexShrink: 0,
            }}
          >
            <ArrowLeftRight size={9.5} /> Swap
          </span>
        </div>
      </div>
    </div>
  );
}
