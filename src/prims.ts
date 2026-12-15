// prims.ts
import type { Node, Edge } from '@xyflow/react';

export interface PrimStep {
  nodes: Node[];
  edges: Edge[];
  description: string;
  line: number;
  priorityQueue: string[]; 
  visited: string[];       // 🏁 Will now strictly retain chronological arrival order!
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
const cloneEdges = (edges: Edge[]) => edges.map(e => ({ ...e, style: { ...e.style } }));

export function* runPrims(initialNodes: Node[], initialEdges: Edge[], startNodeId: string): Generator<PrimStep, void, unknown> {
  const n = initialNodes.length;
  
  const nodeToIndex = new Map<string, number>();
  const indexToNode = new Map<number, string>();
  initialNodes.forEach((node, idx) => {
    nodeToIndex.set(node.id, idx);
    indexToNode.set(idx, node.id);
  });

  const cost: number[][] = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  initialEdges.forEach(edge => {
    const uIdx = nodeToIndex.get(edge.source);
    const vIdx = nodeToIndex.get(edge.target);
    if (uIdx !== undefined && vIdx !== undefined) {
      const weight = parseFloat(edge.label as string) || 1;
      cost[uIdx][vIdx] = weight;
      cost[vIdx][uIdx] = weight; 
    }
  });

  // Step 2: Initialization
  const d: number[] = new Array(n).fill(Infinity); 
  const p: number[] = new Array(n).fill(-1);       
  const inMST: boolean[] = new Array(n).fill(false); 

  // 📍 NEW: Chronological array to store nodes exactly as they arrive in the MST
  const visitedOrder: string[] = [];

  let currentNodes = initialNodes.map(node => ({
    ...node,
    style: { ...baseStyle, background: '#ffffff', border: '2px solid #cbd5e1', color: '#64748b' }
  }));
  
  let currentEdges = initialEdges.map(edge => ({
    ...edge,
    animated: false,
    style: { stroke: '#cbd5e1', strokeWidth: 2 }
  }));

  const getFrontierSummary = () => {
    const list: string[] = [];
    for (let i = 0; i < n; i++) {
      if (!inMST[i] && d[i] !== Infinity) {
        const parentLabel = p[i] !== -1 ? indexToNode.get(p[i]) : 'None';
        list.push(`(${parentLabel})➔${indexToNode.get(i)} [d:${d[i]}]`);
      }
    }
    return list;
  };

  // Start from the source vertex matrix map target
  const sourceIndex = nodeToIndex.get(startNodeId) ?? 0;
  d[sourceIndex] = 0;
  let totalCost = 0;

  yield {
    nodes: cloneNodes(currentNodes),
    edges: cloneEdges(currentEdges),
    description: `Step 2: Initialized distance weights to Infinity and set d[${startNodeId}] = 0.`,
    line: 1,
    priorityQueue: getFrontierSummary(),
    visited: [...visitedOrder]
  };

  // Step 3: Find the minimum spanning tree
  for (let step = 0; step < n; step++) {
    let minWeight = Infinity;
    let u = -1;

    for (let i = 0; i < n; i++) {
      if (!inMST[i] && d[i] < minWeight) {
        minWeight = d[i];
        u = i;
      }
    }

    if (u === -1) {
      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: "Spanning tree doesn't exist. Remaining network nodes are disconnected.",
        line: 3,
        priorityQueue: getFrontierSummary(),
        visited: [...visitedOrder]
      };
      return;
    }

    const uLabel = indexToNode.get(u)!;

    // Highlight phase: Spotlight cheapest vertex choice in Yellow
    currentNodes = currentNodes.map(node => node.id === uLabel ? {
      ...node,
      style: { ...baseStyle, background: '#fef08a', border: '2px solid #ca8a04', color: '#a16207' }
    } : node);

    if (p[u] !== -1) {
      const pLabel = indexToNode.get(p[u])!;
      currentEdges = currentEdges.map(edge => {
        const isMstEdge = (edge.source === uLabel && edge.target === pLabel) || (edge.source === pLabel && edge.target === uLabel);
        return isMstEdge ? { ...edge, animated: true, style: { stroke: '#eab308', strokeWidth: 4 } } : edge;
      });
    }

    yield {
      nodes: cloneNodes(currentNodes),
      edges: cloneEdges(currentEdges),
      description: `Selecting vertex ${uLabel} with minimum d value of ${minWeight}.`,
      line: 3,
      priorityQueue: getFrontierSummary(),
      visited: [...visitedOrder]
    };

    // Add 'u' to the visited set (S) and accumulate the cost
    inMST[u] = true;
    totalCost += minWeight;

    // 📍 CRITICAL FIX: Push the node into the tracker immediately upon absorption to preserve exact arrival timeline order
    visitedOrder.push(uLabel);

    // Permanent commit update: Turn node and edge permanently Solid Green
    currentNodes = currentNodes.map(node => inMST[nodeToIndex.get(node.id)!] ? {
      ...node,
      style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' }
    } : node);

    if (p[u] !== -1) {
      const pLabel = indexToNode.get(p[u])!;
      currentEdges = currentEdges.map(edge => {
        const isMstEdge = (edge.source === uLabel && edge.target === pLabel) || (edge.source === pLabel && edge.target === uLabel);
        return isMstEdge ? { ...edge, animated: false, style: { stroke: '#22c55e', strokeWidth: 4 } } : edge;
      });
    }

    yield {
      nodes: cloneNodes(currentNodes),
      edges: cloneEdges(currentEdges),
      description: `Added node ${uLabel} to the Minimum Spanning Tree. Current total weight cost = ${totalCost}.`,
      line: 4,
      priorityQueue: getFrontierSummary(),
      visited: [...visitedOrder]
    };

    // Update 'd' and 'p' values for neighbors of 'u'
    let valuesUpdated = false;
    for (let v = 0; v < n; v++) {
      if (cost[u][v] !== Infinity && !inMST[v] && cost[u][v] < d[v]) {
        d[v] = cost[u][v];
        p[v] = u;
        valuesUpdated = true;

        const vLabel = indexToNode.get(v)!;
        currentEdges = currentEdges.map(edge => {
          const isFrontierEdge = (edge.source === uLabel && edge.target === vLabel) || (edge.source === vLabel && edge.target === uLabel);
          if (isFrontierEdge && edge.style?.stroke !== '#22c55e') {
            return { ...edge, animated: true, style: { stroke: '#3b82f6', strokeWidth: 3 } };
          }
          return edge;
        });

        currentNodes = currentNodes.map(node => node.id === vLabel && !inMST[v] ? {
          ...node,
          style: { ...baseStyle, background: '#e0f2fe', border: '2px solid #0284c7', color: '#0369a1' }
        } : node);
      }
    }

    if (valuesUpdated) {
      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Relaxing cost bounds extending out from Node ${uLabel}. Updated neighbor path arrays.`,
        line: 4,
        priorityQueue: getFrontierSummary(),
        visited: [...visitedOrder]
      };
    }
  }

  // Step 4: Return total cost cleanup
  currentEdges = currentEdges.map(edge => edge.style?.stroke !== '#22c55e' ? {
    ...edge,
    animated: false,
    style: { stroke: '#e2e8f0', strokeWidth: 1.5 }
  } : edge);

  yield {
    nodes: cloneNodes(currentNodes),
    edges: cloneEdges(currentEdges),
    description: `Step 4: Minimum spanning tree processing complete! Final total weight cost = ${totalCost}.`,
    line: 4,
    priorityQueue: [],
    visited: [...visitedOrder]
  };
}

export default runPrims;