import React from 'react';

const AICard = ({ name, active, status, content }) => {
  return (
    <div className={`glass-panel ai-card ${name} ${active ? 'active' : ''}`}>
      <div className="ai-header">
        <div className="ai-indicator"></div>
        <div className="ai-name">{name === 'HistoryAI' ? 'History AI' : name}</div>
      </div>
      
      <div className="ai-status" style={{ marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        {status === 'thinking' && (
          <div className="typing-indicator" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            Thinking <span></span><span></span><span></span>
          </div>
        )}
        {status === 'idle' && <span>Idle</span>}
        {status === 'done' && <span style={{ color: '#10b981' }}>Statement Ready</span>}
        {status === 'judging' && <span style={{ color: '#c084fc' }}>Voting / Judging</span>}
      </div>

      <div className="ai-content">
        {content ? (
          <div>{content}</div>
        ) : (
          <div style={{ opacity: 0.5, fontStyle: 'italic' }}>Waiting for scenario...</div>
        )}
      </div>
    </div>
  );
};

export default AICard;
