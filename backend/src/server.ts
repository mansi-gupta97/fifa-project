import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './services/database';
import { aiService } from './services/aiService';
import { simulatorService } from './services/simulatorService';

// Initialize dotenv configuration
dotenv.config();

const app = express();
const server = http.createServer(app);

// Configure CORS
const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000', '*'];
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

app.use(express.json());

// Socket.io initialization
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Seed status logs
console.log('Starting FIFA AI Operations Co-Pilot Backend Server...');

// API Endpoints

// 1. Get Live State
app.get('/api/state', (req, res) => {
  res.json({
    metrics: db.getMetrics(),
    incidents: db.getIncidents(),
    timeline: db.getTimeline(),
    resources: db.getResources()
  });
});

// 2. Chat with Co-Pilot
app.post('/api/chat', async (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }
  
  try {
    const response = await aiService.generateChatResponse(query);
    res.json({ response });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Summarize Active Alerts (AI Incident Summarizer)
app.post('/api/summarize-alerts', async (req, res) => {
  try {
    const activeIncidents = db.getIncidents().filter(i => i.status !== 'Resolved');
    const summary = await aiService.summarizeAlerts(activeIncidents);
    res.json({ summary });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Predictive Risks (Predictive Risk Engine)
app.get('/api/risks', async (req, res) => {
  try {
    const risks = await aiService.analyzeRisks();
    res.json(risks);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Create Manual Incident
app.post('/api/incidents/create', (req, res) => {
  const { title, description, category, severity, location } = req.body;
  if (!title || !category || !severity || !location) {
    return res.status(400).json({ error: 'Missing required incident fields' });
  }

  const newInc = db.addIncident({
    title,
    description: description || '',
    category,
    severity,
    location,
    status: 'Open'
  });

  db.addTimelineEvent(`Incident manual log: ${title} at ${location}`, category, severity);
  
  // Broadcast update
  io.emit('stadium_update', {
    metrics: db.getMetrics(),
    incidents: db.getIncidents(),
    timeline: db.getTimeline(),
    resources: db.getResources()
  });

  res.status(201).json(newInc);
});

// 6. Resolve Incident
app.post('/api/incidents/resolve', (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Incident ID is required' });
  }

  const updated = db.updateIncident(id, { status: 'Resolved' });
  if (updated) {
    db.addTimelineEvent(`Incident resolved: ${updated.title}`, updated.category, 'Green');
    
    // Broadcast update
    io.emit('stadium_update', {
      metrics: db.getMetrics(),
      incidents: db.getIncidents(),
      timeline: db.getTimeline(),
      resources: db.getResources()
    });

    res.json(updated);
  } else {
    res.status(404).json({ error: 'Incident not found' });
  }
});

// 7. Get Operational Report Text (Report Generator content engine)
app.get('/api/report', (req, res) => {
  const type = req.query.type as string;
  if (!type) {
    return res.status(400).json({ error: 'Report type is required' });
  }

  const metrics = db.getMetrics();
  const incidents = db.getIncidents();
  const resources = db.getResources();

  let title = '';
  let content = '';

  switch (type.toLowerCase()) {
    case 'matchsummary':
      title = 'Match Day Summary Report';
      content = `FIFA World Cup 2026 Operations Center\n` +
                `Venue Location: MetLife Stadium, NY/NJ\n` +
                `Event Match: ${metrics.matchState.teams}\n` +
                `Active Game Time: Minute ${metrics.matchState.minute} (${metrics.matchState.half === 1 ? '1st Half' : '2nd Half'})\n` +
                `Current Scoreline: ${metrics.matchState.score}\n\n` +
                `Overall Attendance: ${metrics.currentOccupancy} spectators (${metrics.occupancyPercentage}% stadium capacity).\n` +
                `Entrance Flow: Gate occupancy rates average 47.7%, with specific congestion hotspots currently undergoing crowd control protocols.`;
      break;
    case 'incidentreport':
      const resolved = incidents.filter(i => i.status === 'Resolved');
      const unresolved = incidents.filter(i => i.status !== 'Resolved');
      title = 'Active Stadium Incidents Report';
      content = `Live Incident Feed Summary:\n` +
                `- Total Unresolved Alerts: ${unresolved.length}\n` +
                `- Total Resolved Logged Events: ${resolved.length}\n\n` +
                `List of Pending Critical & High Severity Situations:\n` +
                unresolved.map(i => `* [${i.severity}] ${i.title} at ${i.location} (Status: ${i.status}) - ${i.description}`).join('\n') +
                `\n\nAll emergency units (Security, Medical) have been dispatched accordingly.`;
      break;
    case 'volunteerperformance':
      title = 'Volunteer Performance & Location Report';
      content = `Volunteer Deployment Matrix:\n` +
                resources.filter(r => r.category === 'Volunteers').map(r => `* Location: ${r.location} | Active: ${r.allocated} | Recommended: ${r.recommended} (Variance: ${r.allocated - r.recommended})`).join('\n') +
                `\n\nOverall Rating: 94.2% operational satisfaction. Key reallocations are currently active to resolve Gate C congestion bottlenecks.`;
      break;
    case 'crowdanalysis':
      title = 'Stadium Crowd Analysis & Density Report';
      content = `Gate Densities and Queue Flow Times:\n` +
                metrics.gates.map(g => `* ${g.name}: Density ${g.occupancy}% | Queue: ${g.queueLength} minutes | Status: ${g.status}`).join('\n') +
                `\n\nAnalysis: Gate C is experiencing critical crowd congestion (35 min queue length). Gate B is slow. All other gates are operating within safe bounds. Re-routing plans have been broadcast to spectators.`;
      break;
    case 'transportreport':
      title = 'Transportation and Parking Hub Report';
      content = `Parking Lot Capacity Status:\n` +
                metrics.parking.map(p => `* ${p.name}: ${p.occupancy}% Occupied [Status: ${p.status}]`).join('\n') +
                `\nTransit Logistics:\n` +
                `- Shuttle Route 1: Normal operations (3 min interval).\n` +
                `- Shuttle Route 2 (Express Route): 18-minute delay reported due to perimeter congestion.\n` +
                `- Metro Station Entry: High volume buffering active.`;
      break;
    case 'sustainabilityreport':
      title = 'Stadium Sustainability & Waste Metrics';
      content = `Green Operations Audit:\n` +
                `- Solar Canopy Generation: 142 kW/h (meeting 32% of active stadium lighting power)\n` +
                `- Grid Power Consumption: 342 kW/h\n` +
                `- Water Reuse Index: 92% (irrigation and sanitary toilets recycling)\n` +
                `- Waste Segregation Rate: 78% (Recyclables/Organic compost collected at Level 1 & 2 bins)\n` +
                `- Shuttle Transit Carbon Offset: Approx. 4.2 Metric Tons CO2 offset by high passenger fill rates.`;
      break;
    default:
      title = 'FIFA Operations Report';
      content = 'No details available.';
  }

  res.json({ title, content, timestamp: new Date().toLocaleString() });
});

// Socket.io connections
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  // Send initial data to newly connected client
  socket.emit('stadium_update', {
    metrics: db.getMetrics(),
    incidents: db.getIncidents(),
    timeline: db.getTimeline(),
    resources: db.getResources()
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Initialize simulation
simulatorService.init(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`FIFA AI Operations Co-Pilot Backend running on port ${PORT}`);
});
