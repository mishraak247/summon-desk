'use strict';
const { app, BrowserWindow, globalShortcut, ipcMain, safeStorage, Tray, Menu, nativeImage, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { validateSettings, DEFAULT_SETTINGS } = require('./lib/settings');
const { sanitizeHistory, pruneHistory } = require('./lib/history');
const { buildChatRequest, parseChatResponse, maskKey } = require('./lib/provider');

let win = null;
let tray = null;
let state = { settings: { ...DEFAULT_SETTINGS }, history: [], keyCipher: '', keyPlain: '' };

function storePath() { return path.join(app.getPath('userData'), 'summon-desk.json'); }
function loadState() {
  try {
    const raw = JSON.parse(fs.readFileSync(storePath(), 'utf8'));
    const checked = validateSettings(raw.settings || {});
    state.settings = checked.settings;
    state.history = sanitizeHistory(raw.history, state.settings.maxHistoryConversations);
    state.keyCipher = typeof raw.keyCipher === 'string' ? raw.keyCipher : '';
    state.keyPlain = typeof raw.keyPlain === 'string' ? raw.keyPlain : '';
  } catch { /* first run */ }
}
function saveState() {
  fs.mkdirSync(path.dirname(storePath()), { recursive: true });
  fs.writeFileSync(storePath(), JSON.stringify(state, null, 2), { mode: 0o600 });
}
function readKey() {
  if (state.keyCipher && safeStorage.isEncryptionAvailable()) {
    try { return safeStorage.decryptString(Buffer.from(state.keyCipher, 'base64')); } catch { return ''; }
  }
  return state.keyPlain || '';
}
function publicState() {
  const key = readKey();
  return { settings: state.settings, history: state.history, hasKey: Boolean(key), maskedKey: maskKey(key),
    keyStorage: state.keyCipher ? 'os-encrypted' : (state.keyPlain ? 'plain-local' : 'none') };
}
function toggleWindow() {
  if (!win) return createWindow();
  if (win.isVisible()) win.hide();
  else { positionWindow(); win.show(); win.focus(); }
}
function positionWindow() {
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const { x, y, width, height } = display.workArea;
  const [w, h] = win.getSize();
  win.setPosition(Math.round(x + (width - w) / 2), Math.round(y + Math.max(24, (height - h) / 3)));
}
function createWindow() {
  win = new BrowserWindow({
    width: 440, height: 660, minWidth: 360, minHeight: 480,
    frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true,
    show: false, resizable: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.on('blur', () => { if (state.settings.hideOnBlur && win && win.isVisible()) win.hide(); });
  win.on('closed', () => { win = null; });
  positionWindow();
  win.show();
}
function registerShortcut() {
  globalShortcut.unregisterAll();
  try { return globalShortcut.register(state.settings.shortcut, toggleWindow); }
  catch { return false; }
}
function createTray() {
  try {
    const icon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAO0lEQVR42mP8z8DwHwwMjAxsDAwMf4b/MeQZGBgYGBgYGJgYGBkYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgAA4oBAQp0h0hAAAAAElFTkSuQmCC');
    tray = new Tray(icon);
    tray.setToolTip('SummonDesk');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Show / hide', click: toggleWindow },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() },
    ]));
    tray.on('click', toggleWindow);
  } catch { tray = null; }
}
ipcMain.handle('state:get', () => publicState());
ipcMain.handle('settings:save', (_event, input) => {
  const checked = validateSettings(input || {});
  if (!checked.ok) return { ok: false, errors: checked.errors };
  state.settings = checked.settings;
  state.history = pruneHistory(state.history, state.settings.maxHistoryConversations);
  saveState();
  const shortcutOk = registerShortcut();
  return { ok: true, shortcutOk, ...publicState() };
});
ipcMain.handle('key:set', (_event, key) => {
  const value = String(key || '').trim();
  if (!value) return { ok: false, errors: ['API key is empty'] };
  if (safeStorage.isEncryptionAvailable()) {
    state.keyCipher = safeStorage.encryptString(value).toString('base64');
    state.keyPlain = '';
  } else { state.keyPlain = value; state.keyCipher = ''; }
  saveState();
  return { ok: true, ...publicState() };
});
ipcMain.handle('key:clear', () => { state.keyCipher = ''; state.keyPlain = ''; saveState(); return { ok: true, ...publicState() }; });
ipcMain.handle('history:save', (_event, history) => {
  state.history = sanitizeHistory(history, state.settings.maxHistoryConversations);
  saveState();
  return { ok: true, history: state.history };
});
ipcMain.handle('chat:send', async (_event, messages) => {
  const key = readKey();
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)/.test(state.settings.endpoint);
  if (!key && !isLocal) return { ok: false, error: 'NO_KEY' };
  let request;
  try {
    request = buildChatRequest({ endpoint: state.settings.endpoint, model: state.settings.model,
      temperature: state.settings.temperature, systemPrompt: state.settings.systemPrompt, messages });
  } catch (error) { return { ok: false, error: error.message }; }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(request.url, {
      method: 'POST', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify(request.body),
    });
    if (!response.ok) return { ok: false, error: `Provider error ${response.status}` };
    return { ok: true, text: parseChatResponse(await response.json()) };
  } catch (error) {
    return { ok: false, error: error.name === 'AbortError' ? 'Request timed out' : 'Network error — check endpoint and connection' };
  } finally { clearTimeout(timer); }
});
ipcMain.handle('window:hide', () => { if (win) win.hide(); return true; });

app.whenReady().then(() => {
  loadState();
  createWindow();
  createTray();
  registerShortcut();
  app.on('activate', () => { if (!win) createWindow(); else toggleWindow(); });
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', (event) => event.preventDefault());
