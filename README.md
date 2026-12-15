# 🎓 Virtual Algorithm Sandbox

An interactive graph algorithm visualizer built with **React**, **TypeScript**, and **React Flow**. Designed to bridge the gap between theoretical pseudocode and visual execution, this sandbox lets users construct custom networks, step forward and backward through execution states, and inspect underlying data structures in real time.

---

## ✨ Key Features

* **4 Core Graph Algorithms:**
  * **Breadth-First Search (BFS):** Visualizes level-order traversal using a live FIFO Queue.
  * **Depth-First Search (DFS):** Visualizes deep branch exploration using a live LIFO Stack.
  * **Prim’s Algorithm (MST):** Greedy frontier expansion showing minimum edge selection and live tree cost.
  * **Kruskal’s Algorithm (MST):** Edge-sorting and Union-Find cycle detection, complete with a side-by-side extracted Minimum Spanning Tree comparison upon completion.
* **Time-Travel Execution Controls:** Step forward, step backward through execution history, or toggle auto-play mode.
* **Synchronized Pseudocode Tracker:** Highlights the exact line of logic executing at every frame alongside a plain-English step description.
* **Interactive Graph Builder:**
  * Generate randomized networks with one click.
  * Manually add custom vertices and drag-to-connect edges with dynamic weight prompts (automatically disabled for unweighted BFS/DFS traversals).
* **Live Memory & Metrics Inspector:** Real-time tracking of active storage structures (`Queue`, `Stack`, `Min-Edge Keys`), visited sets, and total MST path cost.

---

## 🧠 Architecture & Technical Highlights

Unlike static animations that pre-compute a video, this sandbox uses **JavaScript Generator Functions (`function*`)** combined with an immutable **History Stack**:

1. **Lazy State Evaluation:** Each algorithm yields a deterministic `AlgorithmStep` snapshot (node styles, edge highlights, active pseudocode line, and data structure state) only when requested by the player.
2. **Zero-Latency Time Travel:** Every yielded frame is cached in a reference history array (`historyRef`), allowing instant backward stepping (`⬅️ Back`) without re-running the algorithm.
3. **Context-Aware Edge Weighting:** Dynamically toggles edge weight rendering and prompts based on whether the active algorithm operates on weighted or unweighted graphs.

---

## 🛠️ Tech Stack

* **Frontend:** React, TypeScript
* **Graph Rendering Engine:** `@xyflow/react` (React Flow)
* **Build Tool:** Vite

---

## 🚀 Getting Started

### Prerequisites
* Node.js (v18 or higher)
* npm

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd YOUR_REPO_NAME
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. Open the local URL shown in your terminal (typically `http://localhost:5173`).

---

## 🗺️ Roadmap

* [ ] Add **Dijkstra’s** and **A\*** Shortest Path algorithms.
* [ ] Add an execution speed slider (`0.5x`, `1x`, `2x`) for Auto-Play mode.
* [ ] Export and import custom graphs as JSON files.
