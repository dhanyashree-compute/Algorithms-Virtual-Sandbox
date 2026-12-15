// graphGenerator.ts
import type { Node, Edge } from '@xyflow/react';

const baseStyle = {
  width: '50px',
  height: '50px',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '14px',
  background: '#ffffff',
  border: '2px solid #cbd5e1',
  color: '#64748b'
};

// Layout configurations to style edge weight badges elegantly on screen
const weightLabelStyle = {
  fill: '#0f172a',
  fontWeight: 700,
  fontSize: 13,
  fontFamily: 'monospace'
};

const weightLabelBgStyle = {
  fill: '#f1f5f9',
  fillOpacity: 0.9,
  stroke: '#cbd5e1',
  strokeWidth: 1,
  rx: 4 // Creates rounded corners for the background label badge rectangle
};

/**
 * Generates a connected random network of nodes arranged beautifully in a circle with edge weights.
 * @param nodeCount Total number of nodes to create (default 6)
 */
export function generateRandomGraph(nodeCount: number = 6) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  
  // 1. Determine safe dimensions for our circle layout
  const radius = 160;
  const centerX = 250;
  const centerY = 200;

  // 2. Generate nodes alphabet-labeled (A, B, C...) spread evenly across 360 degrees
  for (let i = 0; i < nodeCount; i++) {
    const id = String.fromCharCode(65 + i); // 65 is the ASCII value for 'A'
    const angle = (i * 2 * Math.PI) / nodeCount;
    
    nodes.push({
      id: id,
      position: {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle)
      },
      data: { label: `Node ${id}` },
      style: baseStyle
    });
  }

  // Helper utility to generate a random weight integer between 1 and 9
  const getRandomWeight = () => Math.floor(Math.random() * 9) + 1;

  // 3. Connect the nodes in a ring structure first to guarantee graph connectivity
  for (let i = 0; i < nodeCount; i++) {
    const source = nodes[i].id;
    const target = nodes[(i + 1) % nodeCount].id;
    const weight = getRandomWeight();
    
    edges.push({
      id: `e-rand-${source}-${target}-${i}`,
      source: source,
      target: target,
      label: String(weight), // Required by React Flow to display the edge label string text
      labelStyle: weightLabelStyle,
      labelBgStyle: weightLabelBgStyle,
      labelBgPadding: [6, 4] as [number, number], // Padding for the weight container badge bounding box
      labelBgBorderRadius: 4,
      style: { stroke: '#cbd5e1', strokeWidth: 2 }
    });
  }

  // 4. Inject a couple of extra random intersecting cross-chords for standard traversal variety
  let extraEdgeCounter = 0;
  for (let i = 0; i < nodeCount; i++) {
    // Attempt to make a cross connection skipping immediate neighbors
    const targetIdx = (i + Math.floor(Math.random() * (nodeCount - 3)) + 2) % nodeCount;
    const source = nodes[i].id;
    const target = nodes[targetIdx].id;

    // Avoid self-loops or creating duplicate parallel edges
    const edgeExists = edges.some(e => 
      (e.source === source && e.target === target) || 
      (e.source === target && e.target === source)
    );

    if (source !== target && !edgeExists && extraEdgeCounter < 2) {
      const weight = getRandomWeight();
      edges.push({
        id: `e-cross-${source}-${target}-${Date.now()}-${extraEdgeCounter}`,
        source: source,
        target: target,
        label: String(weight), // Assign weight labels to intersecting cross-chords
        labelStyle: weightLabelStyle,
        labelBgStyle: weightLabelBgStyle,
        labelBgPadding: [6, 4] as [number, number],
        labelBgBorderRadius: 4,
        style: { stroke: '#cbd5e1', strokeWidth: 2 }
      });
      extraEdgeCounter++;
    }
  }

  return { nodes, edges };
}

export default generateRandomGraph;