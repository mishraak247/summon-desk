'use strict';
const STRINGS = {
  en:{placeholder:'Ask anything…',send:'Send',save:'Save',clearKey:'Clear key',endpoint:'API endpoint',model:'Model',apiKey:'API key (stored locally)',language:'Language',theme:'Theme',shortcut:'Global shortcut',searchHistory:'Search history',demoNotice:'Demo preview — replies are local examples. In the desktop app, your key stays on this device.',noKey:'Add your API key in Settings to chat with your provider.',thinking:'Thinking…',saved:'Saved.',templates:['Summarize','Rewrite','Explain simply','Translate','Code review']},
  hi:{placeholder:'कुछ भी पूछें…',send:'भेजें',save:'सहेजें',clearKey:'कुंजी हटाएं',endpoint:'API एंडपॉइंट',model:'मॉडल',apiKey:'API कुंजी (स्थानीय रूप से संग्रहीत)',language:'भाषा',theme:'थीम',shortcut:'ग्लोबल शॉर्टकट',searchHistory:'इतिहास खोजें',demoNotice:'डेमो पूर्वावलोकन — उत्तर स्थानीय उदाहरण हैं। डेस्कटॉप ऐप में आपकी कुंजी इसी डिवाइस पर रहती है।',noKey:'अपने प्रदाता से चैट करने के लिए सेटिंग्स में API कुंजी जोड़ें।',thinking:'सोच रहा है…',saved:'सहेजा गया।',templates:['सारांश','फिर से लिखें','सरल समझाएं','अनुवाद','कोड समीक्षा']},
  mr:{placeholder:'काहीही विचारा…',send:'पाठवा',save:'जतन करा',clearKey:'की हटवा',endpoint:'API एंडपॉइंट',model:'मॉडेल',apiKey:'API की (स्थानिकरित्या साठवलेली)',language:'भाषा',theme:'थीम',shortcut:'जागतिक शॉर्टकट',searchHistory:'इतिहास शोधा',demoNotice:'डेमो पूर्वावलोकन — उत्तरे स्थानिक उदाहरणे आहेत. डेस्कटॉप अ‍ॅपमध्ये तुमची की याच डिव्हाइसवर राहते.',noKey:'तुमच्या प्रदात्याशी चॅट करण्यासाठी सेटिंग्जमध्ये API की जोडा.',thinking:'विचार करत आहे…',saved:'जतन केले.',templates:['सारांश','पुन्हा लिहा','सोप्या भाषेत समजावा','भाषांतर','कोड तपासणी']},
};
const TEMPLATE_PROMPTS = [
  (input, lang) => `Summarize the following clearly in ${lang}:\n\n${input}`,
  (input, lang) => `Rewrite the following in a clear, professional tone in ${lang}:\n\n${input}`,
  (input, lang) => `Explain the following simply, step by step, in ${lang}:\n\n${input}`,
  (input, lang) => `Translate the following into ${lang}. Keep names and numbers unchanged:\n\n${input}`,
  (input, lang) => `Review this code for bugs, security, and clarity. Answer in ${lang}:\n\n${input}`,
];
const LANG_NAMES = { en:'English', hi:'Hindi', mr:'Marathi' };
const api = window.summonDesk || null;
let settings = { language:'en', theme:'system', shortcut:'CommandOrControl+Shift+Space', endpoint:'https://api.openai.com/v1', model:'gpt-4o-mini', temperature:0.7, maxHistoryConversations:100, hideOnBlur:true, systemPrompt:'You are a helpful desktop assistant. Be concise and clear.' };
let history = [];
let current = null;
let hasKey = false;
const $ = (id) => document.getElementById(id);
const t = (key) => (STRINGS[settings.language] || STRINGS.en)[key] || key;
function newConversation() {
  current = { id:`c-${Date.now().toString(36)}`, title:'New conversation', createdAt:Date.now(), updatedAt:Date.now(), messages:[] };
  renderMessages();
}
function applyLanguage() {
  document.documentElement.lang = settings.language;
  $('input').placeholder = t('placeholder'); $('send').textContent = t('send');
  $('saveSettings').textContent = t('save'); $('clearKey').textContent = t('clearKey');
  $('historySearch').placeholder = t('searchHistory');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const box = $('templates'); box.innerHTML = '';
  t('templates').forEach((label, index) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.onclick = () => { const v = $('input').value.trim(); if (v) { $('input').value = TEMPLATE_PROMPTS[index](v, LANG_NAMES[settings.language]); $('input').focus(); } };
    box.appendChild(b);
  });
  document.body.dataset.theme = settings.theme;
}
function renderMessages() {
  const box = $('messages'); box.innerHTML = '';
  for (const m of (current ? current.messages : [])) {
    const div = document.createElement('div'); div.className = `msg ${m.role}`; div.textContent = m.content; box.appendChild(div);
  }
  box.scrollTop = box.scrollHeight;
}
function renderHistory() {
  const q = $('historySearch').value.trim().toLowerCase();
  const list = $('historyList'); list.innerHTML = '';
  history.filter((c) => !q || c.title.toLowerCase().includes(q)).forEach((c) => {
    const li = document.createElement('li'); const b = document.createElement('button');
    b.type = 'button'; b.textContent = c.title;
    b.onclick = () => { current = c; $('historyPane').hidden = true; renderMessages(); };
    li.appendChild(b); list.appendChild(li);
  });
}
async function persistHistory() { if (api) await api.saveHistory(history); }
function upsertCurrent() {
  current.updatedAt = Date.now();
  const first = current.messages.find((m) => m.role === 'user');
  if (first) current.title = first.content.replace(/\s+/g, ' ').slice(0, 48);
  history = [current, ...history.filter((c) => c.id !== current.id)].slice(0, settings.maxHistoryConversations || 100);
  renderHistory();
}
async function send(text) {
  current.messages.push({ role:'user', content:text, at:Date.now() });
  renderMessages(); upsertCurrent(); await persistHistory();
  const pending = { role:'assistant', content:t('thinking'), at:Date.now() };
  current.messages.push(pending); renderMessages();
  let reply;
  if (!api) reply = `Demo reply: I received “${text.slice(0, 120)}”. Install the desktop app and add your own API key for real answers.`;
  else {
    const result = await api.sendChat(current.messages.filter((m) => m !== pending).map(({ role, content }) => ({ role, content })));
    reply = result.ok ? result.text : (result.error === 'NO_KEY' ? t('noKey') : `⚠ ${result.error}`);
  }
  pending.content = reply; renderMessages(); upsertCurrent(); await persistHistory();
}
$('composer').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = $('input').value.trim(); if (!text) return;
  $('input').value = ''; send(text);
});
$('input').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); $('composer').requestSubmit(); }
  if (event.key === 'Escape' && api) api.hideWindow();
});
$('newChat').onclick = newConversation;
$('toggleHistory').onclick = () => { $('historyPane').hidden = !$('historyPane').hidden; $('settingsPane').hidden = true; renderHistory(); };
$('toggleSettings').onclick = () => { $('settingsPane').hidden = !$('settingsPane').hidden; $('historyPane').hidden = true; };
$('historySearch').addEventListener('input', renderHistory);
$('hide').onclick = () => { if (api) api.hideWindow(); };
$('saveSettings').onclick = async () => {
  settings = { ...settings, endpoint:$('endpoint').value, model:$('model').value, language:$('language').value, theme:$('theme').value, shortcut:$('shortcut').value };
  if (api) {
    const result = await api.saveSettings(settings);
    if (!result.ok) { $('settingsStatus').textContent = result.errors.join(' '); return; }
    settings = result.settings;
    const key = $('apiKey').value.trim();
    if (key) { const kr = await api.setApiKey(key); hasKey = kr.hasKey; $('apiKey').value = ''; $('apiKey').placeholder = kr.maskedKey; }
  }
  applyLanguage(); $('settingsStatus').textContent = t('saved');
};
$('clearKey').onclick = async () => { if (api) { await api.clearApiKey(); hasKey = false; $('apiKey').placeholder = '••••'; } };
(async function init() {
  if (api) {
    const state = await api.getState();
    settings = state.settings; history = state.history || []; hasKey = state.hasKey;
    if (state.maskedKey) $('apiKey').placeholder = state.maskedKey;
  } else { $('notice').hidden = false; $('notice').textContent = STRINGS.en.demoNotice; }
  $('endpoint').value = settings.endpoint; $('model').value = settings.model;
  $('language').value = settings.language; $('theme').value = settings.theme; $('shortcut').value = settings.shortcut;
  applyLanguage(); newConversation(); renderHistory(); $('input').focus();
})();
