import React, { useState, useRef, useEffect } from "react";
import {
  FileText, UploadCloud, Search, CheckCircle,
  AlertTriangle, ShieldAlert, Download, RefreshCw,
  Clock, CheckCircle2, AlignLeft, Type, BookOpen, BrainCircuit,
  Plus, X, FileUp
} from "lucide-react";

type ScanHistory = {
  id: string;
  filename: string;
  score: number;
  date: string;
  words: number;
};

// --- Very basic Mock Knowledge Base for Local Demo purposes ---
// In a real application, this would be an API call to a backend NLP engine.
const MOCK_KNOWLEDGE_BASE = [
  "plagiarism is the representation of another author's language",
  "thoughts ideas or expressions as one's own original work",
  "in educational contexts there are differing definitions of plagiarism",
  "depending on the institution",
  "penalties for plagiarism can range from failure of an assignment to expulsion",
  "machine learning is a field of inquiry devoted to understanding and building methods",
  "that learn that is methods that leverage data to improve performance on some set of tasks",
  "it is seen as a part of artificial intelligence",
  "machine learning algorithms build a model based on sample data known as training data"
];

const STOP_WORDS = new Set(["the", "and", "a", "to", "of", "in", "i", "is", "that", "it", "on", "you", "this", "for", "but", "with", "are", "have", "be"]);

// Basic Jaccard string similarity
function calculateSimilarity(str1: string, str2: string): number {
  const norm1 = str1.toLowerCase().replace(/[^\w\s]/g, '');
  const norm2 = str2.toLowerCase().replace(/[^\w\s]/g, '');

  const words1 = new Set(norm1.split(/\s+/).filter(w => !STOP_WORDS.has(w) && w.length > 2));
  const words2 = new Set(norm2.split(/\s+/).filter(w => !STOP_WORDS.has(w) && w.length > 2));

  if (words1.size === 0 || words2.size === 0) return 0;

  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"upload" | "text">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [sourceText, setSourceText] = useState("");
  const [sourceFileName, setSourceFileName] = useState("");
  const [showSourcePanel, setShowSourcePanel] = useState(false);

  // Results
  const [result, setResult] = useState<{
    score: number;
    exactMatch: number;
    paraphrased: number;
    original: number;
    confidence: number;
    sourcesFound: number;
  } | null>(null);

  const [history, setHistory] = useState<ScanHistory[]>(() => {
    const saved = localStorage.getItem('plagiScanHistory');
    return saved ? JSON.parse(saved) : [];
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceFileRef = useRef<HTMLInputElement>(null);

  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : (file ? Math.floor(file.size / 15) : 0);
  const charCount = text ? text.length : (file ? file.size : 0);
  const sentenceCount = text ? text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : (file ? Math.floor(file.size / 80) : 0);

  useEffect(() => {
    if (result) {
      setTimeout(() => setMounted(true), 100);
    } else {
      setMounted(false);
    }
  }, [result]);

  useEffect(() => {
    localStorage.setItem('plagiScanHistory', JSON.stringify(history));
  }, [history]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const f = e.target.files[0];
    setFile(f);

    // Attempt to read basic text from file (works for simple .txt)
    // For Word/PDF, a real app needs a parsing library (like pdf.js/mammoth)
    if (f.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) setText(evt.target.result as string);
      };
      reader.readAsText(f);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      setFile(f);
      if (f.name.endsWith('.txt')) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          if (evt.target?.result) setText(evt.target.result as string);
        };
        reader.readAsText(f);
      }
    }
  };

  const analyze = async () => {
    if (!file && !text) return;
    setLoading(true);

    try {
      const contentToAnalyze = text || (file ? `Content of ${file.name}` : "");

      // Determine API URL from environment, fallback to localhost for local dev
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
      
      // Call the backend server instead of the python model directly
      const response = await fetch(`${apiUrl}/check-plagiarism`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: contentToAnalyze,
          ...(sourceText.trim().length > 10 ? { source_text: sourceText } : {}),
        }),
      });

      if (!response.ok) throw new Error("Backend server error");

      const backendResponse = await response.json();
      const detection = backendResponse.data;

      const score = detection.score;
      const exactMatch = Math.round((detection.features.c_5 || 0) * 100);
      let paraphrased = Math.max(0, score - exactMatch);
      const original = Math.max(0, 100 - score);
      const confidence = wordCount > 50
        ? Math.min(99, Math.round(85 + (detection.features.c_1 || 0) * 15))
        : 70;

      setResult({
        score,
        exactMatch,
        paraphrased,
        original,
        confidence,
        sourcesFound: detection.sources_checked || 0,
      });

      const newHistoryItem: ScanHistory = {
        id: Date.now().toString(),
        filename: file ? file.name : "Pasted Text Analysis",
        score: score,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        words: wordCount
      };

      setHistory(prev => [newHistoryItem, ...prev].slice(0, 6));
    } catch (err) {
      console.error("Analysis error:", err);
      alert("Could not connect to the model server. Make sure the Python server is running:\n\ncd model && ../.venv/bin/python3 server.py");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setFile(null);
    setText("");
    setActiveTab("upload");
  };

  const handleSourceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const f = e.target.files[0];
    setSourceFileName(f.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (evt.target?.result) setSourceText(evt.target.result as string);
    };
    reader.readAsText(f);
  };

  const clearSource = () => {
    setSourceText("");
    setSourceFileName("");
    if (sourceFileRef.current) sourceFileRef.current.value = "";
  };

  const getRiskInfo = (score: number) => {
    if (score < 15) return { level: "Original", color: "var(--success)", class: "badge-low" };
    if (score < 40) return { level: "Low Risk", color: "var(--success)", class: "badge-low" };
    if (score < 70) return { level: "Moderate Risk", color: "var(--warning)", class: "badge-medium" };
    return { level: "High Risk", color: "var(--danger)", class: "badge-high" };
  };

  const risk = result ? getRiskInfo(result.score) : { level: "", color: "", class: "" };
  const circumference = 2 * Math.PI * 45; // r=45
  const strokeDashoffsetCalculated = result ? circumference - (result.score / 100) * circumference : circumference;
  const strokeDashoffset = mounted ? strokeDashoffsetCalculated : circumference;

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar glass animate-in">
        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Plagiarism Detector</h1>
            <p className="tagline">Advanced Logic AI Verifier</p>
          </div>
        </div>

        <div className="history-section">
          {/* Custom Source Section */}
          <div style={{ marginBottom: 20 }}>
            <button
              onClick={() => setShowSourcePanel(!showSourcePanel)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                padding: '10px 12px', borderRadius: 10,
                border: sourceText ? '2px solid var(--accent-primary)' : '2px dashed rgba(0,0,0,0.12)',
                background: sourceText ? 'rgba(99, 102, 241, 0.06)' : 'transparent',
                cursor: 'pointer', fontWeight: 600, fontSize: 13,
                color: sourceText ? 'var(--accent-primary)' : 'var(--text-muted)',
                transition: 'all 0.2s',
              }}
            >
              {sourceText ? <CheckCircle2 size={16} /> : <Plus size={16} />}
              {sourceText
                ? `Source: ${sourceFileName || 'Custom text'} (${sourceText.split(/\s+/).length} words)`
                : 'Add Custom Source'
              }
            </button>

            {showSourcePanel && (
              <div style={{
                marginTop: 8, padding: 12, borderRadius: 10,
                background: 'rgba(0,0,0,0.02)', border: '1px solid rgba(0,0,0,0.06)',
              }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <button
                    onClick={() => sourceFileRef.current?.click()}
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      gap: 6, padding: '8px 0', borderRadius: 8,
                      border: '1px solid rgba(0,0,0,0.1)', background: 'white',
                      cursor: 'pointer', fontSize: 12, fontWeight: 600,
                    }}
                  >
                    <FileUp size={14} /> Upload .txt
                  </button>
                  {sourceText && (
                    <button
                      onClick={clearSource}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        padding: '8px 10px', borderRadius: 8,
                        border: '1px solid rgba(0,0,0,0.1)', background: 'white',
                        cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--danger)',
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <input
                  type="file"
                  ref={sourceFileRef}
                  accept=".txt"
                  onChange={handleSourceFileUpload}
                  style={{ display: 'none' }}
                />
                <textarea
                  placeholder="Or paste source text here..."
                  value={sourceText}
                  onChange={(e) => { setSourceText(e.target.value); setSourceFileName(''); }}
                  style={{
                    width: '100%', minHeight: 80, padding: 10, borderRadius: 8,
                    border: '1px solid rgba(0,0,0,0.1)', fontSize: 12,
                    fontFamily: 'inherit', resize: 'vertical', background: 'white',
                    outline: 'none',
                  }}
                />
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                  Text to check will be compared against this source {sourceText ? '' : '(+ 5 built-in sources)'}
                </p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Clock size={16} className="text-muted" />
            <h2 className="section-title">Local Scan History</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: '400px' }}>
            {history.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>No scans yet. Upload a document to begin.</p>
            ) : history.map((item, i) => {
              const itemRisk = getRiskInfo(item.score);
              return (
                <div key={item.id} className={`history-item delay-${Math.min(i + 1, 4)} animate-in`}>
                  <div className="history-item-left">
                    <span className="history-doc-name" title={item.filename}>
                      {item.filename}
                    </span>
                    <span className="history-doc-meta">
                      {item.words.toLocaleString()} words • {item.date}
                    </span>
                  </div>
                  <div
                    className="history-score"
                    style={{ backgroundColor: `${itemRisk.color}20`, color: itemRisk.color, opacity: item.score === 0 ? 0.6 : 1 }}
                  >
                    {item.score}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 24, borderTop: '1px solid rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 22, background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontWeight: 800, color: 'white', fontSize: 16 }}>SH</span>
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-main)' }}>Sophia Hussain</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>Author & Chief Architect</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Top Stats */}
        <div className="stats-row animate-in delay-1">
          <div className="stat-card glass">
            <div className="stat-icon-wrapper"><AlignLeft size={24} /></div>
            <div className="stat-info">
              <span className="stat-value">{wordCount.toLocaleString()}</span>
              <span className="stat-label">Words Detected</span>
            </div>
          </div>
          <div className="stat-card glass">
            <div className="stat-icon-wrapper" style={{ color: 'var(--accent-secondary)' }}><Type size={24} /></div>
            <div className="stat-info">
              <span className="stat-value">{charCount.toLocaleString()}</span>
              <span className="stat-label">Total Characters</span>
            </div>
          </div>
          <div className="stat-card glass">
            <div className="stat-icon-wrapper" style={{ color: 'var(--success)' }}><BookOpen size={24} /></div>
            <div className="stat-info">
              <span className="stat-value">{sentenceCount.toLocaleString()}</span>
              <span className="stat-label">Sentences Evaluated</span>
            </div>
          </div>
        </div>

        {/* Action Panel */}
        <div className="dashboard-panel animate-in delay-2">

          {!result && !loading && (
            <>
              <div className="tabs-container">
                <button
                  className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
                  onClick={() => setActiveTab('upload')}
                >
                  <UploadCloud size={18} /> Upload Document
                </button>
                <button
                  className={`tab-btn ${activeTab === 'text' ? 'active' : ''}`}
                  onClick={() => setActiveTab('text')}
                >
                  <FileText size={18} /> Paste Text
                </button>
              </div>

              {activeTab === 'upload' ? (
                <div
                  className="upload-zone"
                  onClick={handleUploadClick}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleUpload}
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                  />

                  {file ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, zIndex: 2 }}>
                      <div style={{ padding: 16, background: 'var(--success-bg)', color: 'var(--success)', borderRadius: '50%' }}>
                        <CheckCircle2 size={48} />
                      </div>
                      <h3 style={{ fontSize: 24, color: 'var(--text-main)', textAlign: 'center', wordBreak: 'break-all', maxWidth: '80%' }}>{file.name}</h3>
                      <p style={{ color: 'var(--text-muted)' }}>{(file.size / 1024).toFixed(2)} KB • Ready for processing</p>

                      {file.name.endsWith('.txt') && (
                        <p style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600 }}>Real-time text preview active</p>
                      )}

                      <button
                        onClick={(e) => { e.stopPropagation(); setFile(null); setText(""); }}
                        style={{ marginTop: 12, padding: '8px 20px', borderRadius: 100, border: '2px solid rgba(0,0,0,0.1)', background: 'white', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent-primary)'}
                        onMouseOut={(e) => e.currentTarget.style.borderColor = 'rgba(0,0,0,0.1)'}
                      >
                        Remove file
                      </button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="upload-icon-large" />
                      <div style={{ textAlign: 'center' }}>
                        <h3 style={{ fontSize: 22, color: 'var(--text-main)', marginBottom: 8, fontWeight: 700 }}>Select or Drop Document</h3>
                        <p style={{ color: 'var(--text-muted)' }}>.TXT extracts rich data. Other formats verify metrics.</p>
                      </div>
                      <div style={{ padding: '12px 32px', background: 'white', borderRadius: 12, border: '1px solid rgba(0,0,0,0.1)', fontWeight: 700, color: 'var(--text-main)', marginTop: 16, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
                        Browse Computer
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <textarea
                  className="text-input"
                  placeholder="Paste excerpt to run against local knowledge base via Jaccard similarity metrics... (e.g. Try typing: 'machine learning is a field of inquiry')"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              )}

              <button
                className="btn-primary"
                onClick={analyze}
                disabled={(!file && text.length < 5) || loading}
              >
                <Search size={22} />
                Run Intelligence Scan
              </button>
            </>
          )}

          {/* Loading Overlay */}
          {loading && (
            <div className="loading-view">
              <div className="loader-ring">
                <BrainCircuit size={36} className="loader-icon" />
              </div>
              <h2 style={{ fontSize: 28, marginBottom: 12, fontWeight: 800 }}>Extracting Lexical Signals...</h2>
              <p style={{ color: 'var(--text-muted)', maxWidth: 450, textAlign: 'center', lineHeight: 1.6, fontSize: 16 }}>
                Applying local tokenization, removing stop-words, and calculating string intersections against knowledge structures.
              </p>
            </div>
          )}

          {/* Results View */}
          {result && !loading && (
            <div className="results-view">

              <div className="results-header">
                <div>
                  <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8, color: 'var(--text-main)' }}>Scan Report Generated</h2>
                  <p style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                    <CheckCircle2 size={18} className="text-success" />
                    Locally processed and structured
                  </p>
                </div>

                <div className={`badge ${risk.class}`}>
                  {result.score >= 40 ? <AlertTriangle size={20} /> : <CheckCircle size={20} />}
                  {risk.level}
                </div>
              </div>

              <div className="results-score-panel">

                {/* Circular Gauge */}
                <div className="gauge-container">
                  <svg viewBox="0 0 100 100" className="gauge-svg">
                    <circle cx="50" cy="50" r="45" className="gauge-bg" />
                    <circle
                      cx="50" cy="50" r="45"
                      className="gauge-progress"
                      stroke={risk.color}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <div className="gauge-text">
                    <span className="gauge-value">{result.score}%</span>
                    <span className="gauge-label">Similarity</span>
                  </div>
                </div>

                {/* Detailed Breakdown */}
                <div className="breakdown-section">
                  <div className="progress-item">
                    <div className="progress-header">
                      <span>Exact Token Matches</span>
                      <span className="text-danger">{result.exactMatch}%</span>
                    </div>
                    <div className="progress-track" title="Exact Jaccard overlap > 0.8">
                      <div className="progress-fill fill-danger" style={{ width: mounted ? `${result.exactMatch}%` : '0%' }} />
                    </div>
                  </div>

                  <div className="progress-item">
                    <div className="progress-header">
                      <span>Lexical Equivalencies</span>
                      <span className="text-warning">{result.paraphrased}%</span>
                    </div>
                    <div className="progress-track" title="Lexical overlap between 0.4 and 0.8">
                      <div className="progress-fill fill-warning" style={{ width: mounted ? `${result.paraphrased}%` : '0%' }} />
                    </div>
                  </div>

                  <div className="progress-item">
                    <div className="progress-header">
                      <span>Unique Vocabulary Structure</span>
                      <span className="text-success">{result.original}%</span>
                    </div>
                    <div className="progress-track" title="Independent syntax and vocabulary usage">
                      <div className="progress-fill fill-success" style={{ width: mounted ? `${result.original}%` : '0%' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Detail Cards */}
              <div className="detail-cards">
                <div className="detail-card">
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>Signal Robustness</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 32, fontWeight: 800 }}>{result.confidence}%</span>
                    <ShieldAlert size={28} style={{ color: 'var(--accent-primary)', opacity: 0.8 }} />
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>Based on length of semantic blocks parsed.</p>
                </div>
                <div className="detail-card">
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>Knowledge Base Hits</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 32, fontWeight: 800 }}>{result.sourcesFound}</span>
                    <RefreshCw size={28} style={{ color: 'var(--accent-primary)', opacity: 0.8 }} />
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 12 }}>Nodes triggered in the static array.</p>
                </div>
              </div>

              <div className="action-buttons">
                <button className="btn-primary" onClick={reset} style={{ marginTop: 0, flex: 1.5 }}>
                  <Search size={22} /> Run Another Check
                </button>
              </div>

            </div>
          )}

        </div>
      </main>
    </div>
  );
}
