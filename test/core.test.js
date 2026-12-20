'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSettings, validateEndpoint } = require('../src/lib/settings');
const { createConversation, addMessage, pruneHistory, searchHistory, exportMarkdown, sanitizeHistory } = require('../src/lib/history');
const { TEMPLATES, renderTemplate, getTemplate } = require('../src/lib/templates');
const { buildChatRequest, parseChatResponse, maskKey } = require('../src/lib/provider');
const { STRINGS } = require('../src/lib/i18n');

test('settings defaults validate and strip apiKey', () => {
  const r = validateSettings({ apiKey: 'secret' });
  assert.equal(r.ok, true); assert.equal('apiKey' in r.settings, false);
});
test('settings reject bad language, temperature, shortcut', () => {
  const r = validateSettings({ language: 'fr', temperature: 9, shortcut: 'Space' });
  assert.equal(r.ok, false); assert.equal(r.errors.length, 3);
});
test('endpoint requires https except localhost', () => {
  assert.equal(validateEndpoint('https://api.example.com/v1/').value, 'https://api.example.com/v1');
  assert.equal(validateEndpoint('http://localhost:11434/v1').ok, true);
  assert.equal(validateEndpoint('http://api.example.com').ok, false);
  assert.equal(validateEndpoint('not a url').ok, false);
});
test('history titles, search, prune, export, sanitize', () => {
  let c = createConversation(1000);
  c = addMessage(c, 'user', 'Explain gravity simply please', 1001);
  c = addMessage(c, 'assistant', 'Mass attracts mass.', 1002);
  assert.equal(c.title, 'Explain gravity simply please');
  assert.equal(searchHistory([c], 'gravity').length, 1);
  assert.equal(searchHistory([c], 'zzz').length, 0);
  assert.match(exportMarkdown(c), /\*\*assistant:\*\* Mass/);
  assert.equal(pruneHistory([c, { ...c, id: 'x', updatedAt: 5 }], 1)[0].id, c.id);
  assert.equal(sanitizeHistory([{ id: 'a', messages: [{ role: 'user', content: 'hi' }, { role: 'bad', content: 'x' }] }])[0].messages.length, 1);
  assert.throws(() => addMessage(c, 'user', '   '), /empty/);
});
test('templates render in all languages and require input', () => {
  for (const tpl of TEMPLATES) for (const lang of ['en', 'hi', 'mr']) {
    assert.match(renderTemplate(tpl, { input: 'hello', language: lang }), /hello/);
    assert.ok(tpl.name[lang]);
  }
  assert.throws(() => renderTemplate(getTemplate('summarize'), { language: 'en' }), /Missing/);
});
test('provider builds request without key and parses response', () => {
  const req = buildChatRequest({ endpoint: 'https://api.example.com/v1', model: 'm', temperature: 0.5, systemPrompt: 'Be brief', messages: [{ role: 'user', content: 'Hi' }] });
  assert.equal(req.url, 'https://api.example.com/v1/chat/completions');
  assert.equal(JSON.stringify(req).includes('Authorization'), false);
  assert.equal(parseChatResponse({ choices: [{ message: { content: ' Hello ' } }] }), 'Hello');
  assert.throws(() => parseChatResponse({ choices: [] }), /no message/);
  assert.equal(maskKey('sk-12345678'), '••••5678');
});
test('i18n parity en/hi/mr', () => {
  const keys = Object.keys(STRINGS.en).sort();
  for (const lang of ['hi', 'mr']) assert.deepEqual(Object.keys(STRINGS[lang]).sort(), keys);
});
