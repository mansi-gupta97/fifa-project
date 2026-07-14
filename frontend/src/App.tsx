import { useEffect, useState } from 'react';
import { socket } from './utils/socket';
import { MetricsGrid } from './components/Dashboard/MetricsGrid';
import { StadiumMap } from './components/Dashboard/StadiumMap';
import { AlertFeed, Incident } from './components/Dashboard/AlertFeed';
import { AICopilot } from './components/Sidebar/AICopilot';
import { ReportGenerator } from './components/Reports/ReportGenerator';
import { Bar } from 'react-chartjs-2';
import { Shield, AlertCircle, Award, Compass, Volume2 } from 'lucide-react';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartData,
  ChartOptions
} from 'chart.js';

// Register Chart.js plugins
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Define structures matching database
interface GateData {
  name: string;
  occupancy: number;
  queueLength: number;
  status: 'Normal' | 'Slow' | 'Congested' | 'Critical';
}

interface ParkingData {
  name: string;
  occupancy: number;
  status: string;
}

interface WeatherData {
  temp: number;
  condition: string;
  rainProbability: number;
}

interface MatchState {
  teams: string;
  score: string;
  minute: number;
  half: number;
}

interface StadiumMetrics {
  totalCapacity: number;
  currentOccupancy: number;
  occupancyPercentage: number;
  gates: GateData[];
  parking: ParkingData[];
  weather: WeatherData;
  matchState: MatchState;
}

interface TimelineEvent {
  id: string;
  timestamp: string;
  message: string;
  category: string;
  severity: string;
}

interface ResourceAllocation {
  category: string;
  location: string;
  allocated: number;
  recommended: number;
}

interface PredictiveRisk {
  category: string;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
}

function App() {
  const [metrics, setMetrics] = useState<StadiumMetrics | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [resources, setResources] = useState<ResourceAllocation[]>([]);
  const [risks, setRisks] = useState<PredictiveRisk[]>([]);
  const [connected, setConnected] = useState(false);

  // Trigger audio announcement or notifications during emergencies
  const [audioNotification, setAudioNotification] = useState<string | null>(null);

  const fetchState = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/state');
      const data = await res.json();
      setMetrics(data.metrics);
      setIncidents(data.incidents);
      setTimeline(data.timeline);
      setResources(data.resources);
    } catch (err) {
      console.error('Failed to fetch initial telemetry state:', err);
    }
  };

  const fetchRisks = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/risks');
      const data = await res.json();
      setRisks(data);
    } catch (err) {
      console.error('Failed to fetch predictive risk models:', err);
    }
  };

  useEffect(() => {
    fetchState();
    fetchRisks();

    // Configure Socket listeners
    socket.on('connect', () => {
      setConnected(true);
      console.log('Socket.io connected to operations center backend.');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('stadium_update', (data: {
      metrics: StadiumMetrics;
      incidents: Incident[];
      timeline: TimelineEvent[];
      resources: ResourceAllocation[];
    }) => {
      setMetrics(data.metrics);
      setIncidents(data.incidents);
      setTimeline(data.timeline);
      setResources(data.resources);
      
      // Update risk models
      fetchRisks();

      // Check if new red alert or evacuation recommendation is present
      const unresolvedRed = data.incidents.find(i => i.severity === 'Red' && i.status === 'Open');
      if (unresolvedRed) {
        setAudioNotification(`CRITICAL SAFETY ALERT: ${unresolvedRed.title}. Action required at ${unresolvedRed.location}.`);
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('stadium_update');
    };
  }, []);

  const handleResolveIncident = async (id: string) => {
    try {
      await fetch('http://localhost:5000/api/incidents/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch (err) {
      console.error('Failed to resolve incident:', err);
    }
  };

  const handleCreateIncident = async (newInc: Omit<Incident, 'id' | 'timestamp' | 'status'>) => {
    try {
      await fetch('http://localhost:5000/api/incidents/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newInc)
      });
    } catch (err) {
      console.error('Failed to create manual incident:', err);
    }
  };

  if (!metrics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-fifa-dark text-white">
        <div className="w-12 h-12 border-4 border-fifa-emerald border-t-transparent rounded-full animate-spin mb-4"></div>
        <h1 className="text-xl font-bold tracking-tight">FIFA Operations Co-Pilot Loading...</h1>
        <p className="text-sm text-gray-400 mt-1">Establishing secure connection to stadium server</p>
      </div>
    );
  }

  // Compile Chart data for Gate Queues
  const gateChartData: ChartData<'bar'> = {
    labels: metrics.gates.map(g => g.name),
    datasets: [
      {
        label: 'Queue Time (mins)',
        data: metrics.gates.map(g => g.queueLength),
        backgroundColor: metrics.gates.map(g => {
          if (g.status === 'Critical') return '#FF3B30';
          if (g.status === 'Congested') return '#FF8800';
          if (g.status === 'Slow') return '#D4AF37';
          return '#00CF80';
        }),
        borderRadius: 6
      }
    ]
  };

  const gateChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0E131F',
        titleFont: { size: 12, weight: 'bold' },
        bodyFont: { size: 11 },
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)'
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94A3B8', font: { size: 10 } }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { color: '#94A3B8', font: { size: 10 } }
      }
    }
  };

  const getRiskColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'critical': return 'text-fifa-red bg-fifa-red bg-opacity-10 border-fifa-red border-opacity-20';
      case 'high': return 'text-fifa-orange bg-fifa-orange bg-opacity-10 border-fifa-orange border-opacity-20';
      case 'medium': return 'text-fifa-gold bg-fifa-gold bg-opacity-10 border-fifa-gold border-opacity-20';
      default: return 'text-fifa-emerald bg-fifa-emerald bg-opacity-10 border-fifa-emerald border-opacity-20';
    }
  };

  const activeIncidents = incidents.filter(i => i.status !== 'Resolved');

  return (
    <div className="min-h-screen flex flex-col bg-fifa-dark text-white selection:bg-fifa-emerald selection:text-fifa-dark pb-6">
      
      {/* HEADER SECTION */}
      <header className="glass-card sticky top-0 z-40 px-6 py-4 flex items-center justify-between border-b border-white border-opacity-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-fifa-emeraldDark to-fifa-emerald text-white rounded-xl shadow-lg shadow-fifa-emerald/10">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              FIFA AI Operations Co-Pilot
              <span className="px-2 py-0.5 rounded-full text-[9px] bg-fifa-gold bg-opacity-15 text-fifa-gold border border-fifa-gold border-opacity-20 font-bold uppercase tracking-wider">
                WC 2026 Venue
              </span>
            </h1>
            <p className="text-xs text-gray-400">FIFA World Cup 2026 Tournament Command Center</p>
          </div>
        </div>

        {/* Live Match / Server Status Ticker */}
        <div className="flex items-center gap-5">
          <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-xl text-xs">
            <span className="text-gray-400">Venue Server:</span>
            <span className="font-semibold text-white">MetLife Stadium, East Rutherford</span>
          </div>

          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-fifa-emerald animate-pulse-slow' : 'bg-fifa-red'}`}></span>
            <span className="text-xs text-gray-300 font-semibold uppercase tracking-wider">
              {connected ? 'Live Feed Connected' : 'Feed Offline'}
            </span>
          </div>
        </div>
      </header>

      {/* AUDIO ANNOUNCEMENT DRAWER */}
      {audioNotification && (
        <div className="bg-fifa-red bg-opacity-90 backdrop-blur-md px-6 py-3 flex items-center justify-between animate-fade-in border-b border-fifa-red border-opacity-25 z-30">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-white animate-bounce" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Audio Broadcast Support:</span>
            <span className="text-xs text-white font-medium">{audioNotification}</span>
          </div>
          <button 
            id="btn-clear-announcement"
            onClick={() => setAudioNotification(null)}
            className="text-xs text-white underline font-bold"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* MAIN LAYOUT CONTAINER */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-6 py-6 flex flex-col lg:flex-row gap-6">
        
        {/* LEFT & CENTER DASHBOARD REGION */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* Dashboard Metrics Grid */}
          <MetricsGrid metrics={metrics} activeIncidentCount={activeIncidents.length} />

          {/* Core Telemetry and Maps */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* Map Column */}
            <div className="xl:col-span-2 min-h-[400px] flex flex-col">
              <StadiumMap gates={metrics.gates} parking={metrics.parking} />
            </div>

            {/* Predictive Risk Engine Panel */}
            <div className="glass-card p-5 rounded-2xl flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2 mb-1">
                  <AlertCircle className="w-5 h-5 text-fifa-orange" />
                  Predictive Risk Engine
                </h2>
                <p className="text-[10px] text-gray-400 mb-4">AI threat assessments (30m projection)</p>
                
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {risks.map((risk, idx) => (
                    <div key={idx} className={`p-2.5 rounded-xl border flex justify-between items-start ${getRiskColor(risk.riskLevel)}`}>
                      <div>
                        <h4 className="text-xs font-bold text-white">{risk.category}</h4>
                        <p className="text-[9px] text-gray-300 mt-0.5 leading-relaxed">{risk.description}</p>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border border-white border-opacity-10 bg-black bg-opacity-20">
                        {risk.riskLevel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security Status rating */}
              <div className="mt-4 pt-3 border-t border-white border-opacity-5 flex justify-between items-center text-xs">
                <span className="text-gray-400">System Threat Level:</span>
                <span className="font-bold text-fifa-orange uppercase tracking-wider bg-fifa-orange bg-opacity-10 border border-fifa-orange border-opacity-20 px-2 py-0.5 rounded text-[10px]">
                  Medium Vigilance
                </span>
              </div>
            </div>

          </div>

          {/* LOWER DASHBOARD BLOCKS */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* Alert Feed Column */}
            <div className="xl:col-span-2">
              <AlertFeed 
                incidents={incidents} 
                onResolve={handleResolveIncident}
                onCreateIncident={handleCreateIncident}
              />
            </div>

            {/* Animated Charts: Gate Queues */}
            <div className="glass-card p-5 rounded-2xl flex flex-col justify-between min-h-[300px]">
              <div>
                <h2 className="text-base font-bold text-white">Gate Delay Telemetry</h2>
                <p className="text-[10px] text-gray-400 mb-4">Real-time gate-wise wait lines</p>
                <div className="h-44 relative">
                  <Bar data={gateChartData} options={gateChartOptions} />
                </div>
              </div>
              <div className="text-[10px] text-gray-400 mt-2 text-center italic">
                Wait times auto-fluctuated by live gate sensors.
              </div>
            </div>

          </div>

          {/* RESOURCE ALLOCATION & REPORT GENERATOR ROW */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            
            {/* AI Resource Allocation Panel */}
            <div className="glass-card p-5 rounded-2xl flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-fifa-emerald bg-opacity-10 text-fifa-emerald rounded-lg">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">AI Resource Optimizer</h2>
                  <p className="text-[10px] text-gray-400">Automated deployment recommendations</p>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[220px] pr-1">
                {resources.map((res, i) => {
                  const variance = res.allocated - res.recommended;
                  const isUnder = variance < 0;
                  return (
                    <div key={i} className="p-3 bg-gray-900/60 border border-white border-opacity-5 rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-white">{res.category}</span>
                        <span className="text-[10px] text-gray-400 block mt-0.5">Location: {res.location}</span>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-3">
                          <span className="text-gray-400">Allocated: <strong className="text-white">{res.allocated}</strong></span>
                          <span className="text-gray-400">Rec: <strong className="text-fifa-gold">{res.recommended}</strong></span>
                        </div>
                        {variance !== 0 && (
                          <span className={`text-[9px] font-bold ${isUnder ? 'text-fifa-orange' : 'text-fifa-emerald'}`}>
                            {isUnder ? `Shortage: Move ${Math.abs(variance)} here` : `Surplus: ${variance} deployable`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PDF Report Generator */}
            <ReportGenerator />

          </div>

          {/* AI TIMELINE NARRATIVE */}
          <div className="glass-card p-5 rounded-2xl flex flex-col">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-fifa-gold bg-opacity-10 text-fifa-gold rounded-lg">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Simulated Event Match Timeline</h2>
                <p className="text-[10px] text-gray-400">Chronological narrative of operations logs</p>
              </div>
            </div>
            <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
              {timeline.map((event) => (
                <div key={event.id} className="flex gap-4 text-xs border-b border-white border-opacity-5 pb-2 last:border-0 last:pb-0">
                  <span className="text-fifa-gold font-bold whitespace-nowrap">{event.timestamp}</span>
                  <p className="text-gray-300 leading-relaxed">{event.message}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT SIDE PANEL: AI COPILOT ASSISTANT */}
        <div className="w-full lg:w-[380px] shrink-0 flex flex-col h-[650px] lg:h-auto lg:sticky lg:top-24">
          <AICopilot onRefreshTelemetry={fetchState} />
        </div>

      </main>

      {/* FOOTER */}
      <footer className="max-w-[1600px] w-full mx-auto px-6 mt-6 pt-4 border-t border-white border-opacity-5 flex justify-between items-center text-[10px] text-gray-500">
        <span>&copy; FIFA World Cup 2026 Operations Command Center. All Rights Reserved.</span>
        <span>Secure Session ID: {Math.random().toString(36).substring(2, 10).toUpperCase()}</span>
      </footer>

    </div>
  );
}

export default App;
