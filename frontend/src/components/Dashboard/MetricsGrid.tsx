import React from 'react';
import { Users, AlertTriangle, Thermometer, Compass } from 'lucide-react';

interface MetricsGridProps {
  metrics: {
    totalCapacity: number;
    currentOccupancy: number;
    occupancyPercentage: number;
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
  };
  activeIncidentCount: number;
}

export const MetricsGrid: React.FC<MetricsGridProps> = ({ metrics, activeIncidentCount }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
      
      {/* Stadium Occupancy Card */}
      <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm font-medium">Stadium Occupancy</span>
          <div className="p-2 bg-fifa-emerald bg-opacity-10 text-fifa-emerald rounded-lg">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-2">
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-bold tracking-tight text-white">{metrics.currentOccupancy.toLocaleString()}</span>
            <span className="text-sm text-gray-400">/ {metrics.totalCapacity.toLocaleString()}</span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-gray-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-fifa-emerald h-1.5 rounded-full transition-all duration-1000"
              style={{ width: `${metrics.occupancyPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Live Flow</span>
            <span className="font-semibold text-fifa-emerald">{metrics.occupancyPercentage}% capacity</span>
          </div>
        </div>
      </div>

      {/* Match Timeline/Clock Card */}
      <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm font-medium">Match Operations Clock</span>
          <div className="p-2 bg-fifa-gold bg-opacity-10 text-fifa-gold rounded-lg animate-pulse-slow">
            <Compass className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-2">
          <div className="flex justify-between items-baseline">
            <span className="text-2xl font-bold text-white tracking-tight">{metrics.matchState.teams}</span>
            <span className="text-lg font-bold text-fifa-gold tracking-tight">{metrics.matchState.score}</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm font-medium text-gray-300">
              Half {metrics.matchState.half} &bull; Min {metrics.matchState.minute}'
            </span>
            <span className="px-2 py-0.5 rounded text-xs bg-fifa-gold bg-opacity-15 text-fifa-gold font-bold">
              LIVE STATE
            </span>
          </div>
        </div>
      </div>

      {/* Critical Incidents Card */}
      <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm font-medium">Active Incidents</span>
          <div className={`p-2 rounded-lg ${activeIncidentCount > 0 ? 'bg-fifa-red bg-opacity-10 text-fifa-red animate-pulse' : 'bg-fifa-emerald bg-opacity-10 text-fifa-emerald'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-2">
          <div className="flex items-baseline space-x-2">
            <span className={`text-4xl font-black ${activeIncidentCount > 0 ? 'text-fifa-red' : 'text-fifa-emerald'}`}>
              {activeIncidentCount}
            </span>
            <span className="text-sm text-gray-400">alerts active</span>
          </div>
          <div className="text-xs text-gray-400 mt-2">
            {activeIncidentCount > 0 
              ? 'Security/Medical units responding' 
              : 'All sectors report clear flow'}
          </div>
        </div>
      </div>

      {/* Weather & Climate Plaza Card */}
      <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm font-medium">Weather Status</span>
          <div className="p-2 bg-blue-500 bg-opacity-10 text-blue-400 rounded-lg">
            <Thermometer className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-2">
          <div className="flex justify-between items-baseline">
            <span className="text-3xl font-bold text-white tracking-tight">{metrics.weather.temp}°C</span>
            <span className="text-sm font-medium text-blue-300">{metrics.weather.condition}</span>
          </div>
          <div className="flex justify-between items-center text-xs text-gray-400 mt-2">
            <span>Rain Probability</span>
            <span className={`font-semibold ${metrics.weather.rainProbability > 50 ? 'text-fifa-orange' : 'text-blue-300'}`}>
              {metrics.weather.rainProbability}%
            </span>
          </div>
        </div>
      </div>

    </div>
  );
};
