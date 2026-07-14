import mongoose from 'mongoose';
import * as fs from 'fs';
import * as path from 'path';

// Define TS Types for our schemas
export interface GateData {
  name: string;
  occupancy: number; // percentage
  queueLength: number; // in minutes
  status: 'Normal' | 'Slow' | 'Congested' | 'Critical';
}

export interface ParkingData {
  name: string;
  occupancy: number; // percentage
  status: string;
}

export interface StadiumMetrics {
  totalCapacity: number;
  currentOccupancy: number;
  occupancyPercentage: number;
  gates: GateData[];
  parking: ParkingData[];
  weather: {
    temp: number;
    condition: string;
    rainProbability: number;
  };
  matchState: {
    teams: string;
    score: string;
    minute: number;
    half: number;
  };
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  category: 'Security' | 'Medical' | 'Transport' | 'Crowd' | 'Facility';
  severity: 'Green' | 'Yellow' | 'Orange' | 'Red';
  location: string;
  timestamp: string;
  status: 'Open' | 'Responding' | 'Resolved';
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  message: string;
  category: string;
  severity: string;
}

export interface ResourceAllocation {
  category: string; // Volunteers, Security, Medical, Shuttles, Cleaners
  location: string;
  allocated: number;
  recommended: number;
}

// Seed Data
const defaultMetrics: StadiumMetrics = {
  totalCapacity: 75000,
  currentOccupancy: 64250,
  occupancyPercentage: 86,
  gates: [
    { name: 'Gate A', occupancy: 42, queueLength: 5, status: 'Normal' },
    { name: 'Gate B', occupancy: 82, queueLength: 18, status: 'Slow' },
    { name: 'Gate C', occupancy: 98, queueLength: 35, status: 'Critical' },
    { name: 'Gate D', occupancy: 58, queueLength: 12, status: 'Normal' },
    { name: 'Gate E', occupancy: 28, queueLength: 4, status: 'Normal' },
    { name: 'Gate F', occupancy: 18, queueLength: 2, status: 'Normal' }
  ],
  parking: [
    { name: 'Lot A (North)', occupancy: 94, status: 'Full' },
    { name: 'Lot B (East)', occupancy: 82, status: 'Near Capacity' },
    { name: 'Lot C (West)', occupancy: 45, status: 'Available' },
    { name: 'Lot D (South)', occupancy: 68, status: 'Available' }
  ],
  weather: {
    temp: 24,
    condition: 'Overcast, light wind',
    rainProbability: 35
  },
  matchState: {
    teams: 'USA vs England',
    score: '1 - 1',
    minute: 55,
    half: 2
  }
};

const defaultIncidents: Incident[] = [
  {
    id: 'inc-1',
    title: 'Gate C Crowd Congestion',
    description: 'Ticket scanner malfunction at Gate C is causing a massive queue buildup. Crowd density exceeds 98%.',
    category: 'Crowd',
    severity: 'Red',
    location: 'Gate C Entrance',
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    status: 'Open'
  },
  {
    id: 'inc-2',
    title: 'Medical Emergency near Block D',
    description: 'Spectator reported lightheadedness and chest discomfort in the upper East Stand.',
    category: 'Medical',
    severity: 'Orange',
    location: 'Block D (East Stand)',
    timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    status: 'Responding'
  },
  {
    id: 'inc-3',
    title: 'Shuttle Bus Delay',
    description: 'Traffic congestion on Express Route 2 causing shuttle departures to be delayed by 18 minutes.',
    category: 'Transport',
    severity: 'Yellow',
    location: 'Transit Hub Terminal A',
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    status: 'Open'
  },
  {
    id: 'inc-4',
    title: 'Slip and Fall near Food Court B',
    description: 'Liquid spill reported near Hot Dog stand in Concourse Level 2. Resolved.',
    category: 'Facility',
    severity: 'Green',
    location: 'Concourse Level 2',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    status: 'Resolved'
  }
];

const defaultTimeline: TimelineEvent[] = [
  {
    id: 't-1',
    timestamp: '4:05 PM',
    message: 'Gates open for ticket holders. Spectator entry begins.',
    category: 'System',
    severity: 'Green'
  },
  {
    id: 't-2',
    timestamp: '4:15 PM',
    message: 'Shuttle buses commence operations between external parking and stadium hub.',
    category: 'Transport',
    severity: 'Green'
  },
  {
    id: 't-3',
    timestamp: '4:30 PM',
    message: 'Gate C ticket scanner error reported. Hardware engineering dispatched.',
    category: 'Facility',
    severity: 'Yellow'
  },
  {
    id: 't-4',
    timestamp: '4:45 PM',
    message: 'Crowd build-up detected at Gate C. Organizers notified of queue delay > 30 minutes.',
    category: 'Crowd',
    severity: 'Red'
  },
  {
    id: 't-5',
    timestamp: '4:55 PM',
    message: 'Medical unit dispatched to Block D for spectator reporting chest discomfort.',
    category: 'Medical',
    severity: 'Orange'
  }
];

const defaultResources: ResourceAllocation[] = [
  { category: 'Volunteers', location: 'Gate C Entrance', allocated: 8, recommended: 20 },
  { category: 'Volunteers', location: 'Gate F Entrance', allocated: 15, recommended: 5 },
  { category: 'Security Staff', location: 'Gate C Entrance', allocated: 12, recommended: 22 },
  { category: 'Security Staff', location: 'Gate A Entrance', allocated: 15, recommended: 15 },
  { category: 'Medical Units', location: 'East Medical Station', allocated: 1, recommended: 3 },
  { category: 'Medical Units', location: 'West Medical Station', allocated: 2, recommended: 2 },
  { category: 'Shuttle Buses', location: 'Transit Hub Terminal A', allocated: 5, recommended: 8 },
  { category: 'Shuttle Buses', location: 'Transit Hub Terminal B', allocated: 6, recommended: 4 },
  { category: 'Cleaning Crews', location: 'Concourse Level 2', allocated: 2, recommended: 4 }
];

class MemoryDatabase {
  private metrics: StadiumMetrics = JSON.parse(JSON.stringify(defaultMetrics));
  private incidents: Incident[] = JSON.parse(JSON.stringify(defaultIncidents));
  private timeline: TimelineEvent[] = JSON.parse(JSON.stringify(defaultTimeline));
  private resources: ResourceAllocation[] = JSON.parse(JSON.stringify(defaultResources));
  private isMongoConnected = false;

  constructor() {
    const mongoUri = process.env.MONGODB_URI;
    if (mongoUri) {
      console.log('MongoDB URI provided. Attempting database connection...');
      mongoose.connect(mongoUri)
        .then(() => {
          this.isMongoConnected = true;
          console.log('MongoDB successfully connected.');
        })
        .catch(err => {
          console.error('Failed to connect to MongoDB, falling back to local memory database:', err.message);
        });
    } else {
      console.log('No MONGODB_URI provided. Running in zero-config In-Memory Mode.');
    }
  }

  public getMetrics(): StadiumMetrics {
    return this.metrics;
  }

  public updateMetrics(newMetrics: Partial<StadiumMetrics>): StadiumMetrics {
    this.metrics = { ...this.metrics, ...newMetrics };
    return this.metrics;
  }

  public getIncidents(): Incident[] {
    return this.incidents;
  }

  public addIncident(incident: Omit<Incident, 'id' | 'timestamp'>): Incident {
    const newInc: Incident = {
      ...incident,
      id: 'inc-' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    this.incidents.unshift(newInc);
    return newInc;
  }

  public updateIncident(id: string, updates: Partial<Incident>): Incident | null {
    const idx = this.incidents.findIndex(inc => inc.id === id);
    if (idx !== -1) {
      this.incidents[idx] = { ...this.incidents[idx], ...updates };
      return this.incidents[idx];
    }
    return null;
  }

  public getTimeline(): TimelineEvent[] {
    return this.timeline;
  }

  public addTimelineEvent(message: string, category = 'System', severity = 'Green'): TimelineEvent {
    const now = new Date();
    let timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newEvent: TimelineEvent = {
      id: 't-' + Math.random().toString(36).substr(2, 9),
      timestamp: timeStr,
      message,
      category,
      severity
    };
    this.timeline.push(newEvent);
    return newEvent;
  }

  public getResources(): ResourceAllocation[] {
    return this.resources;
  }

  public updateResources(newResources: ResourceAllocation[]): ResourceAllocation[] {
    this.resources = newResources;
    return this.resources;
  }
}

export const db = new MemoryDatabase();
