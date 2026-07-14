import React, { useState } from 'react';
import { FileText, Download, Cpu } from 'lucide-react';
import jsPDF from 'jspdf';

interface ReportDetails {
  title: string;
  content: string;
  timestamp: string;
}

export const ReportGenerator: React.FC = () => {
  const [selectedType, setSelectedType] = useState('matchsummary');
  const [report, setReport] = useState<ReportDetails | null>(null);
  const [loading, setLoading] = useState(false);

  const reportTypes = [
    { id: 'matchsummary', name: 'Match Summary' },
    { id: 'incidentreport', name: 'Incident Report' },
    { id: 'volunteerperformance', name: 'Volunteer Performance' },
    { id: 'crowdanalysis', name: 'Crowd Analysis' },
    { id: 'transportreport', name: 'Transport Report' },
    { id: 'sustainabilityreport', name: 'Sustainability Report' }
  ];

  const fetchReport = async (typeId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/report?type=${typeId}`);
      const data = await res.json();
      setReport(data);
    } catch (err) {
      console.error('Failed to fetch report:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    if (!report) return;

    // Build the PDF using jsPDF
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Dark-green header bar
    doc.setFillColor(7, 10, 15); // `#070A0F`
    doc.rect(0, 0, 210, 30, 'F');

    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('FIFA WORLD CUP 2026', 15, 12);
    
    doc.setFontSize(11);
    doc.setTextColor(0, 207, 128); // FIFA Emerald
    doc.text('AI OPERATIONS COMMAND CENTER REPORT', 15, 18);

    // Metadata
    doc.setTextColor(150, 150, 150);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Generated: ${report.timestamp}`, 145, 18);

    // Section header
    doc.setTextColor(14, 19, 31);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(report.title.toUpperCase(), 15, 45);

    // Divider Line
    doc.setDrawColor(0, 207, 128);
    doc.setLineWidth(0.5);
    doc.line(15, 48, 195, 48);

    // Body text formatting
    doc.setTextColor(40, 40, 40);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10.5);
    
    // Split text to fit page width
    const lines = doc.splitTextToSize(report.content, 180);
    doc.text(lines, 15, 58);

    // Footer
    doc.setFillColor(245, 245, 245);
    doc.rect(0, 282, 210, 15, 'F');
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text('CONFIDENTIAL - FIFA STADIUM COMPLIANCE & SECURITY OFFICERS ONLY', 15, 290);
    doc.text('Page 1 of 1', 180, 290);

    // Save
    doc.save(`FIFA_Operations_${report.title.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="glass-card p-5 rounded-2xl h-full flex flex-col justify-between">
      
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-fifa-gold bg-opacity-10 text-fifa-gold rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight text-white">Operations Report Generator</h2>
            <p className="text-[10px] text-gray-400">Generate and download official PDF briefs</p>
          </div>
        </div>

        {/* Report selection buttons */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {reportTypes.map((type) => (
            <button
              key={type.id}
              id={`btn-report-${type.id}`}
              onClick={() => { setSelectedType(type.id); fetchReport(type.id); }}
              className={`px-3 py-2 text-left rounded-xl text-xs font-semibold border transition duration-200 ${
                selectedType === type.id
                  ? 'bg-fifa-gold/10 border-fifa-gold text-fifa-gold'
                  : 'bg-gray-900/60 border-white border-opacity-5 text-gray-300 hover:border-gray-700'
              }`}
            >
              {type.name}
            </button>
          ))}
        </div>
      </div>

      {/* Render selected report content */}
      <div className="flex-1 bg-gray-950/80 border border-white border-opacity-5 rounded-xl p-3.5 mb-4 max-h-[160px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full text-xs text-gray-400 gap-2">
            <div className="w-4 h-4 border-2 border-fifa-gold border-t-transparent rounded-full animate-spin"></div>
            <span>Compiling telemetry logs...</span>
          </div>
        ) : report ? (
          <div className="space-y-2 animate-fade-in">
            <div className="flex justify-between items-center pb-1.5 border-b border-white border-opacity-5">
              <h3 className="text-xs font-bold text-fifa-gold">{report.title}</h3>
              <span className="text-[9px] text-gray-500">{report.timestamp}</span>
            </div>
            <pre className="text-[10px] leading-relaxed text-gray-300 font-sans whitespace-pre-wrap">
              {report.content}
            </pre>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center py-6 text-gray-500">
            <Cpu className="w-8 h-8 text-gray-700 mb-1" />
            <p className="text-[10px]">Select a report category above to assemble the live data digest.</p>
          </div>
        )}
      </div>

      <div>
        <button
          id="btn-export-pdf"
          disabled={!report || loading}
          onClick={handleExportPDF}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-fifa-gold text-fifa-dark hover:bg-opacity-80 disabled:opacity-35 disabled:hover:bg-opacity-100 rounded-xl text-xs font-bold transition shadow-md shadow-fifa-gold/10"
        >
          <Download className="w-4 h-4" />
          Export Report to PDF
        </button>
      </div>

    </div>
  );
};
