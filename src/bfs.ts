// bfs.ts
import type { Node, Edge } from '@xyflow/react';

export interface BFSStep {
  nodes: Node[];
  edges: Edge[];
  description: string;
  line: number;
  queue: string[];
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

export function* runBFS(initialNodes: Node[], initialEdges: Edge[], startNodeId: string): Generator<BFSStep, void, unknown> {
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
  const queue: string[] = [];

  // Line 1: Initialize empty
  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: "Initialize an empty queue and visited registry set.", 
    line: 1,
    queue: [...queue],
    visited: Array.from(visited)
  };

  // Line 2: Queue start node ONLY (Do not mark visited yet)
  queue.push(startNodeId);
  currentNodes = currentNodes.map(n => n.id === startNodeId ? { ...n, style: { ...baseStyle, background: '#e0f2fe', border: '2px solid #0284c7', color: '#0369a1' } } : n);

  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: `Push starting Node ${startNodeId} to the queue storage row.`, 
    line: 2,
    queue: [...queue],
    visited: Array.from(visited)
  };

  while (queue.length > 0) {
    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: "Queue is not empty, continue traversal loop.", 
      line: 3,
      queue: [...queue],
      visited: Array.from(visited)
    };

    // Line 4: Dequeue active item -> It leaves queue, enters Visited IMMEDIATELY
    const currentNodeId = queue.shift()!;
    visited.add(currentNodeId); // Moves out of queue array directly into visited group!
    
    currentNodes = currentNodes.map(n => n.id === currentNodeId ? { ...n, style: { ...baseStyle, background: '#fef08a', border: '2px solid #ca8a04', color: '#a16207' } } : n);

    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: `Pop Node ${currentNodeId} from queue. It is removed from storage and added to Visited row.`, 
      line: 4,
      queue: [...queue],
      visited: Array.from(visited)
    };

    const neighbors = adjList.get(currentNodeId) || [];
    for (const neighborId of neighbors) {
      yield {
        nodes: cloneNodes(currentNodes),
        edges: cloneEdges(currentEdges),
        description: `Checking connection from active Node ${currentNodeId} to neighbor Node ${neighborId}.`,
        line: 5,
        queue: [...queue],
        visited: Array.from(visited)
      };

      // Check if it's already visited OR already sitting in queue waiting
      if (!visited.has(neighborId) && !queue.includes(neighborId)) {
        // Line 7: Enqueue neighbor ONLY (Do not mark visited yet)
        queue.push(neighborId);

        currentEdges = currentEdges.map(e => {
          const isTargetEdge = (e.source === currentNodeId && e.target === neighborId) || (e.source === neighborId && e.target === currentNodeId);
          return isTargetEdge ? { ...e, animated: true, style: { stroke: '#3b82f6', strokeWidth: 3 } } : e;
        });

        currentNodes = currentNodes.map(n => n.id === neighborId ? { ...n, style: { ...baseStyle, background: '#e0f2fe', border: '2px solid #0284c7', color: '#0369a1' } } : n);

        yield { 
          nodes: cloneNodes(currentNodes), 
          edges: cloneEdges(currentEdges), 
          description: `Node ${neighborId} is not in storage or visited! Pushing it to the queue.`, 
          line: 7,
          queue: [...queue],
          visited: Array.from(visited)
        };
      } else {
        yield {
          nodes: cloneNodes(currentNodes),
          edges: cloneEdges(currentEdges),
          description: `Node ${neighborId} is already tracked in storage or visited. Skip processing.`,
          line: 6,
          queue: [...queue],
          visited: Array.from(visited)
        };
      }
    }

    // Node process finalized
    currentNodes = currentNodes.map(n => n.id === currentNodeId ? { ...n, style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } } : n);
    currentEdges = currentEdges.map(e => (e.source === currentNodeId || e.target === currentNodeId) ? { ...e, animated: false, style: { stroke: '#22c55e', strokeWidth: 2 } } : e);
        // 🏆 Node Expansion Completed (Turns Green, turns off edge travel animations for this node)
    currentNodes = currentNodes.map(n => n.id === currentNodeId ? { ...n, style: { ...baseStyle, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } } : n);
    
    // UPDATED FOR STRICT STOP: Force animated to false for finalized visited paths
    currentEdges = currentEdges.map(e => {
      if (e.source === currentNodeId || e.target === currentNodeId) {
        return { 
          ...e, 
          animated: false, // 🛑 STOPS THE TRAVELING DOT ANIMATION
          style: { stroke: '#22c55e', strokeWidth: 2 } // Locks into clean solid green path
        }; 
      }
      return e;
    });

    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: `All neighbors of Node ${currentNodeId} evaluated. Marking it fully processed and stopping edge animations.`, 
      line: 3, 
      queue: [...queue],
      visited: Array.from(visited)
    };


    yield { 
      nodes: cloneNodes(currentNodes), 
      edges: cloneEdges(currentEdges), 
      description: `All neighbors of Node ${currentNodeId} evaluated.`, 
      line: 3, 
      queue: [...queue],
      visited: Array.from(visited)
    };
  }

  yield { 
    nodes: cloneNodes(currentNodes), 
    edges: cloneEdges(currentEdges), 
    description: "Queue is empty. BFS visual graph traversal completed!", 
    line: 3,
    queue: [...queue],
    visited: Array.from(visited)
  };
}
export default runBFS;