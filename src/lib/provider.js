'use strict';
const { validateEndpoint } = require('./settings');
// OpenAI-compatible chat completions. The API key is added only in the
// Electron main process, only for the endpoint the user configured.
function buildChatRequest({ endpoint, model, temperature, systemPrompt, messages }) {
  const ep = validateEndpoint(endpoint);
  if (!ep.ok) throw new Error(ep.error);
  const clean = (messages || []).filter((m) => m && ['user', 'assistant'].includes(m.role) && String(m.content || '').trim())
    .map((m) => ({ role: m.role, content: String(m.content) }));
  if (!clean.length) throw new Error('No messages to send');
  const body = { model, temperature, messages: [...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []), ...clean] };
  return { url: `${ep.value}/chat/completions`, body };
}
function parseChatResponse(json) {
  const text = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Provider returned no message text');
  return text.trim();
}
function maskKey(key) {
  if (!key) return '';
  return key.length <= 4 ? '••••' : `••••${key.slice(-4)}`;
}
module.exports = { buildChatRequest, parseChatResponse, maskKey };
