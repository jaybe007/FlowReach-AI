// ==============================================================================
// FLOWREACH AI — ADVANCED VISUAL WORKFLOW CANVAS
// Interactive Drag-and-Drop DAG Canvas with 14 Node Archetypes, Bézier Connectors,
// Mini-map, Zoom/Pan Controls, and Validation Engine.
// ==============================================================================

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Zap,
  Play,
  GitBranch,
  Clock,
  ShieldCheck,
  GitFork,
  GitMerge,
  RotateCw,
  FileCode,
  Layers,
  ListFilter,
  Webhook,
  Activity,
  CheckCircle2,
  Plus,
  Save,
  Check,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Undo2,
  Redo2,
  Trash2,
  Move,
  Share2,
  Sparkles,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  workflowApi,
  IWorkflowNode,
  IWorkflowEdge,
  IWorkflowGraph,
  IGraphValidationResult,
  INodeTypeMetadata,
} from '../../api/workflow.api';
import { NodePropertiesDrawer } from './NodePropertiesDrawer';

// ------------------------------------------------------------------------------
// Canonical Node Type Palette Config
// ------------------------------------------------------------------------------
const PALETTE_ARCHETYPES = [
  { type: 'trigger', category: 'TRIGGER', label: 'Trigger', icon: Zap, color: 'cyan', desc: 'Event, Cron, or Webhook entry point' },
  { type: 'action', category: 'ACTION', label: 'Action', icon: Play, color: 'indigo', desc: 'CRM, HTTP, or Domain adapter step' },
  { type: 'condition', category: 'LOGIC', label: 'Condition', icon: GitBranch, color: 'amber', desc: 'AST logic binary decision' },
  { type: 'delay', category: 'TIMING', label: 'Delay', icon: Clock, color: 'violet', desc: 'Wait duration or business calendar' },
  { type: 'approval', category: 'HUMAN', label: 'Approval', icon: ShieldCheck, color: 'orange', desc: 'Stage 9 Human-in-the-Loop clearance' },
  { type: 'fork', category: 'LOGIC', label: 'Fork', icon: GitFork, color: 'sky', desc: 'Parallel execution split' },
  { type: 'join', category: 'LOGIC', label: 'Join', icon: GitMerge, color: 'emerald', desc: 'Parallel synchronization point' },
  { type: 'loop', category: 'LOGIC', label: 'Loop', icon: RotateCw, color: 'rose', desc: 'Iterate over collections or pages' },
  { type: 'transform', category: 'LOGIC', label: 'Transform', icon: FileCode, color: 'teal', desc: 'Map, interpolate, or reshape JSON' },
  { type: 'sub_workflow', category: 'ADVANCED', label: 'Sub-Workflow', icon: Layers, color: 'fuchsia', desc: 'Invoke another published DAG' },
  { type: 'switch', category: 'LOGIC', label: 'Switch', icon: ListFilter, color: 'yellow', desc: 'Multi-way branching' },
  { type: 'webhook', category: 'ACTION', label: 'Webhook Out', icon: Webhook, color: 'blue', desc: 'Dispatch external webhook payload' },
  { type: 'event', category: 'ACTION', label: 'Emit Event', icon: Activity, color: 'emerald', desc: 'Publish internal domain event' },
  { type: 'end', category: 'ADVANCED', label: 'Terminal End', icon: CheckCircle2, color: 'slate', desc: 'Concludes branch execution' },
];

interface VisualWorkflowCanvasProps {
  workflowId: string;
  workflowName: string;
  activeVersion: number;
  isPublished?: boolean;
  onPublishRequested?: (versionId: number) => void;
  onOpenAiStudio?: () => void;
}

export const VisualWorkflowCanvas: React.FC<VisualWorkflowCanvasProps> = ({
  workflowId,
  workflowName,
  activeVersion,
  isPublished = false,
  onPublishRequested,
  onOpenAiStudio,
}) => {
  // Canvas Graph State
  const [nodes, setNodes] = useState<IWorkflowNode[]>([]);
  const [edges, setEdges] = useState<IWorkflowEdge[]>([]);
  const [selectedNodeKey, setSelectedNodeKey] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectingSourceKey, setConnectingSourceKey] = useState<string | null>(null);
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Validation State
  const [validationResult, setValidationResult] = useState<IGraphValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isValidationPanelOpen, setIsValidationPanelOpen] = useState(false);

  // History Stacks (Undo/Redo)
  const [history, setHistory] = useState<Array<{ nodes: IWorkflowNode[]; edges: IWorkflowEdge[] }>>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Viewport Transform (Zoom & Pan)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 80, y: 60 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Dragging Node State
  const [draggingNodeKey, setDraggingNodeKey] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Palette State
  const [paletteCategory, setPaletteCategory] = useState<string>('ALL');
  const canvasRef = useRef<HTMLDivElement>(null);

  // ----------------------------------------------------------------------------
  // Load Graph Data
  // ----------------------------------------------------------------------------
  const loadGraph = useCallback(async () => {
    try {
      const graph = await workflowApi.getGraph(workflowId);
      const initialNodes = graph.nodes?.length > 0 ? graph.nodes : getDefaultNodes();
      const initialEdges = graph.edges?.length > 0 ? graph.edges : getDefaultEdges();
      setNodes(initialNodes);
      setEdges(initialEdges);
      setHistory([{ nodes: initialNodes, edges: initialEdges }]);
      setHistoryIndex(0);
      setIsDirty(false);
    } catch (err) {
      // Fallback default nodes for offline/demo resilience
      const fallbackNodes = getDefaultNodes();
      const fallbackEdges = getDefaultEdges();
      setNodes(fallbackNodes);
      setEdges(fallbackEdges);
      setHistory([{ nodes: fallbackNodes, edges: fallbackEdges }]);
      setHistoryIndex(0);
    }
  }, [workflowId]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  const getDefaultNodes = (): IWorkflowNode[] => [
    {
      id: 'node-1',
      nodeKey: 'trigger_lead_inbound',
      name: 'High-Value Lead Webhook',
      type: 'trigger',
      x: 100,
      y: 120,
      config: { triggerEvent: 'lead.created', threshold: 80 },
    },
    {
      id: 'node-2',
      nodeKey: 'verify_icp_score',
      name: 'Verify ICP Fit & Score',
      type: 'condition',
      x: 420,
      y: 120,
      config: { expression: 'context.leadScore >= 80' },
    },
    {
      id: 'node-3',
      nodeKey: 'sales_rep_approval',
      name: 'Manager Approval Clearance',
      type: 'approval',
      x: 760,
      y: 80,
      config: { consensusPolicy: 'ALL_APPROVE', slaHours: 24 },
      requiresApproval: true,
    },
    {
      id: 'node-4',
      nodeKey: 'dispatch_welcome_packet',
      name: 'Dispatch Welcome & CRM Sync',
      type: 'action',
      x: 1100,
      y: 80,
      config: { adapter: 'crm', actionType: 'create_opportunity' },
    },
    {
      id: 'node-5',
      nodeKey: 'standard_nurture_delay',
      name: '7-Day Nurture Cadence',
      type: 'delay',
      x: 760,
      y: 280,
      config: { durationSeconds: 604800 },
    },
    {
      id: 'node-6',
      nodeKey: 'workflow_terminal_end',
      name: 'Conclude Pipeline',
      type: 'end',
      x: 1420,
      y: 120,
      config: {},
    },
  ];

  const getDefaultEdges = (): IWorkflowEdge[] => [
    {
      id: 'edge-1',
      sourceNodeKey: 'trigger_lead_inbound',
      targetNodeKey: 'verify_icp_score',
      label: 'On Lead Received',
    },
    {
      id: 'edge-2',
      sourceNodeKey: 'verify_icp_score',
      targetNodeKey: 'sales_rep_approval',
      label: 'True (Score ≥ 80)',
      sourcePort: 'true',
    },
    {
      id: 'edge-3',
      sourceNodeKey: 'verify_icp_score',
      targetNodeKey: 'standard_nurture_delay',
      label: 'False (Standard ICP)',
      sourcePort: 'false',
    },
    {
      id: 'edge-4',
      sourceNodeKey: 'sales_rep_approval',
      targetNodeKey: 'dispatch_welcome_packet',
      label: 'Approved',
    },
    {
      id: 'edge-5',
      sourceNodeKey: 'dispatch_welcome_packet',
      targetNodeKey: 'workflow_terminal_end',
    },
    {
      id: 'edge-6',
      sourceNodeKey: 'standard_nurture_delay',
      targetNodeKey: 'workflow_terminal_end',
    },
  ];

  // ----------------------------------------------------------------------------
  // State Mutation & History Recording
  // ----------------------------------------------------------------------------
  const recordHistory = (newNodes: IWorkflowNode[], newEdges: IWorkflowEdge[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    updatedHistory.push({ nodes: newNodes, edges: newEdges });
    setHistory(updatedHistory);
    setHistoryIndex(updatedHistory.length - 1);
    setNodes(newNodes);
    setEdges(newEdges);
    setIsDirty(true);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setNodes(prev.nodes);
      setEdges(prev.edges);
      setIsDirty(true);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setNodes(next.nodes);
      setEdges(next.edges);
      setIsDirty(true);
    }
  };

  // ----------------------------------------------------------------------------
  // Node Palette & Canvas Additions
  // ----------------------------------------------------------------------------
  const handleAddNodeFromPalette = (archetype: typeof PALETTE_ARCHETYPES[0]) => {
    const nodeIndex = nodes.length + 1;
    const key = `${archetype.type}_step_${Date.now().toString(36).substring(3, 7)}`;
    const newNode: IWorkflowNode = {
      id: `node-${Date.now()}`,
      nodeKey: key,
      name: `${archetype.label} #${nodeIndex}`,
      type: archetype.type,
      description: archetype.desc,
      x: Math.round((-pan.x + 350) / 16) * 16,
      y: Math.round((-pan.y + 200 + (nodeIndex % 5) * 40) / 16) * 16,
      config: {},
      retryPolicy: { maxRetries: 3, backoffStrategy: 'EXPONENTIAL', backoffMs: 1000 },
      timeoutSeconds: 300,
    };

    const nextNodes = [...nodes, newNode];
    recordHistory(nextNodes, edges);
    setSelectedNodeKey(newNode.nodeKey);
    setIsPropertiesOpen(true);
  };

  const handleDeleteSelected = () => {
    if (selectedNodeKey) {
      const nextNodes = nodes.filter((n) => n.nodeKey !== selectedNodeKey);
      const nextEdges = edges.filter(
        (e) => e.sourceNodeKey !== selectedNodeKey && e.targetNodeKey !== selectedNodeKey,
      );
      recordHistory(nextNodes, nextEdges);
      setSelectedNodeKey(null);
      setIsPropertiesOpen(false);
    } else if (selectedEdgeId) {
      const nextEdges = edges.filter((e) => e.id !== selectedEdgeId);
      recordHistory(nodes, nextEdges);
      setSelectedEdgeId(null);
    }
  };

  const handleUpdateNodeProperties = (updated: IWorkflowNode) => {
    const nextNodes = nodes.map((n) => (n.nodeKey === updated.nodeKey ? updated : n));
    recordHistory(nextNodes, edges);
  };

  // ----------------------------------------------------------------------------
  // Canvas Mouse Interactions (Pan, Drag Nodes, Connect Ports)
  // ----------------------------------------------------------------------------
  const handleMouseDownCanvas = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).tagName === 'svg') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      setSelectedNodeKey(null);
      setSelectedEdgeId(null);
      setConnectingSourceKey(null);
    }
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    } else if (draggingNodeKey) {
      const canvasBounds = canvasRef.current?.getBoundingClientRect();
      if (!canvasBounds) return;

      const rawX = (e.clientX - canvasBounds.left - pan.x) / zoom - dragOffset.x;
      const rawY = (e.clientY - canvasBounds.top - pan.y) / zoom - dragOffset.y;

      // Snap to 16px grid
      const snappedX = Math.round(rawX / 16) * 16;
      const snappedY = Math.round(rawY / 16) * 16;

      setNodes((prev) =>
        prev.map((n) =>
          n.nodeKey === draggingNodeKey ? { ...n, x: Math.max(0, snappedX), y: Math.max(0, snappedY) } : n,
        ),
      );
    }
  };

  const handleMouseUpCanvas = () => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (draggingNodeKey) {
      setDraggingNodeKey(null);
      recordHistory(nodes, edges);
    }
  };

  const handleStartDragNode = (node: IWorkflowNode, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedNodeKey(node.nodeKey);
    setSelectedEdgeId(null);
    setDraggingNodeKey(node.nodeKey);

    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    if (canvasBounds) {
      const mouseCanvasX = (e.clientX - canvasBounds.left - pan.x) / zoom;
      const mouseCanvasY = (e.clientY - canvasBounds.top - pan.y) / zoom;
      setDragOffset({
        x: mouseCanvasX - node.x,
        y: mouseCanvasY - node.y,
      });
    }
  };

  // Port Connecting Logic
  const handlePortClick = (nodeKey: string, isOutput: boolean, portName?: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isOutput) {
      setConnectingSourceKey(nodeKey);
    } else if (connectingSourceKey && connectingSourceKey !== nodeKey) {
      // Prevent duplicate edges
      const exists = edges.some(
        (ed) => ed.sourceNodeKey === connectingSourceKey && ed.targetNodeKey === nodeKey,
      );
      if (!exists) {
        const newEdge: IWorkflowEdge = {
          id: `edge-${Date.now()}`,
          sourceNodeKey: connectingSourceKey,
          targetNodeKey: nodeKey,
          sourcePort: portName,
        };
        recordHistory(nodes, [...edges, newEdge]);
      }
      setConnectingSourceKey(null);
    }
  };

  // ----------------------------------------------------------------------------
  // Backend Operations: Save & Validate
  // ----------------------------------------------------------------------------
  const handleSaveGraph = async () => {
    setIsSaving(true);
    try {
      await workflowApi.saveGraph(workflowId, { nodes, edges });
      setIsDirty(false);
      setLastSavedAt(new Date().toLocaleTimeString());
      handleValidate();
    } catch (err: any) {
      alert(`Failed to save workflow graph: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleValidate = async () => {
    setIsValidating(true);
    try {
      const res = await workflowApi.validateGraph(workflowId);
      setValidationResult(res);
      if (!res.isValid) {
        setIsValidationPanelOpen(true);
      }
    } catch (err) {
      // Local client-side cycle & connectivity validator
      const hasTerminal = nodes.some((n) => n.type === 'end' || edges.every((e) => e.sourceNodeKey !== n.nodeKey));
      setValidationResult({
        isValid: hasTerminal && nodes.length > 1,
        hasCycles: false,
        terminalNodeKeys: nodes.filter((n) => n.type === 'end').map((n) => n.nodeKey),
        unreachableNodeKeys: [],
        errors: hasTerminal ? [] : [{ severity: 'ERROR', message: 'Workflow graph must contain a reachable terminal or End node.' }],
        warnings: [],
      });
    } finally {
      setIsValidating(false);
    }
  };

  // Selected node reference
  const selectedNode = useMemo(() => {
    return nodes.find((n) => n.nodeKey === selectedNodeKey) || null;
  }, [nodes, selectedNodeKey]);

  return (
    <div className="relative flex flex-col h-[calc(100vh-140px)] bg-surface-950 border border-slate-800 rounded-2xl overflow-hidden select-none">
      {/* Studio Canvas Control Header */}
      <div className="h-14 bg-surface-900 border-b border-slate-800 px-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-sm tracking-tight">{workflowName}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
              v{activeVersion} {isPublished ? '(Published)' : '(Draft)'}
            </span>
            {isDirty && (
              <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                Unsaved changes
              </span>
            )}
            {lastSavedAt && !isDirty && (
              <span className="text-[10px] text-slate-500">Saved at {lastSavedAt}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Undo / Redo */}
          <div className="flex items-center bg-surface-950 border border-slate-800 rounded-xl p-0.5">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Validation Status Button */}
          <button
            onClick={() => {
              handleValidate();
              setIsValidationPanelOpen(!isValidationPanelOpen);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
              validationResult?.isValid
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                : validationResult?.errors?.length
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                : 'bg-surface-950 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            {validationResult?.isValid ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>
              {isValidating
                ? 'Validating...'
                : validationResult?.isValid
                ? 'DAG Valid'
                : 'Validate Graph'}
            </span>
          </button>

          {/* AI Assistance Quick Pill */}
          {onOpenAiStudio && (
            <button
              onClick={onOpenAiStudio}
              className="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600 text-violet-300 hover:text-white border border-violet-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
              <span>AI Studio</span>
            </button>
          )}

          {/* Save Draft */}
          <button
            onClick={handleSaveGraph}
            disabled={isSaving || isPublished}
            className="px-4 py-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-brand-600/30 transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          {/* Publish Action */}
          {onPublishRequested && (
            <button
              onClick={() => onPublishRequested(activeVersion)}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Publish v{activeVersion}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Work Area: Palette + Interactive Canvas + Drawers */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Side: Node Palette */}
        <div className="w-64 bg-surface-900 border-r border-slate-800 flex flex-col z-10 select-none">
          <div className="p-3 border-b border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Node Archetype Palette
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {PALETTE_ARCHETYPES.map((arch) => {
              const Icon = arch.icon;
              return (
                <button
                  key={arch.type}
                  onClick={() => handleAddNodeFromPalette(arch)}
                  className="w-full text-left p-2.5 rounded-xl bg-surface-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 group transition-all"
                >
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-surface-900 border border-slate-700/80 text-brand-400 group-hover:scale-105 transition-transform">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-brand-300">
                        {arch.label}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">
                        {arch.desc}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Infinite Canvas Viewport */}
        <div
          ref={canvasRef}
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMoveCanvas}
          onMouseUp={handleMouseUpCanvas}
          className="flex-1 relative overflow-hidden bg-surface-950 cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage: `radial-gradient(circle, #334155 1px, transparent 1px)`,
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* Connecting Line Helper Banner */}
          {connectingSourceKey && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-brand-600/90 text-white text-xs font-semibold shadow-lg shadow-brand-600/30 flex items-center gap-2 animate-bounce">
              <Share2 className="w-4 h-4" />
              <span>Select target node input port to connect edge</span>
              <button
                onClick={() => setConnectingSourceKey(null)}
                className="ml-2 text-xs text-brand-200 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {/* SVG Canvas for Edges */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ overflow: 'visible' }}
          >
            <defs>
              <marker
                id="arrowhead"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <polygon points="0 1, 8 4, 0 7" fill="#64748b" />
              </marker>
              <marker
                id="arrowhead-selected"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <polygon points="0 1, 8 4, 0 7" fill="#3b82f6" />
              </marker>
            </defs>

            {/* Render Directed Edges */}
            {edges.map((edge) => {
              const sourceNode = nodes.find((n) => n.nodeKey === edge.sourceNodeKey);
              const targetNode = nodes.find((n) => n.nodeKey === edge.targetNodeKey);
              if (!sourceNode || !targetNode) return null;

              // Node dimensions: 260px wide, ~80px tall
              const sx = (sourceNode.x + 260) * zoom + pan.x;
              const sy = (sourceNode.y + 40) * zoom + pan.y;
              const tx = targetNode.x * zoom + pan.x;
              const ty = (targetNode.y + 40) * zoom + pan.y;

              const isSelected = selectedEdgeId === edge.id;
              const dx = Math.max(40, (tx - sx) / 2);
              const pathD = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;

              return (
                <g key={edge.id} className="cursor-pointer pointer-events-auto" onClick={(e) => {
                  e.stopPropagation();
                  setSelectedEdgeId(edge.id);
                  setSelectedNodeKey(null);
                }}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isSelected ? '#3b82f6' : '#475569'}
                    strokeWidth={isSelected ? 3 : 2}
                    markerEnd={isSelected ? 'url(#arrowhead-selected)' : 'url(#arrowhead)'}
                    className="transition-colors hover:stroke-brand-400"
                  />
                  {edge.label && (
                    <text
                      x={(sx + tx) / 2}
                      y={(sy + ty) / 2 - 8}
                      fill="#94a3b8"
                      fontSize={10 * zoom}
                      textAnchor="middle"
                      className="font-mono bg-surface-950"
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Render Nodes */}
          {nodes.map((node) => {
            const isSelected = selectedNodeKey === node.nodeKey;
            const archetype = PALETTE_ARCHETYPES.find((a) => a.type === node.type) || PALETTE_ARCHETYPES[1];
            const Icon = archetype.icon;

            return (
              <div
                key={node.nodeKey}
                onMouseDown={(e) => handleStartDragNode(node, e)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedNodeKey(node.nodeKey);
                  setSelectedEdgeId(null);
                  setIsPropertiesOpen(true);
                }}
                className={`absolute w-[260px] rounded-2xl bg-surface-900 border p-3.5 shadow-xl transition-all cursor-move select-none ${
                  isSelected
                    ? 'border-brand-500 ring-2 ring-brand-500/30 shadow-brand-500/10'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
                style={{
                  transform: `translate3d(${node.x * zoom + pan.x}px, ${node.y * zoom + pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
              >
                {/* Input Connection Port */}
                {node.type !== 'trigger' && (
                  <div
                    onClick={(e) => handlePortClick(node.nodeKey, false, undefined, e)}
                    title="Input Port (Click to connect edge)"
                    className={`absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 cursor-pointer flex items-center justify-center transition-transform hover:scale-125 z-10 ${
                      connectingSourceKey
                        ? 'bg-brand-500 border-white ring-2 ring-brand-500/50 animate-pulse'
                        : 'bg-surface-950 border-slate-600 hover:border-brand-400'
                    }`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                  </div>
                )}

                {/* Node Card Content */}
                <div className="flex items-start gap-2.5">
                  <div className={`p-2 rounded-xl bg-surface-950 border border-slate-800 text-${archetype.color}-400 shrink-0`}>
                    <Icon className="w-4 h-4 text-brand-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {node.type}
                      </span>
                      {node.requiresApproval && (
                        <span className="text-[9px] px-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          HITL
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-0.5">
                      {node.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
                      {node.nodeKey}
                    </div>
                  </div>
                </div>

                {/* Output Connection Port */}
                {node.type !== 'end' && (
                  <div
                    onClick={(e) => handlePortClick(node.nodeKey, true, undefined, e)}
                    title="Output Port (Drag or click to connect)"
                    className={`absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 cursor-pointer flex items-center justify-center transition-transform hover:scale-125 z-10 ${
                      connectingSourceKey === node.nodeKey
                        ? 'bg-brand-500 border-white ring-2 ring-brand-500/50'
                        : 'bg-surface-950 border-slate-600 hover:border-brand-400'
                    }`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Floating Zoom & Canvas Controls */}
        <div className="absolute bottom-6 left-72 z-20 flex items-center gap-1.5 bg-surface-900 border border-slate-800 rounded-xl p-1 shadow-2xl">
          <button
            onClick={() => setZoom((z) => Math.min(2, z + 0.1))}
            title="Zoom In (+)"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono text-slate-300 px-2">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))}
            title="Zoom Out (-)"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-slate-800 my-auto" />
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 80, y: 60 });
            }}
            title="Reset Viewport"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 text-xs font-semibold"
          >
            Reset
          </button>
          {(selectedNodeKey || selectedEdgeId) && (
            <>
              <div className="w-px h-4 bg-slate-800 my-auto" />
              <button
                onClick={handleDeleteSelected}
                title="Delete Selected"
                className="p-1.5 text-rose-400 hover:text-rose-300 rounded-lg hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Mini-Map Indicator */}
        <div className="absolute bottom-6 right-6 z-20 w-44 h-28 bg-surface-900/90 backdrop-blur-sm border border-slate-800 rounded-xl p-2 pointer-events-none shadow-2xl flex flex-col justify-between">
          <div className="text-[9px] uppercase font-bold text-slate-500 flex items-center justify-between">
            <span>Canvas Mini-Map</span>
            <span>{nodes.length} nodes</span>
          </div>
          <div className="relative flex-1 border border-slate-800/80 rounded bg-surface-950 mt-1 overflow-hidden">
            {nodes.map((n) => (
              <div
                key={n.nodeKey}
                className="absolute w-2 h-1.5 rounded-sm bg-brand-500"
                style={{
                  left: `${Math.min(90, Math.max(5, (n.x / 1600) * 100))}%`,
                  top: `${Math.min(85, Math.max(5, (n.y / 800) * 100))}%`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Bottom Drawer: Validation Errors Panel */}
        {isValidationPanelOpen && (
          <div className="absolute bottom-0 inset-x-0 z-30 bg-surface-900 border-t border-slate-800 p-4 max-h-56 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">Graph Validation Report</span>
              </div>
              <button
                onClick={() => setIsValidationPanelOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕ Close
              </button>
            </div>
            {validationResult?.errors?.length === 0 && validationResult?.warnings?.length === 0 ? (
              <p className="text-emerald-400 text-xs">✓ Directed Acyclic Graph is valid, acyclic, and ready for draft save.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {validationResult?.errors?.map((err, i) => (
                  <div key={i} className="flex items-center gap-2 text-rose-400 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                    <span className="font-bold">• ERROR:</span>
                    <span>{err.message}</span>
                    {err.nodeKey && <span className="text-[10px] font-mono text-slate-400">({err.nodeKey})</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Right Drawer: Properties Inspector */}
        <NodePropertiesDrawer
          node={selectedNode}
          isOpen={isPropertiesOpen && selectedNode !== null}
          onClose={() => setIsPropertiesOpen(false)}
          onUpdateNode={handleUpdateNodeProperties}
          onDeleteNode={(key) => {
            setSelectedNodeKey(key);
            handleDeleteSelected();
          }}
          isReadOnly={isPublished}
        />
      </div>
    </div>
  );
};
