'use strict';
const LANGUAGES = ['en', 'hi', 'mr'];
const THEMES = ['system', 'light', 'dark'];
const DEFAULT_SETTINGS = Object.freeze({
  language: 'en',
  theme: 'system',
  shortcut: 'CommandOrControl+Shift+Space',
  endpoint: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  temperature: 0.7,
  maxHistoryConversations: 100,
  hideOnBlur: true,
  systemPrompt: 'You are a helpful desktop assistant. Be concise and clear.',
});
function isLocalHost(host) { return host === 'localhost' || host === '127.0.0.1' || host === '::1'; }
function validateEndpoint(value) {
  let url;
  try { url = new URL(String(value || '').trim()); } catch { return { ok: false, error: 'Endpoint must be a valid URL.' }; }
  if (url.protocol === 'https:') return { ok: true, value: url.toString().replace(/\/$/, '') };
  if (url.protocol === 'http:' && isLocalHost(url.hostname)) return { ok: true, value: url.toString().replace(/\/$/, '') };
  return { ok: false, error: 'Endpoint must use HTTPS (HTTP is allowed only for localhost).' };
}
function validateSettings(input = {}) {
  const errors = [];
  const s = { ...DEFAULT_SETTINGS, ...(input && typeof input === 'object' ? input : {}) };
  if (!LANGUAGES.includes(s.language)) errors.push('language must be en, hi, or mr');
  if (!THEMES.includes(s.theme)) errors.push('theme must be system, light, or dark');
  if (typeof s.shortcut !== 'string' || !/^[A-Za-z0-9+]+$/.test(s.shortcut) || !s.shortcut.includes('+')) errors.push('shortcut must look like CommandOrControl+Shift+Space');
  const ep = validateEndpoint(s.endpoint);
  if (!ep.ok) errors.push(ep.error); else s.endpoint = ep.value;
  if (typeof s.model !== 'string' || !s.model.trim() || s.model.length > 120) errors.push('model is required (max 120 characters)');
  else s.model = s.model.trim();
  s.temperature = Number(s.temperature);
  if (!Number.isFinite(s.temperature) || s.temperature < 0 || s.temperature > 2) errors.push('temperature must be between 0 and 2');
  s.maxHistoryConversations = Math.floor(Number(s.maxHistoryConversations));
  if (!Number.isFinite(s.maxHistoryConversations) || s.maxHistoryConversations < 1 || s.maxHistoryConversations > 1000) errors.push('maxHistoryConversations must be 1-1000');
  s.hideOnBlur = Boolean(s.hideOnBlur);
  if (typeof s.systemPrompt !== 'string' || s.systemPrompt.length > 4000) errors.push('systemPrompt must be text up to 4000 characters');
  delete s.apiKey; // keys never travel inside settings objects returned to the renderer
  return { ok: errors.length === 0, errors, settings: s };
}
module.exports = { DEFAULT_SETTINGS, LANGUAGES, THEMES, validateEndpoint, validateSettings };
