'use strict';
globalThis.FourSeasons ??= {};

// where the extension can run: claude.ai is always on, the others only after you allow them
// newChatPath matches pages that start a chat, chatPath matches pages with an existing one
FourSeasons.sites = [
  {
    id: 'claude',
    name: 'Claude',
    hosts: ['claude.ai'],
    alwaysOn: true,
    newChatPath: /^\/((new|code)\/?)?$/,
    chatPath: /^\/(chat\/|code\/session_)[^/]+/,
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    hosts: ['chatgpt.com'],
    newChatPath: /^\/$/,
    chatPath: /^\/(g\/[^/]+\/)?c\/[^/]+/,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    hosts: ['gemini.google.com'],
    newChatPath: /^(\/u\/\d+)?\/app\/?$/,
    chatPath: /^(\/u\/\d+)?\/(app|gem)\/[^/]+/,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    hosts: ['chat.deepseek.com'],
    newChatPath: /^\/(a\/chat\/?)?$/,
    chatPath: /^\/a\/chat\/s\/[^/]+/,
  },
  {
    id: 'copilot',
    name: 'Microsoft Copilot',
    note: 'work and personal',
    hosts: ['copilot.cloud.microsoft', 'copilot.com', 'copilot.microsoft.com'],
    newChatPath: /^\/(home|chat)?\/?$/,
    chatPath: /^\/(chats\/|chat\/(?!all\/?$))[^/]+/,
  },
].map((site) => ({ ...site, origins: site.hosts.map((host) => `https://${host}/*`) }));
