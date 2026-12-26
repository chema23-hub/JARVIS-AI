import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface AssistantSettings {
  voice_enabled: boolean;
  voice_rate: number;
  formality: 'formal' | 'neutral' | 'cercano';
  core_color: string;
}

export interface SystemMetric {
  key: string;
  value: number;
}

export async function fetchMessages(): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, role, content, created_at')
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as ChatMessage[];
}

export async function insertMessage(role: 'user' | 'assistant', content: string): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ role, content })
    .select('id, role, content, created_at')
    .single();
  if (error) throw error;
  return data as ChatMessage;
}

export async function clearMessages(): Promise<void> {
  const { error } = await supabase.from('chat_messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) throw error;
}

export async function fetchSettings(): Promise<AssistantSettings> {
  const { data, error } = await supabase
    .from('assistant_settings')
    .select('voice_enabled, voice_rate, formality, core_color')
    .eq('key', 'general')
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    const defaults = {
      key: 'general',
      voice_enabled: true,
      voice_rate: 1.0,
      formality: 'formal' as const,
      core_color: '#22d3ee',
    };
    const { error: insertError } = await supabase.from('assistant_settings').insert(defaults);
    if (insertError) throw insertError;
    return {
      voice_enabled: true,
      voice_rate: 1.0,
      formality: 'formal',
      core_color: '#22d3ee',
    };
  }
  return data as AssistantSettings;
}

export async function saveSettings(settings: AssistantSettings): Promise<void> {
  const { error } = await supabase
    .from('assistant_settings')
    .update({ ...settings, updated_at: new Date().toISOString() })
    .eq('key', 'general');
  if (error) throw error;
}

export async function fetchMetrics(): Promise<SystemMetric[]> {
  const { data, error } = await supabase.from('system_metrics').select('key, value');
  if (error) throw error;
  return (data ?? []) as SystemMetric[];
}

export async function saveMetric(key: string, value: number): Promise<void> {
  const { error } = await supabase
    .from('system_metrics')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw error;
}
