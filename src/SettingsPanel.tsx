import React, { useState, useEffect } from 'react';
import type { SettingsPanelProps } from '@nimbalyst/extension-sdk';
import { setApifyToken } from './tokenStore';

export function SocialPluginSettings({ storage, theme }: SettingsPanelProps) {
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    storage.getSecret('apifyToken').then((val) => {
      if (val) setToken(val);
      setLoaded(true);
    });
  }, [storage]);

  const handleSave = async () => {
    if (token.trim()) {
      await storage.setSecret('apifyToken', token.trim());
      setApifyToken(token.trim());
    } else {
      await storage.deleteSecret('apifyToken');
      setApifyToken(null);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!loaded) return null;

  const isDark = theme === 'dark';

  return (
    <div style={{ padding: 16, maxWidth: 480 }}>
      <h3 style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600 }}>Apify API Token</h3>
      <p style={{ margin: '0 0 12px', fontSize: 13, opacity: 0.7 }}>
        Required for searching Twitter/X, LinkedIn, and Reddit. Get a token from your Apify account settings.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="password"
          value={token}
          onChange={(e) => { setToken(e.target.value); setSaved(false); }}
          placeholder="apify_api_..."
          style={{
            flex: 1,
            padding: '6px 10px',
            fontSize: 13,
            fontFamily: 'monospace',
            borderRadius: 6,
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}`,
            background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
            color: 'inherit',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSave}
          style={{
            padding: '6px 16px',
            fontSize: 13,
            borderRadius: 6,
            border: 'none',
            background: saved ? '#22c55e' : '#3b82f6',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 500,
            transition: 'background 0.2s',
          }}
        >
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>
    </div>
  );
}
