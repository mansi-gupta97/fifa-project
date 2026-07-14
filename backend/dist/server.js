"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = require("./services/database");
const aiService_1 = require("./services/aiService");
const simulatorService_1 = require("./services/simulatorService");
// Initialize dotenv configuration
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
// Configure CORS
const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000', '*'];
app.use((0, cors_1.default)({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express_1.default.json());
// Socket.io initialization
const io = new socket_io_1.Server(server, {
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
        metrics: database_1.db.getMetrics(),
        incidents: database_1.db.getIncidents(),
        timeline: database_1.db.getTimeline(),
        resources: database_1.db.getResources()
    });
});
// 2. Chat with Co-Pilot
app.post('/api/chat', async (req, res) => {
    const { query } = req.body;
    if (!query) {
        return res.status(400).json({ error: 'Query is required' });
    }
    try {
        const response = await aiService_1.aiService.generateChatResponse(query);
        res.json({ response });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// 3. Summarize Active Alerts (AI Incident Summarizer)
app.post('/api/summarize-alerts', async (req, res) => {
    try {
        const activeIncidents = database_1.db.getIncidents().filter(i => i.status !== 'Resolved');
        const summary = await aiService_1.aiService.summarizeAlerts(activeIncidents);
        res.json({ summary });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// 4. Get Predictive Risks (Predictive Risk Engine)
app.get('/api/risks', async (req, res) => {
    try {
        const risks = await aiService_1.aiService.analyzeRisks();
        res.json(risks);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// 5. Create Manual Incident
app.post('/api/incidents/create', (req, res) => {
    const { title, description, category, severity, location } = req.body;
    if (!title || !category || !severity || !location) {
        return res.status(400).json({ error: 'Missing required incident fields' });
    }
    const newInc = database_1.db.addIncident({
        title,
        description: description || '',
        category,
        severity,
        location,
        status: 'Open'
    });
    database_1.db.addTimelineEvent(`Incident manual log: ${title} at ${location}`, category, severity);
    // Broadcast update
    io.emit('stadium_update', {
        metrics: database_1.db.getMetrics(),
        incidents: database_1.db.getIncidents(),
        timeline: database_1.db.getTimeline(),
        resources: database_1.db.getResources()
    });
    res.status(201).json(newInc);
});
// 6. Resolve Incident
app.post('/api/incidents/resolve', (req, res) => {
    const { id } = req.body;
    if (!id) {
        return res.status(400).json({ error: 'Incident ID is required' });
    }
    const updated = database_1.db.updateIncident(id, { status: 'Resolved' });
    if (updated) {
        database_1.db.addTimelineEvent(`Incident resolved: ${updated.title}`, updated.category, 'Green');
        // Broadcast update
        io.emit('stadium_update', {
            metrics: database_1.db.getMetrics(),
            incidents: database_1.db.getIncidents(),
            timeline: database_1.db.getTimeline(),
            resources: database_1.db.getResources()
        });
        res.json(updated);
    }
    else {
        res.status(404).json({ error: 'Incident not found' });
    }
});
// 7. Get Operational Report Text (Report Generator content engine)
app.get('/api/report', (req, res) => {
    const type = req.query.type;
    if (!type) {
        return res.status(400).json({ error: 'Report type is required' });
    }
    const metrics = database_1.db.getMetrics();
    const incidents = database_1.db.getIncidents();
    const resources = database_1.db.getResources();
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
        metrics: database_1.db.getMetrics(),
        incidents: database_1.db.getIncidents(),
        timeline: database_1.db.getTimeline(),
        resources: database_1.db.getResources()
    });
    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});
// Initialize simulation
simulatorService_1.simulatorService.init(io);
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`FIFA AI Operations Co-Pilot Backend running on port ${PORT}`);
});
