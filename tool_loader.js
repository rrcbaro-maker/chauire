const fs = require('fs');
const path = require('path');
const os = require('os');

const settingsDir = path.join(os.homedir(), 'AppData', 'Roaming', 'chatssessions', 'settings');
const toolsJsonPath = path.join(settingsDir, 'tools.json');

function ensureSettingsDir() {
  if (!fs.existsSync(settingsDir)) {
    fs.mkdirSync(settingsDir, { recursive: true });
  }
}

function getToolsDefinition() {
  return {
    fetch_website: {
      name: 'fetch_website',
      description: 'Webサイトのコンテンツを高速に取得します。静的なHTMLページの取得に最適です。',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'コンテンツ取得対象のURL（必須、例: https://example.com）'
          },
          maxContentLength: {
            type: 'number',
            description: '本文テキストの最大取得文字数（デフォルト: 5000）'
          }
        },
        required: ['url']
      }
    },
    fetch_website_dynamic: {
      name: 'fetch_website_dynamic',
      description: 'PlaywrightCrawlerを使ってWebサイトの内容を取得します。JavaScriptが実行されるページや複雑なレイアウトに対応しています。',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'スクレイピング対象のURL（必須、例: https://example.com）'
          },
          maxDepth: {
            type: 'number',
            description: 'リンク巡回の最大深さ（デフォルト: 0）'
          },
          domainOnly: {
            type: 'boolean',
            description: 'trueなら同一ドメイン内のみ巡回（デフォルト: true）'
          },
          timeout: {
            type: 'number',
            description: 'ページ読込のタイムアウト秒（デフォルト: 10）'
          },
          maxContentLength: {
            type: 'number',
            description: '本文テキストの最大取得文字数（デフォルト: 2000）'
          }
        },
        required: ['url']
      }
    },
    web_search: {
      name: 'web_search',
      description: '指定されたキーワードでWeb検索を実行し、結果の要約を返します。',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: '検索キーワードまたは質問（必須）'
          },
          limit: {
            type: 'number',
            description: '返却する検索結果の数（デフォルト: 5、最大10）'
          }
        },
        required: ['query']
      }
    },
    datetime: {
      name: 'datetime',
      description: '現在の日時を取得するか、日付計算を行います。',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['now', 'addDays', 'startOfDay', 'endOfDay'],
            description: 'now: 現在時刻、addDays: 日付計算（デフォルト: now）'
          },
          days: {
            type: 'number',
            description: '加算/減算する日数（addDays使用時のみ必須）'
          },
          format: {
            type: 'string',
            description: '返却する日時フォーマット（例: YYYY-MM-DD HH:mm:ss）'
          }
        },
        required: []
      }
    },
    execute_code: {
      name: 'execute_code',
      description: 'JavaScriptのコードを実行して結果を返します。',
      parameters: {
        type: 'object',
        properties: {
          code: {
            type: 'string',
            description: '実行するJavaScriptコード（必須）'
          },
          timeout: {
            type: 'number',
            description: '実行タイムアウト(ms、デフォルト5000)'
          }
        },
        required: ['code']
      }
    }
  };
}

function initializeToolsJson() {
  ensureSettingsDir();

  if (!fs.existsSync(toolsJsonPath)) {
    const toolsDefinition = getToolsDefinition();
    fs.writeFileSync(toolsJsonPath, JSON.stringify(toolsDefinition, null, 2), 'utf-8');
    console.log(`✅ tools.json created at ${toolsJsonPath}`);
  }

  return getToolsDefinition();
}

function getAvailableTools() {
  const toolsDef = getToolsDefinition();
  return Object.keys(toolsDef);
}

function getTool(toolName) {
  const toolsDef = getToolsDefinition();
  return toolsDef[toolName] || null;
}

module.exports = {
  initializeToolsJson,
  getToolsDefinition,
  getAvailableTools,
  getTool,
  toolsJsonPath,
  settingsDir
};
