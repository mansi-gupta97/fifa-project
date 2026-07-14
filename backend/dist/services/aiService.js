"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiService = void 0;
const generative_ai_1 = require("@google/generative-ai");
const database_1 = require("./database");
class AIService {
    ai = null;
    constructor() {
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
            console.log('Gemini API Key detected. Initializing GoogleGenerativeAI client...');
            try {
                // Initialize the Gemini API client using modern GoogleGenerativeAI constructor
                this.ai = new generative_ai_1.GoogleGenerativeAI(apiKey);
            }
            catch (err) {
                console.error('Error initializing GoogleGenerativeAI:', err.message);
            }
        }
        else {
            console.log('No GEMINI_API_KEY found in environment variables. Falling back to Intelligent Mock AI Handler.');
        }
    }
    // Compile active stadium context as a clean text string for the LLM
    compileContext() {
        const metrics = database_1.db.getMetrics();
        const incidents = database_1.db.getIncidents();
        const resources = database_1.db.getResources();
        return JSON.stringify({
            stadium_telemetry: {
                capacity: metrics.totalCapacity,
                current_occupancy: metrics.currentOccupancy,
                occupancy_percent: metrics.occupancyPercentage,
                weather: metrics.weather,
                match: metrics.matchState
            },
            gate_status: metrics.gates,
            parking_status: metrics.parking,
            active_incidents: incidents.filter(i => i.status !== 'Resolved'),
            current_resource_allocation: resources
        }, null, 2);
    }
    // Fallback heuristic model for offline / zero-config operations
    mockAIResponse(query) {
        const lower = query.toLowerCase();
        const metrics = database_1.db.getMetrics();
        const incidents = database_1.db.getIncidents().filter(i => i.status !== 'Resolved');
        if (lower.includes('gate c') || lower.includes('gate c overcrowded') || lower.includes('overcrowded')) {
            const gateC = metrics.gates.find(g => g.name === 'Gate C');
            const scannerInc = incidents.find(i => i.location.includes('Gate C'));
            return `**Operational Update - Gate C Overcrowding:**\n\n` +
                `Gate C is currently operating at **${gateC?.occupancy}% capacity** with queue times averaging **${gateC?.queueLength} minutes**. ` +
                `This bottleneck is primarily caused by: \n` +
                `1. **Ticket Scanner Error:** ${scannerInc ? scannerInc.description : 'Technical fault with automated turnstiles.'}\n` +
                `2. **Arrival Wave:** High volume of spectators arriving late from the external East Parking Lot.\n\n` +
                `**Action Plan:**\n` +
                `- Reassign 12 volunteers from Gate F (currently underutilized) to Gate C to manually scan tickets and guide spectators.\n` +
                `- Broadcast a message to parking shuttles to redirect incoming fans towards Gate A and Gate E.\n` +
                `- Request local security units to form a queue buffer at Concourse 1.`;
        }
        if (lower.includes('incident') || lower.includes('immediate attention') || lower.includes('what should i do first')) {
            const active = incidents.filter(i => i.severity === 'Red' || i.severity === 'Orange');
            if (active.length === 0) {
                return `All major incidents have been resolved. The current pending alerts are minor. You should monitor Gate flows and parking queue levels.`;
            }
            let resp = `**Priority Response Recommendations (Critical Alerts):**\n\n`;
            active.forEach((inc, idx) => {
                resp += `${idx + 1}. **${inc.title}** [Severity: **${inc.severity}** | Location: **${inc.location}**]\n` +
                    `   - *Status:* ${inc.status}\n` +
                    `   - *Issue:* ${inc.description}\n` +
                    `   - *Immediate Command:* ${inc.category === 'Medical' ? 'Verify medical responder arrival and clear transit lane.' : 'Deploy volunteers to buffer queues and check device status.'}\n\n`;
            });
            resp += `*Organizer Action:* Focus first on the ${active[0]?.title || 'Red Alert'} to mitigate safety escalation risks.`;
            return resp;
        }
        if (lower.includes('volunteer') || lower.includes('reassign') || lower.includes('staff')) {
            return `**AI Resource Optimization Recommendations:**\n\n` +
                `- **Volunteer Reallocation:** Move **12 volunteers** from **Gate F** (occupancy 18%, 2-min queue) to **Gate C** (occupancy 98%, 35-min queue) immediately to assist with manual ticket scanning and crowd direction.\n` +
                `- **Medical Deployment:** Deploy **2 medical units** to the **East Stand (Block D)** to assist with the ongoing medical report and provide a localized response presence.\n` +
                `- **Security Movement:** Shift **5 security personnel** from **Gate A** to **Gate B** to assist with managing the increasing entrance line.`;
        }
        if (lower.includes('predict') || lower.includes('congestion') || lower.includes('next 30')) {
            return `**Predictive Analytics Engine (30-Minute Forecast):**\n\n` +
                `- **Gate Congestion:** Gate B is expected to reach **Critical Status** (occupancy > 90%, queue > 25 minutes) as parking shuttle arrivals peak. Gate C will remain congested until scanner hardware is fixed.\n` +
                `- **Transit Demand:** Express Route 2 shuttle delays will likely increase from 18 to **24 minutes** due to match-day corridor traffic. We recommend activating auxiliary shuttle routing via West Loop.\n` +
                `- **Stadium Exit Flow:** With the match in the 55th minute, early exit waves are projected to begin around the 80th minute. High density expected in the South and East concourses.`;
        }
        if (lower.includes('summarize') || lower.includes('operations') || lower.includes('today')) {
            return `**FIFA AI Operations Summary:**\n\n` +
                `* **Match State:** USA vs England (1-1), 55th minute. Attendance is high (${metrics.currentOccupancy} in stadium).\n` +
                `* **Crowd Flow:** Moderate overall. However, Gate C is a critical hotspot (98% capacity, 35m queue) due to scanner issues. Gate B is rising. Gate A, E, and F remain highly fluid.\n` +
                `* **Alert Status:** 1 Red (Gate C Scanner/Crowd), 1 Orange (Medical near Block D - Responding), 1 Yellow (Shuttle delays), 1 Green (Slip resolved).\n` +
                `* **Logistics:** Parking lots A & B are nearly full. Shuttle services are experiencing delays. Sustainability metrics show normal power draw and waste collections.`;
        }
        if (lower.includes('emergency') || lower.includes('evacuation') || lower.includes('response plan')) {
            return `**Emergency Response Protocol - Active Incidents:**\n\n` +
                `**1. Crowd Surge at Gate C:**\n` +
                `- Temporarily hold entry at Gate C. \n` +
                `- Open overflow/auxiliary Gate E access gates.\n` +
                `- Broadcast digital/audio notices to incoming fans: *"Gate C is experiencing delays, please proceed to Gate E or F."*\n\n` +
                `**2. Impending Rain Action:**\n` +
                `- Rain probability is at 35% with overcast conditions. If rain begins, initiate *Indoor Shelter Protocol* by opening interior concourse plazas and activating digital wayfinding screens to guide fans to covered spaces.`;
        }
        return `**FIFA AI Assistant Co-Pilot:**\n\n` +
            `I am monitoring the stadium live feed. I can assist with queries regarding gate queues, active medical/security incidents, staff allocations, or weather/parking status.\n\n` +
            `*Try asking: "Why is Gate C overcrowded?" or "Where should I reassign volunteers?"*`;
    }
    // Main chat completions function
    async generateChatResponse(query) {
        if (!this.ai) {
            // API Key is not set, use mock responder
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve(this.mockAIResponse(query));
                }, 800);
            });
        }
        try {
            const context = this.compileContext();
            const systemInstruction = `You are the FIFA AI Operations Co-Pilot, an intelligent assistant built for FIFA World Cup 2026 organizers.
You assist venue operators in managing crowd flow, safety, medical calls, transportation, and resources.
Below is the current LIVE JSON telemetry of the stadium:
${context}

When answering organizer queries:
- Be concise, direct, and actionable. Use bullet points and bold text where appropriate.
- Refer to real numbers and locations in the telemetry (e.g. Gate C occupancy %, Block D medical status).
- Propose clear solutions (e.g., move volunteers from low-demand to high-demand gates).
- Keep in mind match state and weather (e.g. rain forecasts require canopy/shelter plans).
- Adopt a professional, authoritative, and helpful tone.`;
            // Use the generative model client to complete
            const model = this.ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: query }] }],
                generationConfig: {
                    temperature: 0.2,
                },
                systemInstruction: systemInstruction
            });
            return result.response.text();
        }
        catch (err) {
            console.error('Gemini API call failed, falling back to Mock AI:', err.message);
            return this.mockAIResponse(query) + `\n\n*(Note: Gemini API returned an error: "${err.message}". Using local backup analysis.)*`;
        }
    }
    // Automatic alert summarization
    async summarizeAlerts(incidents) {
        const list = incidents.map(i => `- ${i.title} (${i.severity}) at ${i.location}: ${i.description}`).join('\n');
        const weather = database_1.db.getMetrics().weather;
        const prompt = `Below is a list of active stadium alerts and weather conditions:
${list}
Weather: ${weather.temp}°C, ${weather.condition}, Rain Probability: ${weather.rainProbability}%

Generate a concise, 2-line urgent operational report summarizing the critical situations and advising exact action commands (e.g. where to send security/medical, redirecting fans, shelter protocols).`;
        if (!this.ai) {
            // Simple mock summary
            return `Critical congestion detected at Gate C (malfunctioning ticket scanner). Deploy 12 additional volunteers immediately to clear queues and redirect incoming spectators to Gate A and Gate E. Medical emergency responding near Block D; keep transit corridors clear. Rain showers predicted shortly; prepare indoor shelter placards.`;
        }
        try {
            const model = this.ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.1 }
            });
            return result.response.text().trim();
        }
        catch (err) {
            return `Critical congestion detected at Gate C (malfunctioning ticket scanner). Deploy 12 additional volunteers immediately to clear queues and redirect incoming spectators to Gate A and Gate E. Medical emergency responding near Block D; keep transit corridors clear. Rain showers predicted shortly; prepare indoor shelter placards.`;
        }
    }
    // Predictive Risk Engine Analysis
    async analyzeRisks() {
        const metrics = database_1.db.getMetrics();
        const incidents = database_1.db.getIncidents().filter(i => i.status !== 'Resolved');
        // Return structured risks
        const risks = [
            {
                category: 'Crowd Stampede',
                riskLevel: 'High',
                description: 'Gate C queue crowding density exceeds safety bounds. Ticket scanner breakdown compounding risk.'
            },
            {
                category: 'Long Queues',
                riskLevel: 'Critical',
                description: 'Gate C queue time is 35 minutes. Gate B queue is rising (18 minutes).'
            },
            {
                category: 'Security Hotspots',
                riskLevel: 'Medium',
                description: 'High densities at concourse entry channels. Alcohol sales restrictions beginning shortly.'
            },
            {
                category: 'Transport Delays',
                riskLevel: 'High',
                description: 'Shuttle Bus Terminal A experiencing 18-minute delays on Express Route 2 due to corridor traffic.'
            },
            {
                category: 'Parking Shortages',
                riskLevel: 'Critical',
                description: 'Lots A & B are above 80% occupancy. Shifting incoming parking vehicles to Lots C & D.'
            },
            {
                category: 'Food Court Congestion',
                riskLevel: 'Medium',
                description: 'Concourse Level 2 food lines peaking due to half-time proximity waves.'
            }
        ];
        // Dynamically adjust based on active incidents
        const hasGateCIncident = incidents.some(i => i.location.includes('Gate C') && i.status !== 'Resolved');
        if (!hasGateCIncident) {
            risks[0].riskLevel = 'Low';
            risks[0].description = 'Entrance crowds flowing normally at all ticket scan gates.';
            risks[1].riskLevel = 'Medium';
            risks[1].description = 'Standard queue times across gates (< 10 minutes).';
        }
        return risks;
    }
}
exports.aiService = new AIService();
