// Where the extension can run. claude.ai is always on; the others only after you allow them.
// fresh: pages that start a new chat. chat: pages with an existing chat.
globalThis.FourSeasonsSites = [
  { id: 'claude', name: 'Claude', hosts: ['claude.ai'], always: true, fresh: /^\/(new\/?)?$/, chat: /^\/chat\/[^/]+/ },
  { id: 'chatgpt', name: 'ChatGPT', hosts: ['chatgpt.com'], fresh: /^\/$/, chat: /^\/(g\/[^/]+\/)?c\/[^/]+/ },
  { id: 'gemini', name: 'Gemini', hosts: ['gemini.google.com'], fresh: /^(\/u\/\d+)?\/app\/?$/, chat: /^(\/u\/\d+)?\/(app|gem)\/[^/]+/ },
  { id: 'deepseek', name: 'DeepSeek', hosts: ['chat.deepseek.com'], fresh: /^\/(a\/chat\/?)?$/, chat: /^\/a\/chat\/s\/[^/]+/ },
  { id: 'copilot', name: 'Microsoft Copilot', note: 'work and personal', hosts: ['copilot.cloud.microsoft', 'copilot.com', 'copilot.microsoft.com'], fresh: /^\/(home|chat)?\/?$/, chat: /^\/(chats\/|chat\/(?!all\/?$))[^/]+/ },
].map((s) => ({ ...s, origins: s.hosts.map((h) => `https://${h}/*`) }));
