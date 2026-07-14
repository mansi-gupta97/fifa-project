import React, { useState } from 'react';
import { AlertCircle, Clock, CheckCircle2, ShieldAlert, Heart, Truck, HelpCircle, Plus } from 'lucide-react';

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

interface AlertFeedProps {
  incidents: Incident[];
  onResolve: (id: string) => void;
  onCreateIncident: (incident: Omit<Incident, 'id' | 'timestamp' | 'status'>) => void;
}

export const AlertFeed: React.FC<AlertFeedProps> = ({ incidents, onResolve, onCreateIncident }) => {
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'Security' | 'Medical' | 'Transport' | 'Crowd' | 'Facility'>('Security');
  const [severity, setSeverity] = useState<'Green' | 'Yellow' | 'Orange' | 'Red'>('Yellow');
  const [location, setLocation] = useState('');

  const getSeverityStyles = (sev: string) => {
    switch (sev) {
      case 'Red':
        return 'border-fifa-red text-fifa-red bg-fifa-red bg-opacity-5 animate-pulse';
      case 'Orange':
        return 'border-fifa-orange text-fifa-orange bg-fifa-orange bg-opacity-5';
      case 'Yellow':
        return 'border-fifa-gold text-fifa-gold bg-fifa-gold bg-opacity-5';
      default:
        return 'border-fifa-emerald text-fifa-emerald bg-fifa-emerald bg-opacity-5';
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Security':
        return <ShieldAlert className="w-5 h-5" />;
      case 'Medical':
        return <Heart className="w-5 h-5" />;
      case 'Transport':
        return <Truck className="w-5 h-5" />;
      default:
        return <HelpCircle className="w-5 h-5" />;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !location) return;
    
    onCreateIncident({
      title,
      description,
      category,
      severity,
      location
    });

    // Reset Form
    setTitle('');
    setDescription('');
    setCategory('Security');
    setSeverity('Yellow');
    setLocation('');
    setShowModal(false);
  };

  return (
    <div className="glass-card p-5 rounded-2xl flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-fifa-red" />
            Live Operations Alerts
          </h2>
          <p className="text-xs text-gray-400">Live operational command feed</p>
        </div>
        <button 
          id="btn-report-incident"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-fifa-emerald text-fifa-dark hover:bg-opacity-80 transition duration-200 rounded-lg text-xs font-bold shadow-md shadow-fifa-emerald/20"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Incident
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-3 max-h-[360px]">
        {incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-500">
            <CheckCircle2 className="w-8 h-8 text-fifa-emerald mb-2" />
            <p className="text-sm">All gates and concourses secure.</p>
          </div>
        ) : (
          incidents.map((inc) => (
            <div 
              key={inc.id}
              className={`border-l-4 rounded-r-xl p-3.5 transition-all duration-300 ${getSeverityStyles(inc.severity)} glass-card`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 p-1.5 rounded-lg bg-gray-900/60">
                    {getCategoryIcon(inc.category)}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">{inc.title}</h3>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">{inc.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(inc.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span>&bull;</span>
                      <span>Loc: <span className="text-white">{inc.location}</span></span>
                    </div>
                  </div>
                </div>
                
                {inc.status !== 'Resolved' ? (
                  <button 
                    id={`btn-resolve-${inc.id}`}
                    onClick={() => onResolve(inc.id)}
                    className="px-2.5 py-1 text-[10px] bg-fifa-emerald bg-opacity-20 hover:bg-opacity-100 text-fifa-emerald hover:text-fifa-dark rounded border border-fifa-emerald border-opacity-30 transition font-bold"
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] text-fifa-emerald font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolved
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Manual Incident Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white border-opacity-15 animate-fade-in">
            <h3 className="text-lg font-bold text-white mb-4">Log New Stadium Incident</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Incident Title *</label>
                <input 
                  id="inp-incident-title"
                  type="text" 
                  required
                  placeholder="e.g. Crowd bottle-neck at Gate A" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-fifa-emerald"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Location / Zone *</label>
                <input 
                  id="inp-incident-loc"
                  type="text" 
                  required
                  placeholder="e.g. Gate A Entrance Plaza" 
                  value={location} 
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-fifa-emerald"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Category</label>
                  <select 
                    id="sel-incident-cat"
                    value={category} 
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-fifa-emerald"
                  >
                    <option value="Security">Security</option>
                    <option value="Medical">Medical</option>
                    <option value="Transport">Transport</option>
                    <option value="Crowd">Crowd Flow</option>
                    <option value="Facility">Facility/Utilities</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Severity Level</label>
                  <select 
                    id="sel-incident-sev"
                    value={severity} 
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-fifa-emerald"
                  >
                    <option value="Green">Green (Low)</option>
                    <option value="Yellow">Yellow (Medium)</option>
                    <option value="Orange">Orange (High)</option>
                    <option value="Red">Red (Critical)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Description / Notes</label>
                <textarea 
                  id="inp-incident-desc"
                  rows={3} 
                  placeholder="Provide supporting logs or dispatcher notes..." 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-fifa-emerald"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  id="btn-incident-cancel"
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button 
                  id="btn-incident-submit"
                  type="submit" 
                  className="px-4 py-2 bg-fifa-emerald text-fifa-dark hover:bg-opacity-80 rounded-lg text-xs font-bold transition shadow-md shadow-fifa-emerald/20"
                >
                  Submit Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
