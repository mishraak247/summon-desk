'use strict';
const TEMPLATES = Object.freeze([
  { id: 'summarize', name: { en: 'Summarize', hi: 'सारांश', mr: 'सारांश' }, prompt: 'Summarize the following clearly in {{language}}:\n\n{{input}}' },
  { id: 'rewrite', name: { en: 'Rewrite', hi: 'फिर से लिखें', mr: 'पुन्हा लिहा' }, prompt: 'Rewrite the following in a clear, professional tone in {{language}}:\n\n{{input}}' },
  { id: 'explain', name: { en: 'Explain simply', hi: 'सरल समझाएं', mr: 'सोप्या भाषेत समजावा' }, prompt: 'Explain the following simply, step by step, in {{language}}:\n\n{{input}}' },
  { id: 'translate', name: { en: 'Translate', hi: 'अनुवाद', mr: 'भाषांतर' }, prompt: 'Translate the following into {{language}}. Keep names and numbers unchanged:\n\n{{input}}' },
  { id: 'code-review', name: { en: 'Code review', hi: 'कोड समीक्षा', mr: 'कोड तपासणी' }, prompt: 'Review this code for bugs, security, and clarity. Answer in {{language}}:\n\n{{input}}' },
]);
const LANGUAGE_NAMES = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
function renderTemplate(template, vars = {}) {
  const prompt = typeof template === 'string' ? template : template && template.prompt;
  if (!prompt) throw new Error('Template prompt is missing');
  const values = { language: LANGUAGE_NAMES[vars.language] || vars.language || 'English', input: vars.input };
  return prompt.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (values[key] === undefined || values[key] === null || String(values[key]).trim() === '') throw new Error(`Missing template variable: ${key}`);
    return String(values[key]);
  });
}
function getTemplate(id) { return TEMPLATES.find((t) => t.id === id) || null; }
module.exports = { TEMPLATES, LANGUAGE_NAMES, renderTemplate, getTemplate };
