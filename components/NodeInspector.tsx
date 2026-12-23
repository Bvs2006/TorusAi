'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  getCategoryMeta,
  getToolsByCategory,
  type TechTool,
  type ToolCategory,
} from '@/lib/tools-data';
import type { CompatIssue } from '@/lib/stack-compatibility';
import { generateNodePrompt } from '@/lib/stack-compatibility';
import type { RecommendedLayerTool } from '@/types';

interface NodeInspectorProps {
  projectName: string;
  projectIdea: string;
  nodeId: string;
  category: ToolCategory;
  tool: TechTool;
  reason?: string;
  allTools: TechTool[];
  layerAiTools: RecommendedLayerTool[];
  compatIssues: CompatIssue[];
  onSwapTool: (nodeId: string, nextTool: TechTool) => void;
  onRemoveNode: (nodeId: string) => void;
  onApplyFix?: (category: ToolCategory, toolId: string) => void;
  onClose: () => void;
}

export default function NodeInspector({
  projectName,
  projectIdea,
  nodeId,
  category,
  tool,
  reason,
  allTools,
  layerAiTools,
  compatIssues,
  onSwapTool,
  onRemoveNode,
  onApplyFix,
  onClose,
}: NodeInspectorProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const meta = getCategoryMeta(category);
  const alternatives = getToolsByCategory(category);
  const nodeIssues = compatIssues.filter((i) => i.nodeIds.includes(nodeId));
  const isCore = !!meta.core;

  const promptText = generateNodePrompt(projectName, projectIdea, tool, allTools);

  async function copyPrompt() {
    await navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  }

  async function copyEnv() {
    const text = (tool.envVars || []).map((k) => `${k}=`).join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 1800);
  }

  return (
    <aside
      style={{
        width: 316,
        flexShrink: 0,
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '13px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: `${meta.accent}18`,
              color: meta.accent,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 16,
              flexShrink: 0,
            }}
          >
            {tool.emoji}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: meta.accent, textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {meta.label} Node
            </div>
            <div
              style={{
                fontSize: 14.5,
                fontWeight: 800,
                color: 'var(--text-heading)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tool.name}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          title="Close inspector"
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-2)',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'grid', gap: 14, alignContent: 'start' }}>
        {/* Swap Tool Section */}
        <section>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--text-heading)',
              marginBottom: 8,
            }}
          >
            <ArrowLeftRight size={12} color="var(--accent-teal)" /> Swap {meta.label} Tool
          </div>
          <div style={{ display: 'grid', gap: 5 }}>
            {alternatives.map((alt) => {
              const isCurrent = alt.id === tool.id;
              return (
                <button
                  key={alt.id}
                  onClick={() => !isCurrent && onSwapTool(nodeId, alt)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: isCurrent ? `${meta.accent}14` : 'var(--bg-2)',
                    border: `1.5px solid ${isCurrent ? meta.accent : 'var(--border-subtle)'}`,
                    cursor: isCurrent ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: 14 }}>{alt.emoji}</span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: 'var(--text-heading)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {alt.name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-subtle)' }}>
                        {alt.difficulty || 'beginner'} · {alt.freeTierLimit?.slice(0, 26) || 'Free tier available'}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      fontFamily: 'DM Mono, monospace',
                      color: isCurrent ? meta.accent : 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    {isCurrent ? 'ACTIVE' : alt.costPerMonth || '$0'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Compatibility Status */}
        <section>
          {nodeIssues.length === 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '9px 11px',
                borderRadius: 10,
                background: 'rgba(16,185,129,0.08)',
                border: '1px solid rgba(16,185,129,0.28)',
                fontSize: 11.5,
                color: '#047857',
                lineHeight: 1.45,
              }}
            >
              <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>Plays nicely with the rest of your stack.</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 7 }}>
              {nodeIssues.map((issue) => {
                const isErr = issue.severity === 'error';
                const Icon = isErr ? XCircle : AlertTriangle;
                const color = isErr ? '#dc2626' : '#d97706';
                return (
                  <div
                    key={issue.id}
                    style={{
                      padding: '9px 11px',
                      borderRadius: 10,
                      background: isErr ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.1)',
                      border: `1px solid ${isErr ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
                      fontSize: 11.5,
                      lineHeight: 1.45,
                      color: 'var(--text)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6, fontWeight: 700, color }}>
                      <Icon size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{issue.message}</span>
                    </div>
                    {issue.suggestion && (
                      <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                        {issue.suggestion}
                      </div>
                    )}
                    {issue.fixTool && onApplyFix && (
                      <button
                        onClick={() => onApplyFix(issue.fixTool!.category, issue.fixTool!.toolId)}
                        style={{
                          marginTop: 7,
                          padding: '5px 9px',
                          borderRadius: 7,
                          border: `1px solid ${color}`,
                          background: 'var(--surface)',
                          color,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Quick Fix: {issue.fixTool.label}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Why this tool */}
        <section
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: 'var(--bg-2)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>
            Why this tool
          </div>
          <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.5 }}>
            {reason || tool.whyThisTool || meta.description}
          </div>
          {tool.freeTierLimit && (
            <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
              <strong>Free tier:</strong> {tool.freeTierLimit}
            </div>
          )}
          {tool.setupHint && (
            <div style={{ marginTop: 5, fontSize: 11, color: 'var(--accent-teal)' }}>
              <strong>Tip:</strong> {tool.setupHint}
            </div>
          )}
        </section>

        {/* AI Dev Tools for this layer */}
        <section>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--text-heading)',
              marginBottom: 7,
            }}
          >
            <Sparkles size={12} color="var(--accent-teal)" /> AI Tools for {meta.layer}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {(tool.aiDevTools || ['Cursor']).map((name) => (
              <span
                key={name}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px',
                  borderRadius: 8,
                  background: `${meta.accent}12`,
                  color: meta.accent,
                  border: `1px solid ${meta.accent}33`,
                }}
              >
                {name}
              </span>
            ))}
          </div>
          {layerAiTools.length > 0 && (
            <div style={{ display: 'grid', gap: 5, marginTop: 8 }}>
              {layerAiTools.slice(0, 2).map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    background: 'var(--bg-2)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 11,
                  }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{item.name}</div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
                    {item.reason || item.description}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Env Keys */}
        {tool.envVars && tool.envVars.length > 0 && (
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 6,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800, color: 'var(--text-heading)' }}>
                <KeyRound size={12} color="var(--accent-teal)" /> Env Variables
              </span>
              <button
                onClick={copyEnv}
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: 'var(--accent-teal)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                {copiedEnv ? <Check size={11} /> : <Copy size={11} />}
                {copiedEnv ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 9,
                background: 'var(--bg-2)',
                border: '1px solid var(--border-subtle)',
                fontFamily: 'DM Mono, monospace',
                fontSize: 10.5,
                color: 'var(--text)',
                display: 'grid',
                gap: 3,
              }}
            >
              {tool.envVars.map((envKey) => (
                <div key={envKey}>{envKey}=</div>
              ))}
            </div>
          </section>
        )}

        {/* Action Buttons */}
        <section style={{ display: 'grid', gap: 7, paddingTop: 2 }}>
          <button
            onClick={copyPrompt}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-cyan))',
              color: '#fff',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
            }}
          >
            {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
            {copiedPrompt ? 'Copied Build Prompt!' : `Copy ${tool.name} Prompt`}
          </button>

          <div style={{ display: 'flex', gap: 7 }}>
            {tool.docsUrl && (
              <a
                href={tool.docsUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 9,
                  background: 'var(--bg-2)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-heading)',
                  fontSize: 11.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                Docs <ExternalLink size={12} />
              </a>
            )}
            {!isCore && (
              <button
                onClick={() => onRemoveNode(nodeId)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 9,
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.28)',
                  color: '#dc2626',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                <Trash2 size={12} /> Remove
              </button>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}
