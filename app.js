// app.js — Campus navigation chatbot (frontend-only)
// - Interactive SVG map
// - Graph of nodes + edges
// - Dijkstra shortest path
// - Chat-like parser for simple queries

// --------- 1) Dataset: nodes with coordinates and edges ---------
const graph = {
  nodes: {
    "Main Gate": { id: "Main Gate", x: 100, y: 350, info: "Main entrance and security." },
    "Admin Block": { id: "Admin Block", x: 260, y: 120, info: "Administration offices." },
    "Library": { id: "Library", x: 500, y: 120, info: "Central library with reading halls." },
    "CSE Block": { id: "CSE Block", x: 760, y: 120, info: "Computer Science building." },
    "ECE Block": { id: "ECE Block", x: 760, y: 300, info: "Electronics & Communication building." },
    "Cafeteria": { id: "Cafeteria", x: 500, y: 320, info: "Main campus cafeteria." },
    "Auditorium": { id: "Auditorium", x: 350, y: 360, info: "Auditorium and seminar hall." },
    "Sports Complex": { id: "Sports Complex", x: 120, y: 550, info: "Playground, courts and gym." },
    "Hostel A": { id: "Hostel A", x: 720, y: 530, info: "Student housing - Block A." },
    "Hostel B": { id: "Hostel B", x: 520, y: 550, info: "Student housing - Block B." }
  },

  // adjacency list — undirected graph; weight = Euclidean distance (computed later)
  edges: [
    ["Main Gate", "Admin Block"],
    ["Admin Block", "Library"],
    ["Library", "CSE Block"],
    ["Library", "Cafeteria"],
    ["Cafeteria", "ECE Block"],
    ["Cafeteria", "Auditorium"],
    ["Auditorium", "Admin Block"],
    ["Auditorium", "Sports Complex"],
    ["Sports Complex", "Main Gate"],
    ["Cafeteria", "Hostel B"],
    ["Hostel B", "Hostel A"],
    ["Hostel A", "ECE Block"],
    ["CSE Block", "Hostel A"],
    ["ECE Block", "CSE Block"]
  ]
};

// Build adjacency map with numeric weights
const adjacency = {};
for (const id in graph.nodes) adjacency[id] = [];

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx*dx + dy*dy);
}

for (const [a, b] of graph.edges) {
  const w = Math.round(dist(graph.nodes[a], graph.nodes[b]));
  adjacency[a].push({ to: b, w });
  adjacency[b].push({ to: a, w });
}

// --------- 2) Dijkstra shortest path ---------
function dijkstra(startId, endId) {
  if (!graph.nodes[startId] || !graph.nodes[endId]) return null;
  const pq = new Map(); // map of node->distance (we'll emulate a simple PQ)
  const distMap = {};
  const prev = {};

  for (const id in graph.nodes) {
    distMap[id] = Infinity;
    prev[id] = null;
    pq.set(id, Infinity);
  }
  distMap[startId] = 0;
  pq.set(startId, 0);

  while (pq.size > 0) {
    // extract min
    let u = null;
    let min = Infinity;
    for (const [k, v] of pq.entries()) {
      if (v < min) { min = v; u = k; }
    }
    pq.delete(u);
    if (u === endId) break;

    for (const edge of adjacency[u]) {
      const alt = distMap[u] + edge.w;
      if (alt < distMap[edge.to]) {
        distMap[edge.to] = alt;
        prev[edge.to] = u;
        if (pq.has(edge.to)) pq.set(edge.to, alt);
      }
    }
  }

  // build path
  if (distMap[endId] === Infinity) return null;
  const path = [];
  let cur = endId;
  while (cur) { path.unshift(cur); cur = prev[cur]; }
  return { path, distance: Math.round(distMap[endId]) };
}

// --------- 3) Map rendering (SVG) and UI wiring ---------
const svg = document.getElementById('campusMap');
const nodesLayer = document.getElementById('nodes');
const edgesLayer = document.getElementById('edges');
const pathLayer = document.getElementById('pathLayer');

const startSelect = document.getElementById('startSelect');
const endSelect = document.getElementById('endSelect');
const findBtn = document.getElementById('findBtn');
const clearBtn = document.getElementById('clearBtn');
const messagesEl = document.getElementById('messages');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

let currentStart = null;
let currentEnd = null;

// populate selects
function populateSelects() {
  const keys = Object.keys(graph.nodes);
  for (const id of keys) {
    const o1 = document.createElement('option'); o1.value = id; o1.textContent = id;
    const o2 = document.createElement('option'); o2.value = id; o2.textContent = id;
    startSelect.appendChild(o1);
    endSelect.appendChild(o2);
  }
}
populateSelects();

// draw edges
function drawEdges() {
  edgesLayer.innerHTML = '';
  for (const [a, b] of graph.edges) {
    const A = graph.nodes[a];
    const B = graph.nodes[b];
    const line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1', A.x); line.setAttribute('y1', A.y);
    line.setAttribute('x2', B.x); line.setAttribute('y2', B.y);
    line.setAttribute('stroke', '#333');
    line.setAttribute('stroke-width', '2');
    line.setAttribute('opacity', '0.7');
    edgesLayer.appendChild(line);
  }
}
drawEdges();

// draw nodes (as circles with labels) and attach click handlers
function drawNodes() {
  nodesLayer.innerHTML = '';
  for (const id in graph.nodes) {
    const node = graph.nodes[id];
    // group for circle + label
    const g = document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('class', 'map-node');
    g.setAttribute('data-id', id);
    g.style.cursor = 'pointer';

    const circle = document.createElementNS('http://www.w3.org/2000/svg','circle');
    circle.setAttribute('cx', node.x);
    circle.setAttribute('cy', node.y);
    circle.setAttribute('r', 14);
    circle.setAttribute('fill', '#2b8df7');
    circle.setAttribute('stroke', '#083a8a');
    circle.setAttribute('stroke-width', '2');
    circle.setAttribute('filter', 'none');

    const label = document.createElementNS('http://www.w3.org/2000/svg','text');
    label.setAttribute('x', node.x + 20);
    label.setAttribute('y', node.y + 6);
    label.textContent = id;
    label.setAttribute('font-size', '14');
    label.setAttribute('fill', '#072033');

    g.appendChild(circle);
    g.appendChild(label);
    nodesLayer.appendChild(g);

    // click to set start / end
    g.addEventListener('click', (e) => {
      handleNodeClick(id);
    });

    // tooltip on hover (title)
    const title = document.createElementNS('http://www.w3.org/2000/svg','title');
    title.textContent = node.info;
    g.appendChild(title);
  }
}
drawNodes();

// highlight selection and path
function renderPath(pathNodes) {
  pathLayer.innerHTML = '';
  if (!pathNodes || pathNodes.length === 0) return;

  // draw polyline
  const points = pathNodes.map(id => `${graph.nodes[id].x},${graph.nodes[id].y}`).join(' ');
  const poly = document.createElementNS('http://www.w3.org/2000/svg','polyline');
  poly.setAttribute('points', points);
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', '#14b37d');
  poly.setAttribute('stroke-width', '8');
  poly.setAttribute('stroke-linecap', 'round');
  poly.setAttribute('stroke-linejoin', 'round');
  poly.setAttribute('opacity', '0.95');
  pathLayer.appendChild(poly);

  // highlight nodes on path
  for (const id of pathNodes) {
    const n = graph.nodes[id];
    const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx', n.x);
    c.setAttribute('cy', n.y);
    c.setAttribute('r', 10);
    c.setAttribute('fill', '#14b37d');
    c.setAttribute('stroke', '#065a3a');
    c.setAttribute('stroke-width', '2');
    pathLayer.appendChild(c);
  }
}

// update node visuals based on start/end
function refreshNodeStyles() {
  const groups = nodesLayer.querySelectorAll('g.map-node');
  groups.forEach(g => {
    const id = g.getAttribute('data-id');
    const circle = g.querySelector('circle');
    if (id === currentStart) {
      circle.setAttribute('fill', '#ff9f1c'); // orange
      circle.setAttribute('r', 16);
    } else if (id === currentEnd) {
      circle.setAttribute('fill', '#9b5de5'); // purple
      circle.setAttribute('r', 16);
    } else {
      circle.setAttribute('fill', '#2b8df7');
      circle.setAttribute('r', 14);
    }
  });
}

// handle clicking a node: toggle start/end selection
function handleNodeClick(id) {
  // If neither set, set start. If start set and clicked node != start, set end.
  // If clicked equals start -> unset start. If clicked equals end -> unset end.
  if (!currentStart && !currentEnd) {
    currentStart = id;
    startSelect.value = id;
    appendMsg(`Start set to "${id}" (by clicking)`, 'bot');
  } else if (currentStart && !currentEnd) {
    if (id === currentStart) {
      currentStart = null;
      startSelect.value = '';
      appendMsg(`Start cleared`, 'bot');
    } else {
      currentEnd = id;
      endSelect.value = id;
      appendMsg(`End set to "${id}" (by clicking)`, 'bot');
      // auto-run route
      runRoute();
    }
  } else if (!currentStart && currentEnd) {
    if (id === currentEnd) {
      currentEnd = null;
      endSelect.value = '';
      appendMsg(`End cleared`, 'bot');
    } else {
      currentStart = id;
      startSelect.value = id;
      appendMsg(`Start set to "${id}" (by clicking)`, 'bot');
    }
  } else {
    // both set: clicking toggles between clearing and reassigning
    if (id === currentStart) { currentStart = null; startSelect.value = ''; appendMsg(`Start cleared`, 'bot'); }
    else if (id === currentEnd) { currentEnd = null; endSelect.value = ''; appendMsg(`End cleared`, 'bot'); }
    else { currentStart = id; startSelect.value = id; appendMsg(`Start set to "${id}" (by clicking)`, 'bot'); }
  }
  refreshNodeStyles();
  if (currentStart && currentEnd) runRoute();
}

// --------- 4) UI actions ---------
function appendMsg(text, who='bot') {
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + (who === 'user' ? 'user' : 'bot');
  wrap.textContent = text;
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

findBtn.addEventListener('click', () => {
  currentStart = startSelect.value || null;
  currentEnd = endSelect.value || null;
  if (!currentStart || !currentEnd) {
    appendMsg('Please select both start and end points.', 'bot');
    return;
  }
  refreshNodeStyles();
  runRoute();
});

clearBtn.addEventListener('click', () => {
  currentStart = null; currentEnd = null;
  startSelect.value = ''; endSelect.value = '';
  pathLayer.innerHTML = '';
  refreshNodeStyles();
  appendMsg('Cleared selection and route.', 'bot');
});

// run route and display directions
function runRoute() {
  if (!currentStart || !currentEnd) return;
  appendMsg(`Computing route from "${currentStart}" to "${currentEnd}"...`, 'bot');
  const route = dijkstra(currentStart, currentEnd);
  if (!route) {
    appendMsg(`No path found between ${currentStart} and ${currentEnd}.`, 'bot');
    pathLayer.innerHTML = '';
    return;
  }
  renderPath(route.path);
  const steps = generateDirections(route.path);
  appendMsg(`Distance ≈ ${route.distance} units. Steps:\n` + steps.join(' → '), 'bot');
}

// create human-friendly directions from node sequence
function generateDirections(pathArr) {
  if (!pathArr || pathArr.length === 0) return [];
  const steps = [];
  for (let i=0;i<pathArr.length;i++) {
    const node = pathArr[i];
    if (i === 0) steps.push(`Start at ${node}`);
    else steps.push(`Walk to ${node}`);
  }
  steps.push('You have arrived.');
  return steps;
}

// --------- 5) Chat parser: understand simple text requests ---------
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  appendMsg(text, 'user');
  chatInput.value = '';
  handleChatQuery(text);
});

function handleChatQuery(text) {
  // normalize
  const s = text.toLowerCase();

  // 1) "how do i get from X to Y" or "from X to Y"
  const fromTo = /from\s+([a-z0-9\s]+?)\s+(?:to|->)\s+([a-z0-9\s]+)$/i;
  const matchFT = text.match(fromTo);
  if (matchFT) {
    const a = titleCase(matchFT[1].trim());
    const b = titleCase(matchFT[2].trim());
    if (graph.nodes[a] && graph.nodes[b]) {
      currentStart = a; currentEnd = b;
      startSelect.value = a; endSelect.value = b;
      refreshNodeStyles();
      runRoute();
      return;
    } else {
      appendMsg(`I couldn't find "${a}" or "${b}" on the map. Check spelling or try a nearby landmark.`, 'bot');
      return;
    }
  }

  // 2) "how to get to X" or "take me to X"
  const toOnly = /(?:to|get to|take me to|reach)\s+([a-z0-9\s]+)$/i;
  const matchTo = text.match(toOnly);
  if (matchTo) {
    const target = titleCase(matchTo[1].trim());
    if (graph.nodes[target]) {
      // if a start is set, route from start. Otherwise assume Main Gate as start.
      const start = currentStart || 'Main Gate';
      currentStart = start; currentEnd = target;
      startSelect.value = start; endSelect.value = target;
      refreshNodeStyles();
      runRoute();
      return;
    } else {
      appendMsg(`I can't find "${target}" on the map. Try exact name like "CSE Block" or "Library".`, 'bot');
      return;
    }
  }

  // 3) "where is X" -> show location
  const where = /where\s+(?:is|are)\s+([a-z0-9\s]+)\??$/i;
  const mWhere = text.match(where);
  if (mWhere) {
    const name = titleCase(mWhere[1].trim());
    if (graph.nodes[name]) {
      const n = graph.nodes[name];
      appendMsg(`${name}: ${n.info}`, 'bot');
      // highlight target briefly
      currentEnd = name;
      endSelect.value = name;
      refreshNodeStyles();
      renderPath([name]); // highlight only that node
    } else appendMsg(`I couldn't find "${name}" on the campus map.`, 'bot');
    return;
  }

  // 4) fallback: try to match two known node names inside sentence
  const allNames = Object.keys(graph.nodes);
  const found = allNames.filter(n => text.toLowerCase().includes(n.toLowerCase()));
  if (found.length >= 2) {
    const a = found[0], b = found[1];
    currentStart = a; currentEnd = b;
    startSelect.value = a; endSelect.value = b;
    refreshNodeStyles();
    runRoute();
    return;
  } else if (found.length === 1) {
    const a = found[0];
    appendMsg(`I found "${a}". Use "How do I get from Main Gate to ${a}?" or click start and then click destination.`, 'bot');
    return;
  }

  // default help
  appendMsg('Sorry — I did not understand. Try: "How do I get from Library to CSE Block?" or "Where is Cafeteria?"', 'bot');
}

// small helper: Title Case
function titleCase(s) {
  return s.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

// show welcome
appendMsg('Hello — I am CampusNav. Ask me routes (e.g. "How do I get from Library to CSE Block?"). You can also pick points by clicking the map or using the dropdowns.');

