'use strict';
let counter = 0;
function makeId(now = Date.now()) { counter += 1; return `c-${now.toString(36)}-${counter.toString(36)}`; }
function titleFrom(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean ? (clean.length > 48 ? `${clean.slice(0, 47)}…` : clean) : 'New conversation';
}
function createConversation(now = Date.now()) {
  return { id: makeId(now), title: 'New conversation', createdAt: now, updatedAt: now, messages: [] };
}
function addMessage(conversation, role, content, now = Date.now()) {
  if (!['user', 'assistant', 'system'].includes(role)) throw new Error(`Invalid role: ${role}`);
  const text = String(content || '').trim();
  if (!text) throw new Error('Message content is empty');
  const next = { ...conversation, messages: [...conversation.messages, { role, content: text, at: now }], updatedAt: now };
  if (role === 'user' && conversation.messages.filter((m) => m.role === 'user').length === 0) next.title = titleFrom(text);
  return next;
}
function pruneHistory(conversations, max = 100) {
  return [...conversations].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, Math.max(1, max));
}
function searchHistory(conversations, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [...conversations];
  return conversations.filter((c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)));
}
function exportMarkdown(conversation) {
  const lines = [`# ${conversation.title}`, ''];
  for (const m of conversation.messages) lines.push(`**${m.role}:** ${m.content}`, '');
  return lines.join('\n').trim() + '\n';
}
function sanitizeHistory(value, max = 100) {
  if (!Array.isArray(value)) return [];
  const clean = value.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages)).map((c) => ({
    id: c.id,
    title: typeof c.title === 'string' ? c.title.slice(0, 120) : 'New conversation',
    createdAt: Number(c.createdAt) || Date.now(),
    updatedAt: Number(c.updatedAt) || Date.now(),
    messages: c.messages.filter((m) => m && ['user', 'assistant', 'system'].includes(m.role) && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 50000), at: Number(m.at) || Date.now() })),
  }));
  return pruneHistory(clean, max);
}
module.exports = { createConversation, addMessage, pruneHistory, searchHistory, exportMarkdown, sanitizeHistory, titleFrom };
