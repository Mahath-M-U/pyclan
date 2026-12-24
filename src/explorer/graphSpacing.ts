import type { Graph } from './types'

/** Opens up a hand-placed starter graph while keeping its rows and columns aligned. */
export function spaceStarterGraph(graph: Graph): Graph {
  if (graph.nodes.length < 2) return graph
  const left = Math.min(...graph.nodes.map((node) => node.x))
  const top = Math.min(...graph.nodes.map((node) => node.y))
  return {
    ...graph,
    nodes: graph.nodes.map((node) => ({
      ...node,
      x: left + Math.round((node.x - left) * 1.32),
      y: top + Math.round((node.y - top) * 1.28),
    })),
  }
}
