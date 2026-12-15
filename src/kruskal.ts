// kruskal.ts
import type { Node, Edge as ReactFlowEdge } from '@xyflow/react';

// Matches your exact requested logic specifications
export interface KruskalEdge {
  u: number;      // Source vertex numerical index
  v: number;      // Destination vertex numerical index
  weight: number; // Cost / Weight of the edge
}

export interface KruskalStep {
  nodes: Node[];
  edges: ReactFlowEdge[];
  description: string;
  line: number;
  priorityQueue: string[]; // Displays sorted candidate edges remaining
  visited: string[];       // Displays currently connected components/forest states
}

const baseStyle = {
  width: '50px',
  height: '50px',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '14px'
};

const cloneNodes = (nodes: Node[]) => nodes.map(n => ({ ...n, style: { ...n.style } }));
const cloneEdges = (edges: ReactFlowEdge[]) => edges.map(e => ({ ...e, style: { ...e.style } }));

export function* runKruskal(initialNodes: Node[], initialEdges: ReactFlowEdge[]): Generator<KruskalStep, void, unknown> {
  const n = initialNodes.length;
  
  // Create mapping dictionaries between text characters and matrix array numerical keys
  const nodeToIndex = new Map<string, number>();
  const indexToNode = new Map<number, string>();
  initialNodes.forEach((node, idx) => {
    nodeToIndex.set(node.id, idx);
    indexToNode.set(idx, node.id);
  });

  // Convert React Flow edges structure to your specific KruskalEdge model array
  const algorithmEdges: KruskalEdge[] = initialEdges.map(edge => {
    const uIdx = nodeToIndex.get(edge.source) ?? 0;
    const vIdx = nodeToIndex.get(edge.target) ?? 0;
    const weight = parseFloat(edge.label as string) || 1;
    return { u: uIdx, v: vIdx, weight };
  });

  // 📝 Step 1: Initialize parents array to represent a forest of n vertices (-1 logic)
  const parent: number[] = new Array(n).fill(-1);

  // Find function to locate the root element of a set
  function find(vertex: number): number {
    if (parent[vertex] === -1) {
      return vertex;
    }
    return find(parent[vertex]);
  }

  // Union function to combine two subsets
  function union(root1: number, root2: number): void {
    parent[root1] = root2;
  }

  // Sort edges by least cost (ascending order) matching your logic exactly
  // Create an tracking array that retains React Flow edge associations for visualization
  const edgeTrackingPool = initialEdges.map(e => ({
    rfEdge: e,
    uIdx: nodeToIndex.get(e.source) ?? 0,
    vIdx: nodeToIndex.get(e.target) ?? 0,
    weight: parseFloat(e.label as string) || 1
  })).sort((a, b) => a.weight - b.weight);

  // Setup layout component baselines
  let currentNodes = initialNodes.map(node => ({
    ...node,
    style: { ...baseStyle, background: '#ffffff', border: '2px solid #cbd5e1', color: '#64748b' }
  }));
  
  let currentEdges = initialEdges.map(edge => ({
    ...edge,
    animated: false,
    style: { stroke: '#cbd5e1', strokeWidth: 2 }
  }));

  const getQueueSummary = (currentIndex: number) => {
    return edgeTrackingPool
      .slice(currentIndex)
      .map(item => `${indexToNode.get(item.uIdx)}➔${indexToNode.get(item.vIdx)} [W:${item.weight}]`);
  };

  const getForestSummary = () => {
    // Aggregates connected node subsets visibly on screen using your tracking arrays
    const subTrees = new Map<number, string[]>();
    for (let i = 0; i < n; i++) {
      const root = find(i);
      if (!subTrees.has(root)) subTrees.set(root, []);
      subTrees.get(root)!.push(indexToNode.get(i)!);
    }
    return Array.from(subTrees.values()).map(set => `{${set.join(',')}}`);
  };

  yield {
    nodes: cloneNodes(currentNodes),
    edges: cloneEdges(currentEdges),
    description: "Step 1: Initialized parent Disjoint-Set tracking indices to -1 and sorted graph edges ascending.",
    line: 1,
    priorityQueue: getQueueSummary(0),
    visited: getForestSummary()
  };

  let count = 0;
  let sum = 0;
  let edgeIndex = 0;

  // 📝 Step 2: Loop while count < n - 1 and edges are available
  while (count < n - 1 && edgeIndex < edgeTrackingPool.length) {
    const currentTrackingItem = edgeTrackingPool[edgeIndex];
    const { rfEdge, uIdx, vIdx, weight } = currentTrackingItem;
    edgeIndex++;

    const uLabel = indexToNode.get(uIdx)!;
    const vLabel = indexToNode.get(vIdx)!;

    // Temporary highlight phase: Flash the edge under consideration to Spotlight Yellow
    currentEdges = currentEdges.map(e => e.id === rfEdge.id ? {
      ...e,
      animated: true,
      style: { stroke: '#eab308', strokeWidth: 4 }
    } : e);

    yield {
      nodes: cloneNodes(currentNodes),
      edges: cloneEdges(currentEdges),
      description: `Step 2: Checking edge ${uLabel}➔${vLabel} (Weight: ${weight}) for cycles.`,
      line: 2,
      priorityQueue: getQueueSummary(edgeIndex - 1),
      visited: getForestSummary()
    };

    const i = find(uIdx);
    const j = find(vIdx);

    // If including this edge doesn't form a cycle (Roots are different)
    if (i !== j) {
      count++;
      sum += weight;
      union(i, j); // Union the sets

      // Commit path permanently: Turn components and edge Solid Green
      currentNodes = currentNodes.map(node => {
        const idx = nodeToIndex.get(node.id)!;
        // Light up elements that belong to an established subtree
        if (find(idx) === find(uIdx) || idx === uIdx || idx === vIdx) {
          return { ...node, style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } };
        }
        return node;
      });

      currentEdges = currentEdges.map(e => e.id === rfEdge.id ? {
        ...e,
        animated: false,
        style: { stroke: '#22c55e', strokeWidth: 4 }
      } : e);

      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Accepted edge ${uLabel}➔${vLabel}. Sets merged. Current accumulated weight sum = ${sum}.`,
        line: 2,
        priorityQueue: getQueueSummary(edgeIndex),
        visited: getForestSummary()
      };
    } else {
      // Reject Edge: Path forms a cycle, paint it a thin dim crimson red cross-out trail
      currentEdges = currentEdges.map(e => e.id === rfEdge.id ? {
        ...e,
        animated: false,
        style: { stroke: '#f87171', strokeWidth: 1.5, strokeDasharray: '4 4' }
      } : e);

      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Rejected edge ${uLabel}➔${vLabel}. Both nodes share root ${indexToNode.get(i)}, adding it creates a loop cycle!`,
        line: 2,
        priorityQueue: getQueueSummary(edgeIndex),
        visited: getForestSummary()
      };
    }
  }

  // 📝 Step 3: Check if valid tree spanning all vertices exists
  if (count !== n - 1) {
    yield {
      nodes: cloneNodes(currentNodes),
      edges: cloneEdges(currentEdges),
      description: "Step 3: Execution finished. A valid Minimum Spanning Tree does not exist; graph is disconnected.",
      line: 3,
      priorityQueue: [],
      visited: getForestSummary()
    };
    return;
  }

  // Final Cleanup Pass: Revert remaining unchosen chords back to standard thin light gray
  currentEdges = currentEdges.map(e => e.style?.stroke !== '#22c55e' ? {
    ...e,
    animated: false,
    style: { stroke: '#e2e8f0', strokeWidth: 1.5 }
  } : e);

  yield {
    nodes: cloneNodes(currentNodes),
    edges: cloneEdges(currentEdges),
    description: `Step 3: Kruskal's processing complete! Spanning tree generated cleanly. Total Minimum Cost: ${sum}.`,
    line: 3,
    priorityQueue: [],
    visited: getForestSummary()
  };
}

export default runKruskal;