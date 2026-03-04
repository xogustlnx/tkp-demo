'use client'

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, ZoomIn, ZoomOut, Maximize2, X, Network } from 'lucide-react'
import {
  NODE_TYPE_COLORS,
  NODE_TYPE_LABELS,
  EDGE_TYPE_COLORS,
  EDGE_TYPE_LABELS,
  EDGE_TYPE_STYLES,
} from '@/lib/constants'
import type { NodeType, EdgeType } from '@/lib/supabase/types'

interface GraphNode {
  id: string
  type: NodeType
  title: string
  description: string | null
  metadata: Record<string, unknown>
  confidence: number
  verified: boolean
}

interface GraphEdge {
  id: string
  source: string
  target: string
  type: EdgeType
  label: string | null
  weight: number
  confidence: number
}

interface SelectedNode extends GraphNode {
  connectedEdges: GraphEdge[]
  degree: number
}

function computeDegreeMap(edges: GraphEdge[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of edges) {
    map.set(e.source, (map.get(e.source) ?? 0) + 1)
    map.set(e.target, (map.get(e.target) ?? 0) + 1)
  }
  return map
}

const NODE_BASE_SIZE = 14
const NODE_SCALE_FACTOR = 5
const NODE_MAX_SIZE = 40

export function GraphCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<unknown>(null)
  const [nodes, setNodes] = useState<GraphNode[]>([])
  const [edges, setEdges] = useState<GraphEdge[]>([])
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const degreeMap = useMemo(() => computeDegreeMap(edges), [edges])

  useEffect(() => {
    async function fetchGraph() {
      try {
        const res = await fetch('/api/ontology/traverse')
        const json = await res.json()
        if (json.success) {
          setNodes(json.data.nodes)
          setEdges(json.data.edges)
        }
      } catch {
        // silent fail
      } finally {
        setLoading(false)
      }
    }
    fetchGraph()
  }, [])

  const initGraph = useCallback(async () => {
    if (!canvasRef.current || nodes.length === 0) return

    const cytoscape = (await import('cytoscape')).default
    const fcose = (await import('cytoscape-fcose')).default

    cytoscape.use(fcose)

    const nodeSize = (id: string) => {
      const degree = degreeMap.get(id) ?? 0
      return Math.min(NODE_BASE_SIZE + degree * NODE_SCALE_FACTOR, NODE_MAX_SIZE)
    }

    const cy = cytoscape({
      container: canvasRef.current,
      elements: [
        ...nodes.map((n) => {
          const size = nodeSize(n.id)
          return {
            data: {
              id: n.id,
              label: n.title,
              nodeType: n.type,
              color: NODE_TYPE_COLORS[n.type],
              confidence: n.confidence,
              verified: n.verified,
              size,
              degree: degreeMap.get(n.id) ?? 0,
            },
          }
        }),
        ...edges.map((e) => ({
          data: {
            id: e.id,
            source: e.source,
            target: e.target,
            edgeType: e.type,
            label: e.label ?? EDGE_TYPE_LABELS[e.type] ?? e.type,
            color: EDGE_TYPE_COLORS[e.type] ?? '#475569',
            lineStyle: EDGE_TYPE_STYLES[e.type] ?? 'solid',
            weight: e.weight,
          },
        })),
      ],
      style: [
        // --- Nodes ---
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'background-opacity': 0.85,
            label: 'data(label)',
            'font-size': '9px',
            'font-family': '"Pretendard Variable", "Pretendard", system-ui, sans-serif',
            'font-weight': '500',
            color: 'rgba(220, 225, 240, 0.85)',
            'text-wrap': 'ellipsis',
            'text-max-width': '90px',
            'text-valign': 'bottom',
            'text-halign': 'center',
            'text-margin-y': 6,
            width: 'data(size)',
            height: 'data(size)',
            'border-width': 0,
            'overlay-opacity': 0,
            // glow effect via shadow
            'shadow-blur': 12,
            'shadow-color': 'data(color)',
            'shadow-opacity': 0.4,
            'shadow-offset-x': 0,
            'shadow-offset-y': 0,
            'transition-property': 'width, height, background-opacity, shadow-opacity, shadow-blur, opacity',
            'transition-duration': '0.25s',
            'transition-timing-function': 'ease-out',
          } as unknown as Record<string, string | number>,
        },
        // Hover
        {
          selector: 'node.hover',
          style: {
            'shadow-blur': 24,
            'shadow-opacity': 0.7,
            'background-opacity': 1,
            'font-size': '11px',
            color: 'rgba(240, 242, 255, 1)',
          } as unknown as Record<string, string | number>,
        },
        // Selected
        {
          selector: 'node:selected',
          style: {
            'border-width': 2,
            'border-color': '#e2e8f0',
            'border-opacity': 0.6,
            'shadow-blur': 30,
            'shadow-opacity': 0.8,
            'background-opacity': 1,
          } as unknown as Record<string, string | number>,
        },
        // Search highlight
        {
          selector: 'node.highlighted',
          style: {
            'border-width': 2,
            'border-color': '#fbbf24',
            'shadow-blur': 28,
            'shadow-color': '#fbbf24',
            'shadow-opacity': 0.6,
          } as unknown as Record<string, string | number>,
        },
        // Dimmed (when hovering over another node)
        {
          selector: 'node.dimmed',
          style: {
            opacity: 0.15,
            'shadow-opacity': 0,
          } as unknown as Record<string, string | number>,
        },
        // Neighbor highlight
        {
          selector: 'node.neighbor',
          style: {
            'shadow-blur': 20,
            'shadow-opacity': 0.6,
            'background-opacity': 1,
          } as unknown as Record<string, string | number>,
        },

        // --- Edges ---
        {
          selector: 'edge',
          style: {
            width: 0.8,
            'line-color': 'data(color)',
            'line-opacity': 0.2,
            'line-style': 'data(lineStyle)',
            'target-arrow-color': 'data(color)',
            'target-arrow-shape': 'triangle',
            'arrow-scale': 0.6,
            'curve-style': 'bezier',
            'overlay-opacity': 0,
            'transition-property': 'line-opacity, width, opacity',
            'transition-duration': '0.25s',
            'transition-timing-function': 'ease-out',
          } as unknown as Record<string, string | number>,
        },
        // Connected edge highlight
        {
          selector: 'edge.connected',
          style: {
            width: 1.5,
            'line-opacity': 0.7,
            label: 'data(label)',
            'font-size': '7px',
            'font-family': '"Pretendard Variable", "Pretendard", system-ui, sans-serif',
            'text-rotation': 'autorotate',
            'text-margin-y': -8,
            color: 'rgba(180, 190, 210, 0.7)',
            'text-background-color': 'rgba(15, 15, 30, 0.8)',
            'text-background-opacity': 0.8,
            'text-background-padding': '2px',
          } as unknown as Record<string, string | number>,
        },
        // Dimmed edge
        {
          selector: 'edge.dimmed',
          style: {
            opacity: 0.05,
          } as unknown as Record<string, string | number>,
        },
      ],
      layout: {
        name: 'fcose',
        animate: true,
        animationDuration: 1200,
        animationEasing: 'ease-out-cubic',
        randomize: true,
        quality: 'proof',
        nodeSeparation: 150,
        idealEdgeLength: 180,
        nodeRepulsion: 8000,
        edgeElasticity: 0.45,
        gravity: 0.25,
        gravityRange: 3.8,
        numIter: 5000,
        tile: true,
        tilingPaddingVertical: 20,
        tilingPaddingHorizontal: 20,
        fit: true,
        padding: 60,
      } as unknown as cytoscape.LayoutOptions,
      // Canvas settings
      minZoom: 0.15,
      maxZoom: 4,
      wheelSensitivity: 0.3,
      pixelRatio: 'auto',
    })

    // --- Hover interactions (Obsidian-style focus) ---
    cy.on('mouseover', 'node', (evt: { target: cytoscape.NodeSingular }) => {
      const node = evt.target
      const neighborhood = node.neighborhood()

      cy.elements().not(node).not(neighborhood).addClass('dimmed')
      neighborhood.edges().addClass('connected')
      neighborhood.nodes().addClass('neighbor')
      node.addClass('hover')
    })

    cy.on('mouseout', 'node', () => {
      cy.elements().removeClass('dimmed connected neighbor hover')
    })

    // --- Click interactions ---
    cy.on('tap', 'node', (evt: { target: cytoscape.NodeSingular }) => {
      const nodeId = evt.target.id()
      const node = nodes.find((n) => n.id === nodeId)
      if (node) {
        const connectedEdges = edges.filter(
          (e) => e.source === nodeId || e.target === nodeId
        )
        setSelectedNode({
          ...node,
          connectedEdges,
          degree: degreeMap.get(nodeId) ?? 0,
        })
      }
    })

    cy.on('tap', (evt: { target: unknown }) => {
      if (evt.target === cy) {
        setSelectedNode(null)
      }
    })

    cyRef.current = cy
  }, [nodes, edges, degreeMap])

  useEffect(() => {
    initGraph()
    return () => {
      if (cyRef.current && typeof (cyRef.current as { destroy: () => void }).destroy === 'function') {
        (cyRef.current as { destroy: () => void }).destroy()
      }
    }
  }, [initGraph])

  // Search
  useEffect(() => {
    const cy = cyRef.current as {
      nodes: (sel?: string) => { removeClass: (cls: string) => void }
      $: (sel: string) => { addClass: (cls: string) => void }
    } | null
    if (!cy) return

    cy.nodes().removeClass('highlighted')
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      nodes
        .filter((n) => n.title.toLowerCase().includes(query))
        .forEach((n) => {
          cy.$(`#${n.id}`).addClass('highlighted')
        })
    }
  }, [searchQuery, nodes])

  const handleZoomIn = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cy = cyRef.current as any
    if (cy) {
      const currentZoom = cy.zoom()
      cy.animate({ zoom: { level: currentZoom * 1.3, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } }, duration: 200, easing: 'ease-out-cubic' })
    }
  }

  const handleZoomOut = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cy = cyRef.current as any
    if (cy) {
      const currentZoom = cy.zoom()
      cy.animate({ zoom: { level: currentZoom / 1.3, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } }, duration: 200, easing: 'ease-out-cubic' })
    }
  }

  const handleFit = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cy = cyRef.current as any
    if (cy) cy.animate({ fit: { eles: cy.elements(), padding: 60 }, duration: 400, easing: 'ease-out-cubic' })
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#0a0a1a]">
        <div className="flex flex-col items-center gap-3">
          <Network className="size-8 text-indigo-400/60 animate-pulse" />
          <p className="text-sm text-slate-500">온톨로지 로딩 중...</p>
        </div>
      </div>
    )
  }

  if (nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center bg-[#0a0a1a]">
        <div className="text-center">
          <Network className="mx-auto size-10 text-slate-600" />
          <p className="mt-3 text-sm font-medium text-slate-400">온톨로지 데이터가 없습니다</p>
          <p className="mt-1 text-xs text-slate-600">
            문서를 업로드하거나 시드 데이터를 추가하세요
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Graph Canvas */}
      <div className="graph-canvas-container relative flex-1">
        {/* Top Controls */}
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
          <div className="graph-control-panel flex items-center gap-1 px-2">
            <Search className="size-3.5 text-slate-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="노드 검색..."
              className="h-7 w-44 border-0 bg-transparent px-1 text-xs text-slate-300 placeholder:text-slate-600 focus-visible:ring-0"
            />
          </div>
          <div className="graph-control-panel flex">
            <Button variant="ghost" size="icon" className="size-7 text-slate-500 hover:text-slate-300 hover:bg-white/5" onClick={handleZoomIn}>
              <ZoomIn className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7 text-slate-500 hover:text-slate-300 hover:bg-white/5" onClick={handleZoomOut}>
              <ZoomOut className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7 text-slate-500 hover:text-slate-300 hover:bg-white/5" onClick={handleFit}>
              <Maximize2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="absolute right-4 top-4 z-10 flex gap-1.5">
          <span className="graph-stat-badge">
            <span className="graph-stat-dot bg-indigo-400/60" />
            {nodes.length} 노드
          </span>
          <span className="graph-stat-badge">
            <span className="graph-stat-dot bg-slate-400/60" />
            {edges.length} 엣지
          </span>
        </div>

        {/* Legend */}
        <div className="graph-legend absolute bottom-4 left-4 z-10">
          {Object.entries(NODE_TYPE_LABELS).map(([key, label]) => (
            <div key={key} className="flex items-center gap-1.5">
              <div
                className="size-2 rounded-full"
                style={{
                  backgroundColor: NODE_TYPE_COLORS[key as NodeType],
                  boxShadow: `0 0 6px ${NODE_TYPE_COLORS[key as NodeType]}80`,
                }}
              />
              <span className="text-[10px] text-slate-500">{label}</span>
            </div>
          ))}
        </div>

        <div ref={canvasRef} className="size-full" />
      </div>

      {/* Detail Panel */}
      {selectedNode && (
        <div className="graph-detail-panel w-72 shrink-0 animate-slide-in-right">
          <ScrollArea className="h-full">
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <Badge
                  className="text-[10px] font-medium border-0"
                  style={{
                    backgroundColor: `${NODE_TYPE_COLORS[selectedNode.type]}20`,
                    color: NODE_TYPE_COLORS[selectedNode.type],
                  }}
                >
                  {NODE_TYPE_LABELS[selectedNode.type]}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 text-slate-500 hover:text-slate-300"
                  onClick={() => setSelectedNode(null)}
                >
                  <X className="size-3" />
                </Button>
              </div>

              <h3 className="mt-3 text-sm font-semibold text-slate-200">{selectedNode.title}</h3>
              {selectedNode.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {selectedNode.description}
                </p>
              )}

              {/* Metrics */}
              <div className="mt-3 flex items-center gap-2">
                <div className="graph-metric-badge">
                  <span className="text-slate-500">신뢰도</span>
                  <span className="text-slate-300">{Math.round(selectedNode.confidence * 100)}%</span>
                </div>
                <div className="graph-metric-badge">
                  <span className="text-slate-500">연결</span>
                  <span className="text-slate-300">{selectedNode.degree}</span>
                </div>
                {selectedNode.verified && (
                  <div className="graph-metric-badge">
                    <span className="text-emerald-400">검증됨</span>
                  </div>
                )}
              </div>

              {/* Edges */}
              <div className="mt-4">
                <h4 className="text-[10px] font-medium uppercase tracking-wider text-slate-600">
                  관계 ({selectedNode.connectedEdges.length})
                </h4>
                <div className="mt-2 flex flex-col gap-1">
                  {selectedNode.connectedEdges.map((edge) => {
                    const isSource = edge.source === selectedNode.id
                    const otherNodeId = isSource ? edge.target : edge.source
                    const otherNode = nodes.find((n) => n.id === otherNodeId)
                    return (
                      <div
                        key={edge.id}
                        className="graph-edge-item group cursor-pointer"
                        onClick={() => {
                          if (otherNode) {
                            const connectedEdges = edges.filter(
                              (e) => e.source === otherNode.id || e.target === otherNode.id
                            )
                            setSelectedNode({
                              ...otherNode,
                              connectedEdges,
                              degree: degreeMap.get(otherNode.id) ?? 0,
                            })
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const cy = cyRef.current as any
                            if (cy) {
                              cy.nodes().unselect()
                              cy.$(`#${otherNode.id}`).select()
                              cy.animate({
                                center: { eles: cy.$(`#${otherNode.id}`) },
                                duration: 300,
                                easing: 'ease-out-cubic',
                              })
                            }
                          }
                        }}
                      >
                        <span className="text-[10px] text-slate-600">{isSource ? '→' : '←'}</span>
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: `${EDGE_TYPE_COLORS[edge.type]}99` }}
                        >
                          {EDGE_TYPE_LABELS[edge.type] ?? edge.type}
                        </span>
                        <span className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors truncate">
                          {otherNode?.title ?? otherNodeId.slice(0, 8)}
                        </span>
                      </div>
                    )
                  })}
                  {selectedNode.connectedEdges.length === 0 && (
                    <p className="text-[11px] text-slate-600 italic">
                      연결된 관계가 없습니다
                    </p>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
