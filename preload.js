const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  platform: process.platform,
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close: () => ipcRenderer.invoke('window-close'),
  createSession: (title, conversation) => ipcRenderer.invoke('create-session', title, conversation),
  updateSession: (sessionId, conversation, title) => ipcRenderer.invoke('update-session', sessionId, conversation, title),
  listSessions: () => ipcRenderer.invoke('list-sessions'),
  getSession: (sessionId) => ipcRenderer.invoke('get-session', sessionId),
  deleteSession: (sessionId) => ipcRenderer.invoke('delete-session', sessionId),
  deleteAllSessions: () => ipcRenderer.invoke('delete-all-sessions'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  getModels: () => ipcRenderer.invoke('get-models'),
  getTools: () => ipcRenderer.invoke('get-tools'),
  callAIAPI: (model, messages, onChunk, onComplete, onError) => {
    const chunkListener = (event, chunk) => {
      onChunk(chunk);
    };
    const completeListener = () => {
      ipcRenderer.off('ai-stream-chunk', chunkListener);
      ipcRenderer.off('ai-stream-complete', completeListener);
      ipcRenderer.off('ai-stream-error', errorListener);
      onComplete();
    };
    const errorListener = (event, error) => {
      ipcRenderer.off('ai-stream-chunk', chunkListener);
      ipcRenderer.off('ai-stream-complete', completeListener);
      ipcRenderer.off('ai-stream-error', errorListener);
      onError(error);
    };
    ipcRenderer.on('ai-stream-chunk', chunkListener);
    ipcRenderer.on('ai-stream-complete', completeListener);
    ipcRenderer.on('ai-stream-error', errorListener);
    ipcRenderer.send('call-ai-api', model, messages);
  },
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', callback);
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', callback);
  },
  applyUpdate: () => ipcRenderer.invoke('apply-update')
});
