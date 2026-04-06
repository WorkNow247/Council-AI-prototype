import React, { useState, useEffect, useRef } from 'react';
import { Settings, Play, MessageSquare, ShieldAlert } from 'lucide-react';
import AICard from './components/AICard';
import SettingsModal from './components/SettingsModal';
import { callAI } from './services/ai';
import './parliament.css';

const AI_NAMES = ['Gemini', 'Claude', 'Grok', 'ChatGPT', 'HistoryAI'];

function App() {
  const [config, setConfig] = useState({
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    apiKey: "",
    model: "openai/gpt-3.5-turbo" // Default openrouter model
  });
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const [phase, setPhase] = useState(0); // 0: input, 1: statements, 2: counters, 3: judging, 4: verdict, 5: qna
  const [scenario, setScenario] = useState("");
  const [scenarioLocked, setScenarioLocked] = useState("");
  
  const [aiData, setAiData] = useState({
    Gemini: { status: 'idle', p1: '', p2: '', p3: '' },
    Claude: { status: 'idle', p1: '', p2: '', p3: '' },
    Grok: { status: 'idle', p1: '', p2: '', p3: '' },
    ChatGPT: { status: 'idle', p1: '', p2: '', p3: '' },
    HistoryAI: { status: 'idle', p1: '', p2: '', p3: '' },
  });

  const [activeAI, setActiveAI] = useState(null);
  const [arenaLogs, setArenaLogs] = useState([]);
  const [finalVerdict, setFinalVerdict] = useState("");
  const [qnaInput, setQnaInput] = useState("");
  const [qnaHistory, setQnaHistory] = useState([]);
  const [isRunning, setIsRunning] = useState(false);

  const logsEndRef = useRef(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [arenaLogs, qnaHistory]);

  // Utility to update AI state safely
  const updateAI = (name, key, value) => {
    setAiData(prev => ({
      ...prev,
      [name]: { ...prev[name], [key]: value }
    }));
  };

  const addLog = (aiName, phaseNum, content) => {
    setArenaLogs(prev => [...prev, { aiName, phase: phaseNum, content }]);
  };

  const startSimulation = async () => {
    if (!scenario) return;
    
    // Automatically proceed, even without API key to trigger Mock Mode
    if (!config.apiKey) {
      addLog('System', 0, 'No API Key configured. Running in Mock Data Mode for UI simulation.');
    }

    setScenarioLocked(scenario);
    setPhase(1);
    setIsRunning(true);
    setArenaLogs([{ aiName: 'System', phase: 0, content: `Simulation Started: ${scenario}` }]);

    try {
      await runPhase1();
    } catch (e) {
      addLog('System', 'Error', e.message);
      setIsRunning(false);
    }
  };

  // Phase 1: Initial Statements (Parallel)
  const runPhase1 = async () => {
    setPhase(1);
    AI_NAMES.forEach(name => updateAI(name, 'status', 'thinking'));
    
    const promises = AI_NAMES.map(async (name) => {
      const response = await callAI(config, name, 1, scenario, "");
      updateAI(name, 'p1', response);
      updateAI(name, 'status', 'done');
      addLog(name, 1, response);
      return { name, response };
    });

    await Promise.all(promises);
    
    // Automatically transition to Phase 2 after a brief delay
    setTimeout(() => {
      runPhase2();
    }, 2000);
  };

  // Phase 2: Sequential Counters
  const runPhase2 = async () => {
    setPhase(2);
    
    for (let i = 0; i < AI_NAMES.length; i++) {
        const currentAI = AI_NAMES[i];
        setActiveAI(currentAI);
        updateAI(currentAI, 'status', 'thinking');
        
        // Gather all statements except current AI
        let context = "";
        setAiData(prev => {
            AI_NAMES.forEach(n => {
                if (n !== currentAI) {
                    context += `[${n}]: ${prev[n].p1}\n\n`;
                }
            });
            return prev;
        });

        const response = await callAI(config, currentAI, 2, scenarioLocked, context);
        updateAI(currentAI, 'p2', response);
        updateAI(currentAI, 'status', 'done');
        addLog(currentAI, 2, response);
        
        // Artificial delay for UI viewing
        await new Promise(r => setTimeout(r, 1500));
    }
    
    setActiveAI(null);
    setTimeout(() => {
      runPhase3();
    }, 2000);
  };

  // Phase 3: Judgments
  const runPhase3 = async () => {
    setPhase(3);
    
    for (let i = 0; i < AI_NAMES.length; i++) {
        const currentAI = AI_NAMES[i];
        setActiveAI(currentAI);
        updateAI(currentAI, 'status', 'judging');
        
        // Gather full context of phase 1 and 2
        let context = "";
        setAiData(prev => {
            AI_NAMES.forEach(n => {
                if (n !== currentAI) {
                    context += `[${n} Statement]: ${prev[n].p1}\n[${n} Counter]: ${prev[n].p2}\n\n`;
                }
            });
            return prev;
        });

        const response = await callAI(config, currentAI, 3, scenarioLocked, context);
        updateAI(currentAI, 'p3', response);
        updateAI(currentAI, 'status', 'done');
        addLog(currentAI, 3, response);
        
        await new Promise(r => setTimeout(r, 1500));
    }

    setActiveAI(null);
    setTimeout(() => {
      runPhase4();
    }, 2000);
  };

  // Phase 4: Final Verdict
  const runPhase4 = async () => {
    setPhase(4);
    addLog('System', 4, 'Council is deliberating the final judgment...');
    
    let context = "";
    setAiData(prev => {
        AI_NAMES.forEach(n => {
            context += `[${n} Judgment]: ${prev[n].p3}\n\n`;
        });
        return prev;
    });

    const response = await callAI(config, 'Council (All Combined)', 4, scenarioLocked, context);
    setFinalVerdict(response);
    addLog('Council', 4, response);
    
    setIsRunning(false);
    setPhase(5);
  };

  // Phase 5: Q&A
  const handleQnA = async () => {
    if (!qnaInput.trim()) return;
    
    const userQ = qnaInput;
    setQnaInput("");
    setQnaHistory(prev => [...prev, { role: 'user', content: userQ }]);
    
    let context = `Final Verdict: ${finalVerdict}\n\nPast Questions:\n`;
    qnaHistory.forEach(q => {
        context += `${q.role === 'user' ? 'User' : 'Council'}: ${q.content}\n`;
    });

    try {
        const response = await callAI(config, 'Council', 5, scenarioLocked, context + `\n\nUser Question: ${userQ}`);
        setQnaHistory(prev => [...prev, { role: 'council', content: response }]);
    } catch (e) {
        setQnaHistory(prev => [...prev, { role: 'system', content: 'Connection error during QnA.' }]);
    }
  };

  const getPhaseName = (p) => {
    switch(p) {
      case 0: return "Setup";
      case 1: return "Initial Statements";
      case 2: return "Counter Arguments";
      case 3: return "Probabilistic Judgments";
      case 4: return "Final Council Vote";
      case 5: return "Interactive Q&A";
      default: return "";
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Council of <span className="text-gradient">AI</span></h1>
        <p>Witness 5 Advanced AI Identities Debate Alternate Realities</p>
        
        <button 
          className="btn-primary" 
          onClick={() => setIsConfigOpen(true)}
          style={{ margin: '1rem auto', padding: '0.5rem 1rem', background: 'transparent', border: '1px solid var(--panel-border)' }}
        >
          <Settings size={18} /> Configure API
        </button>
      </header>

      {/* Phase Indicator */}
      {phase > 0 && (
        <div className="phase-display">
          {[1, 2, 3, 4, 5].map(p => (
            <div key={p} className={`phase-step ${phase === p ? 'active' : ''} ${phase > p ? 'completed' : ''}`}>
              Phase {p}: {getPhaseName(p)}
            </div>
          ))}
        </div>
      )}

      {/* Parliament Layout */}
      <div className="parliament-arena">
        {/* Top Tier (3 AIs) */}
        <div className="parliament-tier-top">
          {['Gemini', 'HistoryAI', 'Grok'].map(name => (
            <AICard 
              key={name} 
              name={name} 
              active={activeAI === name}
              status={phase === 0 ? 'idle' : aiData[name].status}
              content={
                phase === 0 ? `Awaiting Scenario... (${name == 'Gemini' ? 'Data Driven' : name == 'HistoryAI' ? 'Historical' : 'Chaos'})` :
                phase === 1 ? aiData[name].p1 :
                phase === 2 ? aiData[name].p2 || aiData[name].p1 :
                aiData[name].p3 || aiData[name].p2 || aiData[name].p1
              }
            />
          ))}
        </div>

        {/* Middle Tier (1 AI Left, Podium Center, 1 AI Right) */}
        <div className="parliament-tier-middle">
          <AICard 
            key="Claude" 
            name="Claude" 
            active={activeAI === 'Claude'}
            status={phase === 0 ? 'idle' : aiData['Claude'].status}
            content={
              phase === 0 ? "Awaiting Scenario... (Ethics)" :
              phase === 1 ? aiData['Claude'].p1 :
              phase === 2 ? aiData['Claude'].p2 || aiData['Claude'].p1 :
              aiData['Claude'].p3 || aiData['Claude'].p2 || aiData['Claude'].p1
            }
          />

          <div className="glass-panel podium">
            {phase === 0 ? (
              <>
                <h2 style={{ marginBottom: '1rem' }}>Enter Scenario</h2>
                <textarea 
                  rows="4" 
                  placeholder="e.g. What if the Britishers never came to India?"
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                />
                <button 
                  className="btn-primary" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  onClick={startSimulation}
                  disabled={!scenario.trim() || isRunning}
                >
                  <Play size={18} /> Initiate Council Debate
                </button>
              </>
            ) : (
              <>
                <h3 style={{ marginBottom: '1rem', color: 'var(--accent-color)' }}>Active Scenario</h3>
                <p style={{ fontSize: '1.1rem', fontWeight: 500, fontStyle: 'italic', marginBottom: '1.5rem' }}>"{scenarioLocked}"</p>
                {phase < 5 && (
                  <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.3)', borderRadius: '12px' }}>
                    <strong>Current Phase:</strong> {getPhaseName(phase)}
                    <br/><br/>
                    <small>The Council is deliberating...</small>
                  </div>
                )}
              </>
            )}
          </div>

          <AICard 
            key="ChatGPT" 
            name="ChatGPT" 
            active={activeAI === 'ChatGPT'}
            status={phase === 0 ? 'idle' : aiData['ChatGPT'].status}
            content={
              phase === 0 ? "Awaiting Scenario... (Diplomatic)" :
              phase === 1 ? aiData['ChatGPT'].p1 :
              phase === 2 ? aiData['ChatGPT'].p2 || aiData['ChatGPT'].p1 :
              aiData['ChatGPT'].p3 || aiData['ChatGPT'].p2 || aiData['ChatGPT'].p1
            }
          />
        </div>
      </div>

      {/* Central Arena Log below Parliament */}
      {phase > 0 && (
        <div className="glass-panel central-arena" style={{ marginTop: '3rem' }}>
          <h3>Central Arena - Live Feed</h3>
          <div className="arena-log">
            {arenaLogs.map((log, i) => (
              <div key={i} className={`log-entry ${log.aiName === 'Council' ? 'council' : log.aiName}`}>
                <div className="log-meta">
                  <strong>{log.aiName}</strong>
                  <span>{getPhaseName(log.phase)}</span>
                </div>
                <div className="log-content">{log.content}</div>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
      )}

      {/* Final Q&A Section */}
      {phase === 5 && (
        <div className="glass-panel qna-section" style={{ marginTop: '2rem' }}>
          <h3 className="text-gradient">Ask the Council</h3>
          
          <div className="arena-log" style={{ minHeight: '200px', margin: '1rem 0' }}>
            <div className="log-entry council">
              <div className="log-meta">
                <strong>Council of AI</strong>
                <span>Final Verdict</span>
              </div>
              <div className="log-content">{finalVerdict}</div>
            </div>

            {qnaHistory.map((q, i) => (
              <div key={i} className={`log-entry ${q.role === 'council' ? 'council' : ''}`}>
                <div className="log-meta">
                  <strong>{q.role === 'council' ? 'Council' : 'You'}</strong>
                </div>
                <div className="log-content">{q.content}</div>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <input 
              type="text" 
              placeholder="Ask a question based on this outcome..." 
              value={qnaInput}
              onChange={(e) => setQnaInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleQnA()}
            />
            <button className="btn-primary" onClick={handleQnA}>
              <MessageSquare size={18} /> Ask
            </button>
          </div>
        </div>
      )}

      <SettingsModal 
        isOpen={isConfigOpen} 
        onClose={() => setIsConfigOpen(false)} 
        config={config} 
        setConfig={setConfig} 
      />
    </div>
  );
}

export default App;
