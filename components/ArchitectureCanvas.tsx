'use client';

import { useCallback, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type OnEdgesChange,
  type OnNodesChange,
} from 'reactflow';
import 'reactflow/dist/style.css';
import ArchitectureNode from '@/components/ArchitectureNode';
import type { StackNodeData } from '@/lib/architecture-graph';
import { getCategoryMeta, getToolById, type TechTool } from '@/lib/tools-data';

interface ArchitectureCanvasProps {
  nodes: Node<StackNodeData>[];
  edges: Edge[];
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: (connection: Connection) => void;
  onSelectNode: (nodeId: string | null) => void;
  onDropTool: (tool: TechTool, position: { x: number; y: number }) => void;
}

function InnerCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectNode,
  onDropTool,
}: ArchitectureCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition } = useReactFlow();

  const nodeTypes = useMemo(() => ({ architectureNode: ArchitectureNode }), []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const toolId = e.dataTransfer.getData('application/torus-tool-id');
      if (!toolId) return;
      const tool = getToolById(toolId);
      if (!tool) return;

      const position = screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      onDropTool(tool, position);
    },
    [onDropTool, screenToFlowPosition]
  );

  return (
    <div
      ref={wrapperRef}
      style={{ width: '100%', height: '100%', position: 'relative', background: 'var(--bg)' }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => onSelectNode(node.id)}
        onPaneClick={() => onSelectNode(null)}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        minZoom={0.35}
        maxZoom={1.6}
        deleteKeyCode={['Backspace', 'Delete']}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.25} color="var(--dot-color)" />
        <Controls
          position="bottom-left"
          showInteractive={false}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 10,
            overflow: 'hidden',
            boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
          }}
        />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(n) => {
            const data = n.data as StackNodeData | undefined;
            if (!data) return '#0f766e';
            if (data.compatStatus === 'error') return '#ef4444';
            if (data.compatStatus === 'warn') return '#f59e0b';
            return getCategoryMeta(data.category).accent;
          }}
          maskColor="rgba(15, 23, 42, 0.08)"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 10,
          }}
        />
      </ReactFlow>

      {/* Subtle column lane legend across top of canvas */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          borderRadius: 999,
          background: 'var(--surface-overlay)',
          border: '1px solid var(--border-subtle)',
          backdropFilter: 'blur(8px)',
          fontSize: 10.5,
          fontWeight: 700,
          color: 'var(--text-muted)',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      >
        <span style={{ color: '#6366f1' }}>● UI</span>
        <span style={{ opacity: 0.4 }}>→</span>
        <span style={{ color: '#f97316' }}>● Auth &amp; API</span>
        <span style={{ opacity: 0.4 }}>→</span>
        <span style={{ color: '#06b6d4' }}>● Data &amp; AI</span>
        <span style={{ opacity: 0.4 }}>→</span>
        <span style={{ color: '#10b981' }}>● Ship &amp; Ops</span>
      </div>
    </div>
  );
}

export default function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerCanvas {...props} />
    </ReactFlowProvider>
  );
}
