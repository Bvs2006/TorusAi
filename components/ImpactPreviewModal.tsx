'use client';

import { ArrowRight, CheckCircle2, KeyRound, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import type { StackChangeItem } from '@/app/api/ai/rebuild-plan/route';

export interface RebuildDiffPreview {
  changes: StackChangeItem[];
  addedEnv: string[];
  removedEnv: string[];
  costDelta: {
    fromUsd: number;
    toUsd: number;
    fromLabel: string;
    toLabel: string;
  };
  affectedPhaseNumbers: number[];
}

interface ImpactPreviewModalProps {
  open: boolean;
  loadingPreview: boolean;
  rebuilding: boolean;
  savingOnly: boolean;
  diff: RebuildDiffPreview | null;
  onClose: () => void;
  onSaveOnly: () => void;
  onSaveAndRebuild: () => void;
}

export default function ImpactPreviewModal({
  open,
  loadingPreview,
  rebuilding,
  savingOnly,
  diff,
  onClose,
  onSaveOnly,
  onSaveAndRebuild,
}: ImpactPreviewModalProps) {
  if (!open) return null;

  const busy = rebuilding || savingOnly;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={() => !busy && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 520,
          background: 'var(--surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 18,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-teal)', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7 }}>
              <Sparkles size={13} /> Stack Impact Preview
            </div>
            <h2 style={{ margin: '4px 0 0', fontFamily: 'Syne, sans-serif', fontSize: 18, fontWeight: 800, color: 'var(--text-heading)' }}>
              Update Development Plan?
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-2)',
              color: 'var(--text-muted)',
              cursor: busy ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 20, display: 'grid', gap: 14, maxHeight: '65vh', overflowY: 'auto' }}>
          {loadingPreview || !diff ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              Calculating impact on phases, cost &amp; env variables...
            </div>
          ) : (
            <>
              {/* Tool Changes */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Tool Changes ({diff.changes.length})
                </div>
                {diff.changes.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '9px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border-subtle)' }}>
                    Layout/wiring changed — same tools selected. You can still regenerate your 7-phase roadmap to refresh prompts.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 6 }}>
                    {diff.changes.map((ch) => (
                      <div
                        key={`${ch.category}-${ch.type}`}
                        style={{
                          padding: '8px 11px',
                          borderRadius: 10,
                          background: 'var(--bg-2)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent-teal)', minWidth: 74 }}>
                          {ch.category}
                        </span>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', fontWeight: 700, color: 'var(--text-heading)' }}>
                          {ch.type === 'swapped' && (
                            <>
                              <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontWeight: 600 }}>{ch.fromName}</span>
                              <ArrowRight size={12} color="var(--accent-teal)" />
                              <span>{ch.toName}</span>
                            </>
                          )}
                          {ch.type === 'added' && <span style={{ color: '#059669' }}>+ {ch.toName}</span>}
                          {ch.type === 'removed' && <span style={{ color: '#dc2626' }}>− {ch.fromName}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cost & Affected Phases */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                    Est. Monthly Cost
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-heading)', marginTop: 4, fontFamily: 'DM Mono, monospace' }}>
                    ${diff.costDelta.fromUsd} → ${diff.costDelta.toUsd}/mo
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                    Phases Impacted
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-heading)', marginTop: 4 }}>
                    Phase {diff.affectedPhaseNumbers.join(', ')}
                  </div>
                </div>
              </div>

              {/* Env Variables Delta */}
              {(diff.addedEnv.length > 0 || diff.removedEnv.length > 0) && (
                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800, color: 'var(--text-heading)', marginBottom: 6 }}>
                    <KeyRound size={12} color="var(--accent-teal)" /> Env Variable Changes
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontFamily: 'DM Mono, monospace', fontSize: 10.5 }}>
                    {diff.addedEnv.map((k) => (
                      <span key={`add-${k}`} style={{ padding: '2px 7px', borderRadius: 6, background: 'rgba(16,185,129,0.12)', color: '#059669' }}>
                        + {k}
                      </span>
                    ))}
                    {diff.removedEnv.map((k) => (
                      <span key={`rem-${k}`} style={{ padding: '2px 7px', borderRadius: 6, background: 'rgba(239,68,68,0.1)', color: '#dc2626', textDecoration: 'line-through' }}>
                        − {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                <CheckCircle2 size={14} color="var(--accent-teal)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Rebuilding updates your 7 phases in Firestore and clears outdated Cockpit prompts so every step uses your new stack.
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-2)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={onSaveOnly}
            disabled={busy || loadingPreview}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface)',
              color: 'var(--text-heading)',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: busy ? 'not-allowed' : 'pointer',
              opacity: busy ? 0.65 : 1,
            }}
          >
            {savingOnly ? 'Saving...' : 'Save Stack Only'}
          </button>
          <button
            onClick={onSaveAndRebuild}
            disabled={busy || loadingPreview}
            style={{
              padding: '9px 16px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, var(--accent-teal), var(--accent-cyan))',
              color: '#fff',
              fontSize: 12.5,
              fontWeight: 800,
              cursor: busy ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              opacity: busy ? 0.75 : 1,
            }}
          >
            {rebuilding ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <RefreshCw size={14} />
            )}
            {rebuilding ? 'Rebuilding 7 Phases...' : 'Save & Rebuild Plan'}
          </button>
        </div>
      </div>
    </div>
  );
}
