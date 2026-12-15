import { useCallback, useState, useRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import generateRandomGraph from './graphGenarator';
import { runBFS } from './bfs';
import { runDFS } from './dfs';
import { runPrims } from './prims';
import { runKruskal} from './kruskal';



interface AlgorithmStep {
  nodes: Node[];
  edges: Edge[];
  description: string;
  line: number;
  queue?: string[]; 
  stack?: string[]; 
  priorityQueue?: string[]; // 🌲 Added support for Prim's step output
  visited: string[];
}

const sidebarInputStyle = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  boxSizing: 'border-box' as const,
  fontSize: '0.85rem',
  marginBottom: '8px',
  fontFamily: 'sans-serif'
};

const sidebarBtnStyle = {
  width: '100%',
  background: '#0f172a',
  color: 'white',
  border: 'none',
  padding: '8px 12px',
  borderRadius: '6px',
  fontWeight: 'bold',
  cursor: 'pointer',
  fontSize: '0.85rem',
  fontFamily: 'sans-serif'
};

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  
  const [selectedAlgo, setSelectedAlgo] = useState<'BFS' | 'DFS' | 'PRIMS' |'KRUSKAL' >('BFS');
  const [startNodeId, setStartNodeId] = useState<string>('');
  const [description, setDescription] = useState('Click "Generate Random Graph" or use manual inputs below.');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState<number>(0);

  const [customNodeName, setCustomNodeName] = useState<string>('');
  const [edgeSource, setEdgeSource] = useState<string>('');
  const [edgeTarget, setEdgeTarget] = useState<string>('');
  const [customEdgeWeight, setCustomEdgeWeight] = useState<string>('1');
  const [memoryStructure, setMemoryStructure] = useState<string[]>([]);
  const [visitedNodes, setVisitedNodes] = useState<string[]>([]);

  const generatorRef = useRef<Generator<AlgorithmStep, void, unknown> | null>(null);
  const historyRef = useRef<AlgorithmStep[]>([]);
  const currentStepIndexRef = useRef<number>(-1);
  const playIntervalRef = useRef<number | null>(null);

    const onConnect = useCallback(
    (params: Connection) => {
      const isWeightedAlgo = selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL';
      let newEdge: Edge = {
        ...params,
        id: `e-${params.source}-${params.target}-${Date.now()}`,
        style: { stroke: '#cbd5e1', strokeWidth: 2 }
      };

      // Only prompt for and attach weight if using a weighted algorithm
      if (isWeightedAlgo) {
        const inputWeight = prompt(
          `Enter edge weight for connection ${params.source} ➔ ${params.target}:`, 
          '1'
        );
        const weight = inputWeight && !isNaN(Number(inputWeight)) ? inputWeight.trim() : '1';

        newEdge.label = weight;
        newEdge.labelStyle = { fill: '#0f172a', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' };
        newEdge.labelBgStyle = { fill: '#f1f5f9', fillOpacity: 0.9, stroke: '#cbd5e1', strokeWidth: 1, rx: 4 };
      }

      resetVisualPlayer();
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges, selectedAlgo] // 👈 Make sure selectedAlgo is included here
  );





  const resetVisualPlayer = () => {
    if (playIntervalRef.current) {
      window.clearInterval(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    setIsPlaying(false);
    generatorRef.current = null;
    historyRef.current = [];
    currentStepIndexRef.current = -1;
    setCurrentLine(0);
    setMemoryStructure([]);
    setVisitedNodes([]);
  };

    const handleRandomize = () => {
    resetVisualPlayer();
    const { nodes: randomNodes, edges: randomEdges } = generateRandomGraph(6);
    const isWeightedAlgo = selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL';

    // Strip weight labels when BFS or DFS is active
    const formattedEdges = isWeightedAlgo
      ? randomEdges
      : randomEdges.map(({ label, ...rest }) => rest);

    setNodes(randomNodes);
    setEdges(formattedEdges);
    
    if (randomNodes && randomNodes.length > 0) {
      setStartNodeId(randomNodes[0]?.id || '');
    }
    setDescription(`Generated a random graph network. Click "Next Step" to start ${selectedAlgo}.`);
  };


  const handleAddCustomNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNodeName.trim()) return;
    const newId = customNodeName.trim().toUpperCase();
    if (nodes.some(n => n.id === newId)) {
      alert('Node already exists!');
      return;
    }
    
    const newNode: Node = {
      id: newId,
      position: { x: Math.random() * 250 + 100, y: Math.random() * 250 + 100 },
      data: { label: `Node ${newId}` },
      style: { background: '#ffffff', border: '2px solid #cbd5e1', color: '#64748b', width: 50, height: 50, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px' }
    };
    resetVisualPlayer();
    setNodes((prev) => [...prev, newNode]);
    if (!startNodeId) setStartNodeId(newId);
    setCustomNodeName('');
  };

      const handleAddCustomEdge = (e: React.FormEvent) => {
    e.preventDefault();
    const source = edgeSource.trim().toUpperCase();
    const target = edgeTarget.trim().toUpperCase();
    
    // 🟢 FIXED: Properly check for both PRIMS and KRUSKAL using the logical OR (||) operator
    const isWeightedAlgo = selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL';
    const weight = isWeightedAlgo ? (customEdgeWeight.trim() || '1') : '1';

    if (!nodes.some(n => n.id === source) || !nodes.some(n => n.id === target)) {
      alert('Nodes must exist first!');
      return;
    }

    const newEdge: Edge = {
      id: `e-manual-${source}-${target}-${Date.now()}`,
      source: source,
      target: target,
      style: { stroke: '#cbd5e1', strokeWidth: 2 }
    };

    // 🌲 Attach the weight layout labels exclusively if it is a weighted MST algorithm
    if (isWeightedAlgo) {
      newEdge.label = weight;
      newEdge.labelStyle = { fill: '#0f172a', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' };
      newEdge.labelBgStyle = { fill: '#f1f5f9', fillOpacity: 0.9, stroke: '#cbd5e1', strokeWidth: 1, rx: 4 };
    }

    resetVisualPlayer();
    setEdges((prev) => [...prev, newEdge]);
    setEdgeSource('');
    setEdgeTarget('');
    setCustomEdgeWeight('1');
  };



    const handleStepForward = () => {
    // 1. If generator hasn't started yet, initialize it based on the selected algorithm
    if (!generatorRef.current) {
      if (nodes.length === 0) return;
      const targetStart = startNodeId || (nodes.length > 0 ? nodes[0].id : '');
      
      if (selectedAlgo === 'BFS') {
        generatorRef.current = runBFS(nodes, edges, targetStart) as any;
      } else if (selectedAlgo === 'DFS') {
        generatorRef.current = runDFS(nodes, edges, targetStart) as any;
      } else if (selectedAlgo === 'PRIMS') {
        generatorRef.current = runPrims(nodes, edges, targetStart) as any;
      } else if (selectedAlgo === 'KRUSKAL') {
        // 🟢 FIXED: Removed targetStart since Kruskal scans the whole edge pool, not a single start node
        generatorRef.current = runKruskal(nodes, edges) as any;
      }
    }
    
    // 2. If navigating through history steps (Step Backwards context)
    if (currentStepIndexRef.current < historyRef.current.length - 1) {
      currentStepIndexRef.current++;
      const nextFrame = historyRef.current[currentStepIndexRef.current];
      setNodes(nextFrame.nodes);
      setEdges(nextFrame.edges);
      setDescription(nextFrame.description);
      setCurrentLine(nextFrame.line);
      setMemoryStructure(nextFrame.queue || nextFrame.stack || nextFrame.priorityQueue || []);
      setVisitedNodes(nextFrame.visited || []);
      return;
    }
    
    // 3. Generate the next active frame transition step
    const result = generatorRef.current!.next();
    if (!result.done && result.value) {
      const newFrame = result.value;
      historyRef.current.push(newFrame);
      currentStepIndexRef.current++;
      setNodes(newFrame.nodes);
      setEdges(newFrame.edges);
      setDescription(newFrame.description);
      setCurrentLine(newFrame.line);
      setMemoryStructure(newFrame.queue || newFrame.stack || newFrame.priorityQueue || []);
      setVisitedNodes(newFrame.visited || []);
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
      setIsPlaying(false);
      setDescription(`🏁 ${selectedAlgo} execution complete!`);
      setCurrentLine(0);
    }
  };


  const handleStepBackward = () => {
    if (currentStepIndexRef.current > 0) {
      currentStepIndexRef.current--;
      const prevFrame = historyRef.current[currentStepIndexRef.current];
      setNodes(prevFrame.nodes);
      setEdges(prevFrame.edges);
      setDescription(prevFrame.description);
      setCurrentLine(prevFrame.line);
      setMemoryStructure(prevFrame.queue || prevFrame.stack || prevFrame.priorityQueue || []);
      setVisitedNodes(prevFrame.visited || []);
    }
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playIntervalRef.current = window.setInterval(() => { handleStepForward(); }, 1500);
    }
  };

  const getLineStyle = (lineNum: number) => ({
    padding: '4px 8px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    background: currentLine === lineNum ? '#fef08a' : 'transparent',
    color: currentLine === lineNum ? '#a16207' : '#94a3b8',
    fontWeight: currentLine === lineNum ? ('bold' as const) : ('normal' as const),
    borderLeft: currentLine === lineNum ? '4px solid #eab308' : '4px solid transparent',
  });

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', margin: 0, padding: 0, boxSizing: 'border-box', overflow: 'hidden', backgroundColor: '#f8fafc' }}>
      
      {/* 📊 FIXED SIDEBAR PANEL (Left Side) */}
      <div style={{ width: '380px', height: '100vh', minWidth: '380px', background: 'white', borderRight: '1px solid #e2e8f0', padding: '20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', zIndex: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem', color: '#1e293b', fontFamily: 'sans-serif' }}>🎓 Virtual Algorithm Sandbox</h1>
        
        {/* SELECT ALGORITHM DROPDOWN */}
        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', fontWeight: 'bold', color: '#475569', fontFamily: 'sans-serif' }}>Select Engine Layout</label>
          <select 
            value={selectedAlgo} 
            onChange={(e) => { resetVisualPlayer(); setSelectedAlgo(e.target.value as any); }}
            style={sidebarInputStyle}
          >
            <option value="BFS">Breadth First Search (BFS)</option>
            <option value="DFS">Depth First Search (DFS)</option>
            <option value="PRIMS">Prim's Algorithm (MST)</option>
            <option value="KRUSKAL">Krushkal's Algorithm</option>
          </select>
        </div>


        {/* SELECT RUN ROOT TARGET */}
        <div style={{ flexShrink: 0 }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px', fontFamily: 'sans-serif' }}>Start Node Target:</label>
          <select value={startNodeId} onChange={(e) => { resetVisualPlayer(); setStartNodeId(e.target.value); }} style={sidebarInputStyle}>
            {nodes.length === 0 && <option value="">No nodes active</option>}
            {nodes.map(n => <option key={n.id} value={n.id}>Node {n.id}</option>)}
          </select>
        </div>

        {/* PLAYBACK CONTROL PANEL */}
        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
          <button onClick={handleStepBackward} disabled={currentStepIndexRef.current <= 0} style={{ ...sidebarBtnStyle, background: '#64748b' }}>⬅️ Back</button>
          <button onClick={togglePlayPause} style={{ ...sidebarBtnStyle, background: isPlaying ? '#ef4444' : '#10b981' }}>
            {isPlaying ? '⏸️ Pause' : '▶️ Auto Play'}
          </button>
          <button onClick={handleStepForward} style={sidebarBtnStyle}>Next Step ➡️</button>
        </div>

        <button onClick={handleRandomize} style={{ ...sidebarBtnStyle, background: '#3b82f6' }}>🎲 Generate Random Graph</button>

        {/* 📋 LOG REGISTER MONITOR */}
        <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', minHeight: '60px' }}>
          <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#64748b', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Step Description:</label>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155', fontFamily: 'sans-serif', lineHeight: '1.4' }}>{description}</p>
        </div>

               {/* 💻 STEP CODE HIGH LIGHT MONITOR */}
        <div style={{ background: '#0f172a', padding: '12px', borderRadius: '8px', color: '#94a3b8' }}>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '0.8rem', color: '#f8fafc', textTransform: 'uppercase' }}>Pseudocode Tracker</h3>
           {selectedAlgo === 'BFS' && (
            <>
              <div style={getLineStyle(1)}>1: Initialize empty Queue & Visited trackers</div>
              <div style={getLineStyle(2)}>2: Enqueue starting target node pointer</div>
              <div style={getLineStyle(3)}>3: Loop active while elements wait inside queue</div>
              <div style={getLineStyle(4)}>4: Dequeue element, add to Visited list registry</div>
              <div style={getLineStyle(5)}>5: Loop across unvisited neighbors connections</div>
              <div style={getLineStyle(7)}>7: Push newly reached elements into back of Queue</div>
            </>
          )}
          {selectedAlgo === 'DFS' && (
            <>
              <div style={getLineStyle(1)}>1: Initialize empty Stack & Visited trackers</div>
              <div style={getLineStyle(2)}>2: Push primary entry node onto target stack</div>
              <div style={getLineStyle(3)}>3: Loop active while stack retains valid items</div>
              <div style={getLineStyle(5)}>5: Pop items; if already visited, skip processing</div>
              <div style={getLineStyle(6)}>6: Mark node visited, set layout green</div>
              <div style={getLineStyle(8)}>8: Push unvisited branch neighbors onto Stack</div>
            </>
          )}
          {selectedAlgo === 'PRIMS' && (
            <>
              <div style={getLineStyle(1)}>1: Initialize tracking systems & empty Spanning Tree</div>
              <div style={getLineStyle(2)}>2: Absorb starting node baseline structure into MST</div>
              <div style={getLineStyle(3)}>3: Evaluate cross-cut boundary frontier edge values</div>
              <div style={getLineStyle(4)}>4: Pick minimal weight path link, expand green tree</div>
            </>
          )}
          {/* 🌲 ADDED: KRUSKAL'S ALGORITHM STEP BLUEPRINT HIGHLIGHT TRACKER */}
          {selectedAlgo === 'KRUSKAL' && (
            <>
              <div style={getLineStyle(1)}>1: Sort edges ascending & Init parent tracking arrays to -1</div>
              <div style={getLineStyle(2)}>2: Extract next min-weight edge; find subsets roots</div>
              <div style={getLineStyle(3)}>3: Verify cycle absence; push edge to MST and union sets</div>
            </>
          )}
        </div>


        {/* 🛠️ MANUAL DATA CONTROLS */}
        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase' }}>Manual Node Control</span>
          <form onSubmit={handleAddCustomNode} style={{ display: 'flex', gap: '6px' }}>
            <input type="text" placeholder="Node ID (e.g. G)" value={customNodeName} onChange={(e) => setCustomNodeName(e.target.value)} style={{ ...sidebarInputStyle, marginBottom: 0 }} />
            <button type="submit" style={{ ...sidebarBtnStyle, width: 'auto', whiteSpace: 'nowrap' }}>+ Node</button>
          </form>

          <form onSubmit={handleAddCustomEdge} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input type="text" placeholder="Source (A)" value={edgeSource} onChange={(e) => setEdgeSource(e.target.value)} style={{ ...sidebarInputStyle, marginBottom: 0 }} />
              <input type="text" placeholder="Target (B)" value={edgeTarget} onChange={(e) => setEdgeTarget(e.target.value)} style={{ ...sidebarInputStyle, marginBottom: 0 }} />
            </div>
            <button type="submit" style={{ ...sidebarBtnStyle, background: '#475569' }}>+ Add Custom Edge Link</button>
          </form>
        </div>
      </div>

      {/* 🔮 CANVAS BOARD AND DATA TRACKER ROW WORKSPACE (Right Side) */}
      <div style={{ flexGrow: 1, height: '100vh', display: 'flex', flexDirection: 'column' }}>
        
        
        {/* TOP: Canvas Panel Rendering Viewport */}
        <div style={{ flexGrow: 1, position: 'relative', background: '#ffff', borderBottom: '1px solid #e2e8f0' }}>
          
                  <ReactFlow
            // 🔍 DYNAMIC DUPLICATION LAYER FOR NODES:
            // Triggers for BOTH Prim's and Kruskal's upon completion.
            nodes={
              (selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL') && description.includes('complete')
                ? [
                    ...nodes, // Keeps your original graph nodes undisturbed on the left
                    ...nodes.map(n => ({
                      ...n,
                      id: `${n.id}-mst`, // Appends unique modifier to avoid element collision conflicts
                      position: { x: n.position.x + 500, y: n.position.y }, // Draws them side-by-side to the right
                      style: { ...n.style, background: '#bbf7d0', border: '2px solid #22c55e', color: '#15803d' } // Turns them uniform MST Green
                    }))
                  ]
                : nodes
            }
            // 🔍 DYNAMIC EDGES LAYER FOR MST EXTRACTION:
            // Filters out all non-MST links on the right side and displays only the green paths chosen by the algorithm
            edges={
              (selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL') && description.includes('complete')
                ? [
                    ...edges, // Original network lines remain fully visible on the left graph model
                    ...edges
                      .filter(e => e.style?.stroke === '#22c55e') // Selects only the active green MST paths
                      .map(e => ({
                        ...e,
                        id: `${e.id}-mst-tree`,
                        source: `${e.source}-mst`, // Links cleanly to the newly offset target vertices
                        target: `${e.target}-mst`
                      }))
                  ]
                : edges
            }
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            fitView
          >
            <Controls />
            <MiniMap />
          </ReactFlow>
          </div>

             {/* 📊 BOTTOM: Compact Analytics Rows */}
        <div
          style={{
            background: 'white',
            padding: '10px 20px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: '0 -4px 6px -1px rgba(0, 0, 0, 0.05)',
          }}
        >
          {/* Row 1: Source / Start Node */}
          <div
            style={{
              background: '#f8fafc',
              padding: '6px 14px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', minWidth: '170px' }}>
              {selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL' ? 'Source Node:' : '🏁 Start Node:'}
            </span>
            <div style={{ fontFamily: 'sans-serif', fontSize: '0.9rem', fontWeight: 'bold', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span>{startNodeId ? `Node ${startNodeId}` : 'None Selected'}</span>

              {(selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderLeft: '1px solid #cbd5e1', paddingLeft: '12px' }}>
                  <span style={{ fontSize: '0.7rem', color: '#16a34a', textTransform: 'uppercase' }}>Evaluated:</span>
                  {visitedNodes.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 'normal' }}>None</span>
                  ) : (
                    visitedNodes.map((nodeId) => (
                      <span key={nodeId} style={{ background: '#bbf7d0', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>
                        {nodeId}
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Active Storage */}
          <div
            style={{
              background: '#f0f9ff',
              padding: '6px 14px',
              borderRadius: '6px',
              border: '1px solid #bae6fd',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#0369a1', textTransform: 'uppercase', minWidth: '170px' }}>
              📦 {selectedAlgo === 'BFS' ? 'Queue (FIFO):' : selectedAlgo === 'DFS' ? 'Stack (LIFO):' : 'Min Edge Keys:'}
            </span>
            <div style={{ fontFamily: 'monospace', fontSize: '0.9rem', fontWeight: 'bold', color: '#0c4a6e', whiteSpace: 'nowrap', overflowX: 'auto' }}>
              {memoryStructure.length === 0 ? 'Empty' : `[ ${memoryStructure.join(' , ')} ]`}
            </div>
          </div>

          {/* Row 3: Visited History / Total MST Cost */}
          <div
            style={{
              background: '#f0fdf4',
              padding: '6px 14px',
              borderRadius: '6px',
              border: '1px solid #bbf7d0',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#166534', textTransform: 'uppercase', minWidth: '170px' }}>
              {selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL' ? '💰 Total MST Cost:' : '🟢 Visited Set:'}
            </span>
            <div
              style={{
                fontFamily: selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL' ? 'sans-serif' : 'monospace',
                fontSize: '0.9rem',
                fontWeight: 'bold',
                color: '#14532d',
                whiteSpace: 'nowrap',
                overflowX: 'auto',
              }}
            >
              {selectedAlgo === 'PRIMS' || selectedAlgo === 'KRUSKAL'
                ? edges.reduce((sum, e) => (e.style?.stroke === '#22c55e' ? sum + (parseFloat(e.label as string) || 0) : sum), 0)
                : visitedNodes.length === 0
                ? 'Empty'
                : `{ ${visitedNodes.join(', ')} }`}
            </div>
          </div>
        </div>

</div> </div> );
}