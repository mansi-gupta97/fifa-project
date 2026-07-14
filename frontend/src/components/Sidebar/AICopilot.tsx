import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AICopilotProps {
  onRefreshTelemetry: () => void;
}

export const AICopilot: React.FC<AICopilotProps> = ({ onRefreshTelemetry }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I am your **FIFA World Cup Operations AI Co-Pilot**. I am monitoring the stadium live feed.\n\nAsk me about queue status, incident responses, volunteer relocations, or emergency plans."
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Alert summarizer states
  const [incidentSummary, setIncidentSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const presets = [
    "Why is Gate C overcrowded?",
    "What incidents need immediate attention?",
    "Where should I reassign volunteers?",
    "Predict congestion in next 30m.",
    "Summarize stadium operations.",
    "Generate emergency response plan."
  ];

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load initial incident summary on mount
  useEffect(() => {
    handleSummarizeAlerts();
  }, []);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg = textToSend.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMsg })
      });
      const data = await res.json();
      
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Error: Could not establish communication with backend co-pilot server. Make sure the server is running." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSummarizeAlerts = async () => {
    setSummarizing(true);
    try {
      const res = await fetch('http://localhost:5000/api/summarize-alerts', { method: 'POST' });
      const data = await res.json();
      setIncidentSummary(data.summary);
    } catch (err) {
      setIncidentSummary("Could not connect to incident summarizer.");
    } finally {
      setSummarizing(false);
    }
  };

  // Convert markdown bold/lists to clean formatted strings for display
  const renderMessageContent = (content: string) => {
    return content.split('\n').map((line, idx) => {
      // Bold text parse
      const boldRegex = /\*\*(.*?)\*\*/g;
      
      // Let's replace **text** with bold tags
      const parts = [];
      let lastIndex = 0;
      let match;
      while ((match = boldRegex.exec(line)) !== null) {
        parts.push(line.substring(lastIndex, match.index));
        parts.push(<strong key={match.index} className="text-white font-bold">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      parts.push(line.substring(lastIndex));

      // Bullet check
      const isBullet = line.trim().startsWith('-') || line.trim().startsWith('*');
      
      return (
        <p key={idx} className={`text-xs text-gray-300 leading-relaxed mb-1.5 ${isBullet ? 'pl-3 relative' : ''}`}>
          {isBullet && <span className="absolute left-0 text-fifa-emerald">&bull;</span>}
          {parts.length > 1 ? parts : line}
        </p>
      );
    });
  };

  return (
    <div className="glass-card rounded-2xl flex flex-col h-full border border-white border-opacity-10 overflow-hidden">
      
      {/* Copilot Header */}
      <div className="p-4 bg-gray-900/60 border-b border-white border-opacity-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-fifa-emerald bg-opacity-10 text-fifa-emerald rounded-lg">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
              AI Operations Co-Pilot
              <Sparkles className="w-3.5 h-3.5 text-fifa-gold animate-pulse" />
            </h2>
            <p className="text-[10px] text-gray-400">Gemini-assisted venue director</p>
          </div>
        </div>
        <button 
          id="btn-refresh-telemetry"
          onClick={() => { onRefreshTelemetry(); handleSummarizeAlerts(); }}
          title="Refresh Stadium Feed"
          className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Incident Summarizer Hub */}
      <div className="p-3 bg-fifa-red bg-opacity-[0.03] border-b border-white border-opacity-5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold tracking-wider text-fifa-orange uppercase flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-fifa-orange" />
            AI Incident Summarizer
          </span>
          <button 
            id="btn-trigger-summary"
            onClick={handleSummarizeAlerts}
            disabled={summarizing}
            className="text-[9px] text-fifa-emerald hover:underline font-semibold flex items-center gap-1"
          >
            {summarizing ? 'Summarizing...' : 'Re-Analyze'}
          </button>
        </div>
        <div className="p-2 bg-gray-950/70 border border-fifa-orange/20 rounded-lg text-[10px] text-gray-300 leading-relaxed italic">
          {incidentSummary || 'Analyzing current active alerts...'}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[380px]">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-xl p-3 text-xs ${
              msg.role === 'user' 
                ? 'bg-fifa-emerald text-fifa-dark font-medium rounded-tr-none' 
                : 'bg-gray-900 border border-white border-opacity-5 rounded-tl-none'
            }`}>
              {msg.role === 'user' ? (
                <p className="leading-relaxed">{msg.content}</p>
              ) : (
                renderMessageContent(msg.content)
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-900 border border-white border-opacity-5 rounded-xl rounded-tl-none p-3 flex items-center gap-2 text-[10px] text-gray-400">
              <span className="w-1.5 h-1.5 rounded-full bg-fifa-emerald animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-fifa-emerald animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-fifa-emerald animate-bounce [animation-delay:0.4s]"></span>
              <span>Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Preset Chips */}
      <div className="px-4 py-2 border-t border-white border-opacity-5 bg-gray-950/20">
        <span className="text-[9px] text-gray-500 font-bold block mb-1.5 uppercase">Quick Queries</span>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset, i) => (
            <button 
              key={i}
              id={`preset-chip-${i}`}
              onClick={() => handleSendMessage(preset)}
              className="px-2 py-1 bg-gray-900 border border-gray-800 hover:border-fifa-emerald text-[10px] text-gray-300 hover:text-white rounded-lg transition"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Message Input bar */}
      <div className="p-3 border-t border-white border-opacity-5 bg-gray-900/40">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSendMessage(input); }}
          className="flex items-center gap-2"
        >
          <input 
            id="chat-input-box"
            type="text" 
            placeholder="Type operations query..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-3 py-2 bg-gray-950 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-fifa-emerald"
          />
          <button 
            id="chat-send-button"
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2 bg-fifa-emerald text-fifa-dark hover:bg-opacity-80 disabled:opacity-50 disabled:hover:bg-opacity-100 rounded-lg transition"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

    </div>
  );
};
