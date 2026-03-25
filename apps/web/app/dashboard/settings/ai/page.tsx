'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

interface AiSettings {
  preferredProvider: string;
  preferredModel: string | null;
  hasOpenaiKey: boolean;
  hasAnthropicKey: boolean;
  hasGrokKey: boolean;
  hasDeepseekKey: boolean;
  hasZhipuKey: boolean;
  soundsEnabled: boolean;
  soundStyle: string;
  soundVolume: number;
}

export default function AiSettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const token = (session as any)?.accessToken;
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [settings, setSettings] = React.useState<AiSettings | null>(null);

  // Form state
  const [preferredProvider, setPreferredProvider] = React.useState('openai');
  const [openaiKey, setOpenaiKey] = React.useState('');
  const [anthropicKey, setAnthropicKey] = React.useState('');
  const [grokKey, setGrokKey] = React.useState('');
  const [deepseekKey, setDeepseekKey] = React.useState('');
  const [zhipuKey, setZhipuKey] = React.useState('');
  const [soundsEnabled, setSoundsEnabled] = React.useState(true);
  const [soundStyle, setSoundStyle] = React.useState('modern');
  const [soundVolume, setSoundVolume] = React.useState(50);

  // Load AI settings on mount
  React.useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile/ai-settings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const { data } = await res.json();
          setSettings(data);
          setPreferredProvider(data.preferredProvider || 'openai');
          setSoundsEnabled(data.soundsEnabled ?? true);
          setSoundStyle(data.soundStyle || 'modern');
          setSoundVolume(data.soundVolume ?? 50);
        }
      } catch (error) {
        console.error('Failed to load AI settings:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadSettings();
  }, [token]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload: any = {
        preferredProvider,
        soundsEnabled,
        soundStyle,
        soundVolume,
      };

      // Only include API keys if they were changed (non-empty)
      if (openaiKey) payload.openaiApiKey = openaiKey;
      if (anthropicKey) payload.anthropicApiKey = anthropicKey;
      if (grokKey) payload.grokApiKey = grokKey;
      if (deepseekKey) payload.deepseekApiKey = deepseekKey;
      if (zhipuKey) payload.zhipuApiKey = zhipuKey;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile/ai-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const reloadRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile/ai-settings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (reloadRes.ok) {
          const { data } = await reloadRes.json();
          setSettings(data);
        }

        // Clear key inputs after save
        setOpenaiKey('');
        setAnthropicKey('');
        setGrokKey('');
        setDeepseekKey('');
        setZhipuKey('');

        alert('AI settings saved successfully');
      } else {
        alert('Failed to save AI settings');
      }
    } catch (error) {
      console.error('Save AI settings error:', error);
      alert('Failed to save AI settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/settings')}>
            ← Back to Settings
          </Button>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] mt-4 mb-6">AI Settings</h1>
          <p className="text-[var(--text-secondary)]">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/settings')}>
          ← Back to Settings
        </Button>

        <h1 className="text-2xl font-semibold text-[var(--text-primary)] mt-4 mb-6">AI Settings</h1>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg p-6">
          {/* Provider Selector */}
          <div className="mb-6">
            <Select
              label="Preferred AI Provider"
              value={preferredProvider}
              onChange={(e) => setPreferredProvider(e.target.value)}
              options={[
                { value: 'openai', label: 'OpenAI' },
                { value: 'anthropic', label: 'Anthropic' },
                { value: 'grok', label: 'Grok' },
                { value: 'deepseek', label: 'DeepSeek' },
                { value: 'zhipu', label: 'ZhipuAI' },
              ]}
            />
          </div>

          {/* API Keys Section */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">API Keys</h3>
            <div className="space-y-4">
              {/* OpenAI */}
              <div className="relative">
                <Input
                  label="OpenAI API Key"
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder={settings?.hasOpenaiKey ? '••••••••••••' : 'sk-...'}
                  helperText={settings?.hasOpenaiKey ? '✓ Saved' : 'Leave empty to keep existing key'}
                />
              </div>

              {/* Anthropic */}
              <div className="relative">
                <Input
                  label="Anthropic API Key"
                  type="password"
                  value={anthropicKey}
                  onChange={(e) => setAnthropicKey(e.target.value)}
                  placeholder={settings?.hasAnthropicKey ? '••••••••••••' : 'sk-ant-...'}
                  helperText={settings?.hasAnthropicKey ? '✓ Saved' : 'Leave empty to keep existing key'}
                />
              </div>

              {/* Grok */}
              <div className="relative">
                <Input
                  label="Grok API Key"
                  type="password"
                  value={grokKey}
                  onChange={(e) => setGrokKey(e.target.value)}
                  placeholder={settings?.hasGrokKey ? '••••••••••••' : 'xai-...'}
                  helperText={settings?.hasGrokKey ? '✓ Saved' : 'Leave empty to keep existing key'}
                />
              </div>

              {/* DeepSeek */}
              <div className="relative">
                <Input
                  label="DeepSeek API Key"
                  type="password"
                  value={deepseekKey}
                  onChange={(e) => setDeepseekKey(e.target.value)}
                  placeholder={settings?.hasDeepseekKey ? '••••••••••••' : 'sk-...'}
                  helperText={settings?.hasDeepseekKey ? '✓ Saved' : 'Leave empty to keep existing key'}
                />
              </div>

              {/* ZhipuAI */}
              <div className="relative">
                <Input
                  label="ZhipuAI API Key"
                  type="password"
                  value={zhipuKey}
                  onChange={(e) => setZhipuKey(e.target.value)}
                  placeholder={settings?.hasZhipuKey ? '••••••••••••' : 'zhipu-...'}
                  helperText={settings?.hasZhipuKey ? '✓ Saved' : 'Leave empty to keep existing key'}
                />
              </div>
            </div>
          </div>

          {/* Sound Preferences */}
          <div className="mb-6 pt-6 border-t border-[var(--border-default)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Sound Preferences</h3>
            
            <div className="space-y-4">
              {/* Sounds Enabled Toggle */}
              <div className="flex items-center gap-2">
                <Switch
                  checked={soundsEnabled}
                  onCheckedChange={setSoundsEnabled}
                />
                <span>Enable sounds</span>
              </div>

              {/* Sound Style */}
              <div>
                <Select
                  label="Sound Style"
                  value={soundStyle}
                  onChange={(e) => setSoundStyle(e.target.value)}
                  disabled={!soundsEnabled}
                  options={[
                    { value: 'modern', label: 'Modern' },
                    { value: 'classic', label: 'Classic' },
                    { value: 'minimal', label: 'Minimal' },
                  ]}
                />
              </div>

              {/* Sound Volume */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">
                  Volume: {soundVolume}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={soundVolume}
                  onChange={(e) => setSoundVolume(Number(e.target.value))}
                  disabled={!soundsEnabled}
                  className="w-full h-2 bg-[var(--bg-secondary)] rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: soundsEnabled
                      ? `linear-gradient(to right, var(--bg-primary) 0%, var(--bg-primary) ${soundVolume}%, var(--bg-secondary) ${soundVolume}%, var(--bg-secondary) 100%)`
                      : undefined,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-4 border-t border-[var(--border-default)]">
            <Button onClick={handleSave} isLoading={isSaving}>
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
