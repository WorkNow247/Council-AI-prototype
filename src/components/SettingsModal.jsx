import React, { useState } from 'react';
import { Settings, X } from 'lucide-react';

const SettingsModal = ({ isOpen, onClose, config, setConfig }) => {
  const [localConfig, setLocalConfig] = useState(config);

  if (!isOpen) return null;

  const handleSave = () => {
    setConfig(localConfig);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="glass-panel modal-content">
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings size={24} className="text-gradient" /> API Configuration
          </h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>
        
        <div className="modal-body">
          <div className="form-group">
            <label>API Endpoint</label>
            <select 
              value={localConfig.endpoint}
              onChange={(e) => setLocalConfig({...localConfig, endpoint: e.target.value})}
            >
              <option value="https://openrouter.ai/api/v1/chat/completions">OpenRouter (Recommended)</option>
              <option value="https://api.openai.com/v1/chat/completions">OpenAI</option>
              <option value="https://api.groq.com/openai/v1/chat/completions">Groq</option>
            </select>
          </div>

          <div className="form-group">
            <label>Model ID</label>
            <input 
              type="text" 
              value={localConfig.model}
              onChange={(e) => setLocalConfig({...localConfig, model: e.target.value})}
              placeholder="e.g. openai/gpt-3.5-turbo (for OpenRouter)"
            />
          </div>

          <div className="form-group">
            <label>API Key</label>
            <input 
              type="password" 
              value={localConfig.apiKey}
              onChange={(e) => setLocalConfig({...localConfig, apiKey: e.target.value})}
              placeholder="Enter your API Key..."
            />
            <small style={{ color: '#94a3b8', marginTop: '0.25rem' }}>Your key is never stored on any server, only in your browser memory.</small>
          </div>

          <button className="btn-primary" onClick={handleSave} style={{ width: '100%', marginTop: '1rem' }}>
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
