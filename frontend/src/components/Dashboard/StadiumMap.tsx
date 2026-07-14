import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface Gate {
  name: string;
  occupancy: number;
  queueLength: number;
  status: string;
}

interface Parking {
  name: string;
  occupancy: number;
  status: string;
}

interface StadiumMapProps {
  gates: Gate[];
  parking: Parking[];
}

export const StadiumMap: React.FC<StadiumMapProps> = ({ gates, parking }) => {
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // MetLife Stadium Coordinates
  const centerLat = 40.8136;
  const centerLng = -74.0744;

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'critical':
      case 'full':
        return '#FF3B30'; // Red
      case 'congested':
      case 'near capacity':
        return '#FF8800'; // Orange
      case 'slow':
        return '#D4AF37'; // Gold
      default:
        return '#00CF80'; // Emerald
    }
  };

  useEffect(() => {
    // Initialize Map once
    if (!mapRef.current) {
      const map = L.map('stadium-leaflet-map', {
        zoomControl: false,
        attributionControl: false
      }).setView([centerLat, centerLng], 16);

      // CartoDB Dark Matter Tiles - matches dark theme perfectly
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 20
      }).addTo(map);

      // Add Zoom control at bottom right
      L.control.zoom({
        position: 'bottomright'
      }).addTo(map);

      mapRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update markers when metrics change
  useEffect(() => {
    if (!layerGroupRef.current || !mapRef.current) return;

    // Clear previous markers
    layerGroupRef.current.clearLayers();

    // 1. Plot Gate Coordinates (relative to center)
    const gateOffsets: { [key: string]: [number, number] } = {
      'Gate A': [0.0009, -0.0014],
      'Gate B': [0.0012, 0.0009],
      'Gate C': [0.0002, 0.0022],
      'Gate D': [-0.0013, 0.0014],
      'Gate E': [-0.0016, -0.0001],
      'Gate F': [-0.0008, -0.0016]
    };

    gates.forEach(gate => {
      const offset = gateOffsets[gate.name] || [0, 0];
      const lat = centerLat + offset[0];
      const lng = centerLng + offset[1];
      const color = getStatusColor(gate.status);

      // Add Circle representing density
      const circle = L.circle([lat, lng], {
        color: color,
        fillColor: color,
        fillOpacity: 0.25,
        radius: 40 + (gate.occupancy / 5) // size reflects occupancy
      });

      // Bind dynamic tooltip
      const tooltipContent = `
        <div class="p-1 font-sans text-xs">
          <strong class="text-white text-sm">${gate.name}</strong><br/>
          <div class="mt-1 flex items-center justify-between gap-4">
            <span class="text-gray-400">Queue Time:</span> 
            <span class="font-bold" style="color: ${color}">${gate.queueLength} mins</span>
          </div>
          <div class="flex items-center justify-between gap-4">
            <span class="text-gray-400">Density:</span> 
            <span class="font-semibold" style="color: ${color}">${gate.occupancy}%</span>
          </div>
        </div>
      `;
      circle.bindTooltip(tooltipContent, { permanent: false, direction: 'top' });
      circle.addTo(layerGroupRef.current!);
    });

    // 2. Plot Parking Lots Coordinates
    const parkingOffsets: { [key: string]: [number, number] } = {
      'Lot A (North)': [0.0034, -0.0036],
      'Lot B (East)': [0.0024, 0.0044],
      'Lot C (West)': [-0.0036, 0.0024],
      'Lot D (South)': [-0.0046, -0.0046]
    };

    parking.forEach(lot => {
      const offset = parkingOffsets[lot.name] || [0, 0];
      const lat = centerLat + offset[0];
      const lng = centerLng + offset[1];
      const color = getStatusColor(lot.status);

      // Create a marker for parking Lot
      const marker = L.circleMarker([lat, lng], {
        radius: 12,
        color: '#D4AF37', // Golden border
        fillColor: color,
        fillOpacity: 0.8,
        weight: 2
      });

      const tooltipContent = `
        <div class="p-1 font-sans text-xs">
          <strong class="text-white text-sm">${lot.name}</strong><br/>
          <div class="mt-1 flex items-center justify-between gap-4">
            <span class="text-gray-400">Occupancy:</span> 
            <span class="font-bold text-white">${lot.occupancy}%</span>
          </div>
          <div class="flex items-center justify-between gap-4">
            <span class="text-gray-400">Status:</span> 
            <span class="font-semibold" style="color: ${color}">${lot.status}</span>
          </div>
        </div>
      `;
      marker.bindTooltip(tooltipContent, { permanent: false, direction: 'top' });
      marker.addTo(layerGroupRef.current!);
    });

    // 3. Draw a circle representing the main stadium center dome
    L.circle([centerLat, centerLng], {
      color: '#00CF80',
      fillColor: '#0E131F',
      fillOpacity: 0.1,
      weight: 1,
      radius: 110
    }).addTo(layerGroupRef.current!);

  }, [gates, parking]);

  return (
    <div className="glass-card rounded-2xl p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-white">Interactive Stadium Command Map</h2>
          <p className="text-[10px] text-gray-400">MetLife Stadium live telemetry overlays</p>
        </div>
        <div className="flex gap-3 text-[10px] font-medium text-gray-400">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-fifa-emerald"></span>
            <span>Normal</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-fifa-gold"></span>
            <span>Slow</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-fifa-orange"></span>
            <span>Congested</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-fifa-red"></span>
            <span>Critical</span>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative flex-1 rounded-xl overflow-hidden min-h-[300px]">
        <div id="stadium-leaflet-map" className="absolute inset-0 z-10 w-full h-full"></div>
      </div>
    </div>
  );
};
