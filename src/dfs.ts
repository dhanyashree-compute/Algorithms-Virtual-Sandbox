// dfs.ts
import type { Node, Edge } from '@xyflow/react';

export interface DFSStep {
  nodes: Node[];
  edges: Edge[];
  description: string;
  line: number;
  stack: string[];
  visited: string[];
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

export function* runDFS(initialNodes: Node[], initialEdges: Edge[], startNodeId: string): Generator<DFSStep, void, unknown> {
  let currentNodes = initialNodes.map(node => ({
    ...node,
    style: { ...baseStyle, background: '#ffffff', border: '2px solid #cbd5e1', color: '#64748b' }
  }));
  
  let currentEdges = initialEdges.map(edge => ({
    ...edge,
    animated: false,
    style: { stroke: '#cbd5e1', strokeWidth: 2 }
  }));

  const adjList = new Map<string, string[]>();
  initialNodes.forEach(n => adjList.set(n.id, []));
  initialEdges.forEach(e => {
    adjList.get(e.source)?.push(e.target);
    adjList.get(e.target)?.push(e.source);
  });

  const visited = new Set<string>();
  const stack: string[] = [];

  // Line 1: Init
  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: "Initialize an empty stack and visited registry set.", 
    line: 1,
    stack: [...stack],
    visited: Array.from(visited)
  };

  // Line 2: Stack start node
  stack.push(startNodeId);
  currentNodes = currentNodes.map(n => n.id === startNodeId ? { ...n, style: { ...baseStyle, background: '#e0f2fe', border: '2px solid #0284c7', color: '#0369a1' } } : n);

  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: `Push starting Node ${startNodeId} into the stack.`, 
    line: 2,
    stack: [...stack],
    visited: Array.from(visited)
  };

  while (stack.length > 0) {
    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: "Stack is not empty, continue traversal loop.", 
      line: 3,
      stack: [...stack],
      visited: Array.from(visited)
    };

    // Pop the active item
    const currentNodeId = stack.pop()!;

    // 🚀 FIX: Check if it's already visited BEFORE changing any colors to yellow!
    if (visited.has(currentNodeId)) {
      // KEEP IT GREEN: Explicitly ensure its color stays green
      currentNodes = currentNodes.map(n => n.id === currentNodeId ? { 
        ...n, 
        style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } 
      } : n);
      
      // Stop animations on connected edges
      currentEdges = currentEdges.map(e => {
        if (e.source === currentNodeId || e.target === currentNodeId) {
          return { ...e, animated: false };
        }
        return e;
      });

      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Popped duplicate Node ${currentNodeId} from stack. It is already visited, so it stays green and we skip it.`,
        line: 5,
        stack: [...stack],
        visited: Array.from(visited)
      };
      continue;
    }

    // 📝 Line 4: If it is NOT visited, ONLY THEN turn it yellow for active evaluation
    currentNodes = currentNodes.map(n => n.id === currentNodeId ? { 
      ...n, 
      style: { ...baseStyle, background: '#fef08a', border: '2px solid #ca8a04', color: '#a16207' } 
    } : n);

    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: `Pop unvisited Node ${currentNodeId} from stack to check its neighbors.`, 
      line: 4,
      stack: [...stack],
      visited: Array.from(visited)
    };

    // 📝 Line 6: Enter Visited set row and turn Green
    visited.add(currentNodeId);
    currentNodes = currentNodes.map(n => n.id === currentNodeId ? { 
      ...n, 
      style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } 
    } : n);

    // Stop animations on trailing edges that link into this validated node
    currentEdges = currentEdges.map(e => {
      const involvesCurrentNode = e.source === currentNodeId || e.target === currentNodeId;
      const otherNodeId = e.source === currentNodeId ? e.target : e.source;
      
      if (involvesCurrentNode && visited.has(otherNodeId)) {
        return {
          ...e,
          animated: false, 
          style: { stroke: '#22c55e', strokeWidth: 2 } 
        };
      }
      return e;
    });

    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: `Mark Node ${currentNodeId} as fully visited. It turns green and enters the history row.`, 
      line: 6,
      stack: [...stack],
      visited: Array.from(visited)
    };

    const neighbors = adjList.get(currentNodeId) || [];
    for (const neighborId of neighbors) {
      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Checking connection from active Node ${currentNodeId} to neighbor Node ${neighborId}.`,
        line: 7,
        stack: [...stack],
        visited: Array.from(visited)
      };

      if (!visited.has(neighborId)) {
        // Only turn it Blue if it wasn't already discovered or waiting on the stack
        if (!stack.includes(neighborId)) {
          currentNodes = currentNodes.map(n => n.id === neighborId ? { ...n, style: { ...baseStyle, background: '#e0f2fe', border: '2px solid #0284c7', color: '#0369a1' } } : n);
        }
        
        stack.push(neighborId);

        currentEdges = currentEdges.map(e => {
          const isTargetEdge = (e.source === currentNodeId && e.target === neighborId) || (e.source === neighborId && e.target === currentNodeId);
          return isTargetEdge ? { ...e, animated: true, style: { stroke: '#3b82f6', strokeWidth: 3 } } : e;
        });

        yield { 
          nodes: cloneNodes(currentNodes), 
          edges: cloneEdges(currentEdges), 
          description: `Node ${neighborId} is unvisited. Pushing it to the stack storage container.`, 
          line: 8,
          stack: [...stack],
          visited: Array.from(visited)
        };
      }
    }
  }

  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: "Stack is empty. DFS visual graph traversal completed successfully!", 
    line: 3,
    stack: [...stack],
    visited: Array.from(visited)
  };
}
export default runDFS;