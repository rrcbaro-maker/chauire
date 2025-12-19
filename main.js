const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');
const { autoUpdater } = require('electron-updater');
const toolLoader = require('./tool_loader');
const toolsImpl = require('./tools_impl');

app.commandLine.appendSwitch('log-level', '3');

let mainWindow;

const sessionsDir = path.join(os.homedir(), 'AppData', 'Roaming', 'chatssessions');
const settingsDir = path.join(sessionsDir, 'settings');
const settingsFile = path.join(settingsDir, 'settings.json');

function ensureSessionsDir() {
  if (!fs.existsSync(sessionsDir)) {
    fs.mkdirSync(sessionsDir, { recursive: true });
  }
}

function ensureSettingsDir() {
  if (!fs.existsSync(settingsDir)) {
    fs.mkdirSync(settingsDir, { recursive: true });
  }
}

function getSettings() {
  ensureSettingsDir();
  if (fs.existsSync(settingsFile)) {
    const content = fs.readFileSync(settingsFile, 'utf-8');
    return JSON.parse(content);
  }
  return {
    theme: 'dark',
    aiStyle: 'default',
    customInstructions: ''
  };
}

function saveSettings(settings) {
  ensureSettingsDir();
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
}

function generateRandomId() {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

function createSession(title, conversation) {
  ensureSessionsDir();
  const sessionId = generateRandomId();
  const sessionFile = path.join(sessionsDir, `sessions_${sessionId}.json`);
  const sessionData = {
    sessionid: sessionId,
    title: title || '新しいチャット',
    conversation: conversation || [],
    createdAt: new Date().toISOString()
  };
  fs.writeFileSync(sessionFile, JSON.stringify(sessionData, null, 2));
  return sessionData;
}

function updateSession(sessionId, conversation, title) {
  ensureSessionsDir();
  const sessionFile = path.join(sessionsDir, `sessions_${sessionId}.json`);
  if (fs.existsSync(sessionFile)) {
    const sessionData = JSON.parse(fs.readFileSync(sessionFile, 'utf-8'));
    sessionData.conversation = conversation;
    if (title !== undefined) {
      sessionData.title = title;
    }
    fs.writeFileSync(sessionFile, JSON.stringify(sessionData, null, 2));
    return sessionData;
  }
  return null;
}

function listSessions() {
  ensureSessionsDir();
  const files = fs.readdirSync(sessionsDir);
  const sessions = files
    .filter(file => file.startsWith('sessions_') && file.endsWith('.json'))
    .map(file => {
      const content = fs.readFileSync(path.join(sessionsDir, file), 'utf-8');
      return JSON.parse(content);
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return sessions;
}

function getSession(sessionId) {
  ensureSessionsDir();
  const sessionFile = path.join(sessionsDir, `sessions_${sessionId}.json`);
  if (fs.existsSync(sessionFile)) {
    const content = fs.readFileSync(sessionFile, 'utf-8');
    return JSON.parse(content);
  }
  return null;
}

function deleteSession(sessionId) {
  ensureSessionsDir();
  const sessionFile = path.join(sessionsDir, `sessions_${sessionId}.json`);
  if (fs.existsSync(sessionFile)) {
    fs.unlinkSync(sessionFile);
    return true;
  }
  return false;
}

function deleteAllSessions() {
  ensureSessionsDir();
  const files = fs.readdirSync(sessionsDir);
  const sessionFiles = files.filter(file => file.startsWith('sessions_') && file.endsWith('.json'));
  sessionFiles.forEach(file => {
    fs.unlinkSync(path.join(sessionsDir, file));
  });
  return true;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1200,
    minHeight: 800,
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile('index.html');
}

function setupAutoUpdater() {
  autoUpdater.checkForUpdatesAndNotify();
  
  autoUpdater.on('update-available', () => {
    if (mainWindow) {
      mainWindow.webContents.send('update-available');
    }
  });
  
  autoUpdater.on('update-downloaded', () => {
    if (mainWindow) {
      mainWindow.webContents.send('update-downloaded');
    }
  });
  
  autoUpdater.on('error', (err) => {
    console.log('Update error:', err);
  });
}

app.on('ready', () => {
  toolLoader.initializeToolsJson();
  createWindow();
  setupAutoUpdater();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

ipcMain.handle('window-minimize', () => {
  mainWindow.minimize();
});

ipcMain.handle('window-maximize', () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle('window-close', () => {
  mainWindow.close();
});

ipcMain.handle('create-session', (event, title, conversation) => {
  return createSession(title, conversation);
});

ipcMain.handle('update-session', (event, sessionId, conversation, title) => {
  return updateSession(sessionId, conversation, title);
});

ipcMain.handle('list-sessions', () => {
  return listSessions();
});

ipcMain.handle('get-session', (event, sessionId) => {
  return getSession(sessionId);
});

ipcMain.handle('delete-session', (event, sessionId) => {
  return deleteSession(sessionId);
});

ipcMain.handle('delete-all-sessions', () => {
  return deleteAllSessions();
});

ipcMain.handle('get-settings', () => {
  return getSettings();
});

ipcMain.handle('save-settings', (event, settings) => {
  saveSettings(settings);
  return settings;
});

ipcMain.handle('apply-update', () => {
  autoUpdater.quitAndInstall();
});

function fetchModels() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.voids.top',
      port: 443,
      path: '/v1/models',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.data || []);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

function callAIAPI(model, messages) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model: model,
      messages: messages,
      stream: true
    });

    const options = {
      hostname: 'api.voids.top',
      port: 443,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = https.request(options, (res) => {
      let fullData = '';
      res.on('data', chunk => {
        fullData += chunk;
        resolve(chunk.toString());
      });
      res.on('end', () => {
        resolve(null);
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

ipcMain.handle('get-models', async () => {
  try {
    const models = await fetchModels();
    return models;
  } catch (error) {
    console.error('Failed to fetch models:', error);
    return [];
  }
});

ipcMain.handle('get-tools', async () => {
  try {
    const tools = toolLoader.getToolsDefinition();
    return tools;
  } catch (error) {
    console.error('Failed to get tools:', error);
    return {};
  }
});

async function processAIResponse(event, model, messages, skipComplete = false, skipStream = false) {
  try {
    const formattedMessages = messages.map(msg => {
      let role;
      if (msg.role) {
        role = msg.role;
      } else if (typeof msg.isUser === 'boolean') {
        role = msg.isUser ? 'user' : 'assistant';
      } else {
        role = 'user';
      }
      
      return {
        role: role,
        content: msg.content || msg
      };
    });

    const payload = JSON.stringify({
      model: model,
      messages: formattedMessages,
      stream: true
    });

    const options = {
      hostname: 'api.voids.top',
      port: 443,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    let buffer = '';
    let chunkCount = 0;
    let fullContent = '';

    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        if (res.statusCode !== 200) {
          console.error('❌ API returned error status:', res.statusCode);
          let errorData = '';
          res.on('data', chunk => {
            errorData += chunk.toString();
          });
          res.on('end', () => {
            console.error('Error response:', errorData);
            const errorMsg = `APIエラー\nエラーコード: ${res.statusCode}`;
            reject(new Error(errorMsg));
          });
          return;
        }

        res.on('data', chunk => {
          chunkCount++;
          const chunkStr = chunk.toString();

          buffer += chunkStr;
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          lines.forEach(line => {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                if (!skipComplete) {
                  event.reply('ai-stream-complete');
                }
              } else if (data) {
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content || '';
                  if (content) {
                    fullContent += content;
                    if (!skipStream) {
                      event.reply('ai-stream-chunk', content);
                    }
                  }
                } catch (e) {
                  console.error('❌ Parse error:', e);
                }
              }
            }
          });
        });

        res.on('end', () => {
          if (buffer) {
            if (buffer.startsWith('data: ')) {
              const data = buffer.slice(6);
              if (data !== '[DONE]' && data) {
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content || '';
                  if (content) {
                    fullContent += content;
                    if (!skipStream) {
                      event.reply('ai-stream-chunk', content);
                    }
                  }
                } catch (e) {
                  console.error('❌ Parse error on final buffer:', e);
                }
              }
            }
          }
          resolve(fullContent);
        });
      });

      req.on('error', (error) => {
        console.error('❌ API request error:', error);
        reject(error);
      });

      req.write(payload);
      req.end();
    });
  } catch (error) {
    throw error;
  }
}

ipcMain.on('call-ai-api', async (event, model, messages) => {
  try {
    const response = await processAIResponse(event, model, messages, true, true);

    console.log('📋 Full response:', response);
    console.log('📊 Response length:', response.length);

    const toolRegex = /```tool_call\s*\n([\s\S]*?)\n```/g;
    let match;
    const toolCalls = [];

    while ((match = toolRegex.exec(response)) !== null) {
      console.log('🔍 Raw match found:', match[0]);
      try {
        const jsonStr = match[1].trim();
        console.log('📝 JSON string to parse:', jsonStr);
        const toolData = JSON.parse(jsonStr);
        console.log('🔍 Tool call detected:', toolData);

        if (toolData.name && typeof toolData.name === 'string' && 
            toolData.parameters && typeof toolData.parameters === 'object') {
          toolCalls.push({
            name: toolData.name,
            parameters: toolData.parameters,
            fullMatch: match[0]
          });
          console.log(`✅ Valid tool call: ${toolData.name}`);
        } else {
          console.warn('⚠️ Tool call missing required fields:', toolData);
        }
      } catch (parseError) {
        console.error('❌ Failed to parse tool call JSON:', parseError.message);
      }
    }

    if (toolCalls.length === 0) {
      console.warn('⚠️ No tool calls detected in response');
    }

    if (toolCalls.length > 0) {
      const updatedMessages = messages.map(msg => {
        if (!msg.role && msg.isUser !== undefined) {
          return {
            ...msg,
            role: msg.isUser ? 'user' : 'assistant'
          };
        }
        return msg;
      });

      updatedMessages.push({
        role: 'assistant',
        content: response
      });

      let accumulatedResults = '';
      for (let i = 0; i < toolCalls.length; i++) {
        const toolCall = toolCalls[i];
        try {
          console.log(`🔧 Executing tool (${i + 1}/${toolCalls.length}): ${toolCall.name}`);
          const toolResult = await toolsImpl.executeTool(toolCall.name, toolCall.parameters);
          console.log(`✅ Tool result for ${toolCall.name}:`, toolResult);
          accumulatedResults += `Tool: ${toolCall.name}\nResult:\n${toolResult}\n\n`;
        } catch (execError) {
          console.error(`❌ Tool execution failed: ${toolCall.name}`, execError);
          accumulatedResults += `Tool: ${toolCall.name}\nError: ${execError.message}\n\n`;
        }
      }

      updatedMessages.push({
        role: 'user',
        content: `[Tool execution results]\n\n${accumulatedResults}`
      });

      await processAIResponse(event, model, updatedMessages, false);
    } else {
      event.reply('ai-stream-chunk', response);
      event.reply('ai-stream-complete');
    }
  } catch (error) {
    console.error('❌ API error:', error);
    const errorMsg = `APIエラー\nエラーメッセージ: ${error.message}`;
    event.reply('ai-stream-error', errorMsg);
  }
});
