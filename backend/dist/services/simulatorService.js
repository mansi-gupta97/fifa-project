"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.simulatorService = void 0;
const database_1 = require("./database");
class SimulatorService {
    io = null;
    intervalId = null;
    init(io) {
        this.io = io;
        this.startSimulation();
    }
    startSimulation() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }
        console.log('Stadium Telemetry Simulation started.');
        this.intervalId = setInterval(() => {
            this.updateStadiumState();
        }, 5000); // Trigger every 5 seconds
    }
    updateStadiumState() {
        const metrics = database_1.db.getMetrics();
        const incidents = database_1.db.getIncidents();
        const resources = database_1.db.getResources();
        // 1. Advance match state minute
        let matchMinute = metrics.matchState.minute + 1;
        let matchHalf = metrics.matchState.half;
        if (matchMinute > 90) {
            matchMinute = 90; // cap at 90 for simulation simplicity
        }
        // Random chance of score change
        let score = metrics.matchState.score;
        if (matchMinute % 15 === 0 && Math.random() > 0.6) {
            const parts = score.split(' - ').map(Number);
            if (Math.random() > 0.5) {
                parts[0] += 1;
            }
            else {
                parts[1] += 1;
            }
            score = parts.join(' - ');
            database_1.db.addTimelineEvent(`GOAL! Match score updated to: ${score}`, 'Match', 'Green');
        }
        // 2. Slightly fluctuate occupancies and queue lengths
        const updatedGates = metrics.gates.map(gate => {
            let queueChange = Math.floor(Math.random() * 3) - 1; // -1, 0, or +1
            // If gate scanner issue is active at Gate C, keep queue long
            const hasScannerFault = incidents.some(i => i.location.includes(gate.name) && i.status !== 'Resolved');
            if (hasScannerFault) {
                queueChange = Math.floor(Math.random() * 2) + 1; // queue grows (+1 or +2)
            }
            let newQueue = gate.queueLength + queueChange;
            if (newQueue < 1)
                newQueue = 1;
            if (newQueue > 45)
                newQueue = 45;
            // Calculate occupancy percentage based on queue
            let newOcc = Math.floor(newQueue * 2.5) + 15;
            if (newOcc > 100)
                newOcc = 100;
            // Status classification
            let status = 'Normal';
            if (newQueue > 30)
                status = 'Critical';
            else if (newQueue > 20)
                status = 'Congested';
            else if (newQueue > 10)
                status = 'Slow';
            return {
                ...gate,
                queueLength: newQueue,
                occupancy: newOcc,
                status
            };
        });
        // Fluctuate parking lot occupancies
        const updatedParking = metrics.parking.map(lot => {
            let change = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
            let newOcc = lot.occupancy + change;
            if (newOcc > 100)
                newOcc = 100;
            if (newOcc < 30)
                newOcc = 30;
            let status = 'Available';
            if (newOcc >= 95)
                status = 'Full';
            else if (newOcc >= 80)
                status = 'Near Capacity';
            return {
                ...lot,
                occupancy: newOcc,
                status
            };
        });
        // Fluctuate total occupancy
        let capChange = Math.floor(Math.random() * 150) - 50; // Spectators entering/leaving
        let newCap = metrics.currentOccupancy + capChange;
        if (newCap > metrics.totalCapacity)
            newCap = metrics.totalCapacity;
        if (newCap < 50000)
            newCap = 50000;
        const occPct = Math.round((newCap / metrics.totalCapacity) * 100);
        const newMetrics = {
            ...metrics,
            currentOccupancy: newCap,
            occupancyPercentage: occPct,
            gates: updatedGates,
            parking: updatedParking,
            matchState: {
                ...metrics.matchState,
                minute: matchMinute,
                half: matchHalf,
                score
            }
        };
        database_1.db.updateMetrics(newMetrics);
        // 3. Random chance to trigger a new simulated operational alert
        if (Math.random() > 0.88) {
            this.generateRandomIncident();
        }
        // 4. Update resource recommended staff levels based on queue status
        const updatedResources = resources.map(res => {
            let recommended = res.recommended;
            if (res.category === 'Volunteers' || res.category === 'Security Staff') {
                const matchingGate = updatedGates.find(g => res.location.includes(g.name));
                if (matchingGate) {
                    if (matchingGate.status === 'Critical') {
                        recommended = Math.max(res.allocated + 10, 20 + Math.floor(Math.random() * 5));
                    }
                    else if (matchingGate.status === 'Congested') {
                        recommended = Math.max(res.allocated + 5, 15 + Math.floor(Math.random() * 3));
                    }
                    else if (matchingGate.status === 'Normal') {
                        recommended = Math.max(5, Math.floor(matchingGate.queueLength * 1.2));
                    }
                }
            }
            return {
                ...res,
                recommended
            };
        });
        database_1.db.updateResources(updatedResources);
        // 5. Emit live telemetry update via Socket.io
        if (this.io) {
            this.io.emit('stadium_update', {
                metrics: database_1.db.getMetrics(),
                incidents: database_1.db.getIncidents(),
                timeline: database_1.db.getTimeline(),
                resources: database_1.db.getResources()
            });
        }
    }
    generateRandomIncident() {
        const categories = ['Security', 'Medical', 'Transport', 'Facility'];
        const selectedCat = categories[Math.floor(Math.random() * categories.length)];
        let title = '';
        let description = '';
        let location = '';
        let severity = 'Yellow';
        switch (selectedCat) {
            case 'Security':
                title = 'Concourse Altercation';
                description = 'Minor dispute reported between spectators. Security officers nearby are responding.';
                location = 'Concourse Level 1 (South)';
                severity = 'Orange';
                break;
            case 'Medical':
                title = 'Dehydration Call';
                description = 'Spectator reporting fatigue and dehydration symptoms. Medical unit dispatched with fluids.';
                location = 'Block F (North Stand)';
                severity = 'Yellow';
                break;
            case 'Transport':
                title = 'Metro Station Congestion';
                description = 'High volumes of exiting fans causing queue build-up at Metro Entrance gate. Transit staff buffering flow.';
                location = 'Stadium Metro Plaza';
                severity = 'Orange';
                break;
            case 'Facility':
                title = 'Restroom Cleaning Required';
                description = 'Spectator reported water pooling on floor in Block B level 1 restroom. Cleaning crew dispatched.';
                location = 'Block B Level 1 Restroom';
                severity = 'Yellow';
                break;
        }
        const newInc = database_1.db.addIncident({
            title,
            description,
            category: selectedCat,
            severity,
            location,
            status: 'Open'
        });
        database_1.db.addTimelineEvent(`New incident reported: ${title} at ${location}`, selectedCat, severity);
        console.log(`Simulated Incident Generated: ${title} (${severity})`);
    }
    stopSimulation() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.log('Stadium Telemetry Simulation stopped.');
        }
    }
}
exports.simulatorService = new SimulatorService();
