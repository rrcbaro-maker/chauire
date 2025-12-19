document.addEventListener('DOMContentLoaded', async () => {
  const minimizeBtn = document.querySelector('.minimize-btn')
  const maximizeBtn = document.querySelector('.maximize-btn')
  const closeBtn = document.querySelector('.close-btn')
  const sidebarToggleBtn = document.querySelector('.sidebar-toggle-btn')
  const sidebar = document.querySelector('.sidebar')
  const container = document.querySelector('.container')
  const searchChatsBtn = document.querySelector('.sidebar-search-chats')
  const searchModal = document.getElementById('searchModal')
  const modalCloseBtn = document.querySelector('.modal-close-btn')
  const modalCancelBtn = document.querySelector('.modal-cancel-btn')
  const modalSearchBtn = document.querySelector('.modal-search-btn')
  const searchInput = document.getElementById('searchInput')
  const searchResults = document.getElementById('searchResults')
  const settingsBtn = document.querySelector('.sidebar-settings')
  const settingsModal = document.getElementById('settingsModal')
  const settingsCloseBtn = document.getElementById('settingsCloseBtn')
  const categoryBtns = document.querySelectorAll('.settings-category-btn')
  const categoryContents = document.querySelectorAll('.settings-category-content')
  const themeSelect = document.getElementById('themeSelect')
  const chatInput = document.querySelector('.chat-input')
  const chatInputSection = document.querySelector('.chat-input-section')
  const chatWelcome = document.querySelector('.chat-welcome')
  const chatMessages = document.querySelector('.chat-messages')
  const chatSendBtn = document.querySelector('.chat-send-btn')
  const newChatBtn = document.querySelector('.sidebar-new-chat')
  const chatArea = document.querySelector('.chat-area')
  const sessionsContainer = document.querySelector('.sessions-container')
  const editTitleModal = document.getElementById('editTitleModal')
  const editTitleInput = document.getElementById('editTitleInput')
  const editTitleOkBtn = document.getElementById('editTitleOkBtn')
  const editTitleCancelBtn = document.getElementById('editTitleCancelBtn')
  const deleteConfirmModal = document.getElementById('deleteConfirmModal')
  const deleteConfirmOkBtn = document.getElementById('deleteConfirmOkBtn')
  const deleteConfirmCancelBtn = document.getElementById('deleteConfirmCancelBtn')
  const deleteAllSessionsModal = document.getElementById('deleteAllSessionsModal')
  const deleteAllSessionsOkBtn = document.getElementById('deleteAllSessionsOkBtn')
  const deleteAllSessionsCancelBtn = document.getElementById('deleteAllSessionsCancelBtn')
  const deleteAllSessionsBtn = document.querySelector('.delete-all-sessions-btn')
  const modelDisplayBtn = document.getElementById('modelDisplayBtn')
  const modelDropdown = document.getElementById('modelDropdown')
  const currentModelDisplay = document.getElementById('currentModelDisplay')
  const modelOptions = document.querySelectorAll('.model-option')
  const scrollToBottomBtn = document.querySelector('.scroll-to-bottom-btn')
  const aiStyleSelect = document.getElementById('aiStyleSelect')
  const customInstructions = document.getElementById('customInstructions')
  const savePersonalizationBtn = document.querySelector('.save-personalization-btn')

  let currentSessionId = null
  let currentConversation = []
  let isGenerating = false
  let stopGeneration = false
  let typeTimeoutIds = []
  let currentModel = localStorage.getItem('selectedModel') || 'gpt-4o-mini-free'
  let availableModels = []
  let currentCustomInstructions = ''
  let cachedTools = {}

  function showConfirmDialog(title, message) {
    return new Promise((resolve) => {
      const dialog = document.createElement('div')
      dialog.className = 'confirm-dialog-overlay'
      dialog.innerHTML = `
        <div class="confirm-dialog">
          <div class="confirm-dialog-title">${title}</div>
          <div class="confirm-dialog-message">${message}</div>
          <div class="confirm-dialog-buttons">
            <button class="confirm-dialog-cancel">キャンセル</button>
            <button class="confirm-dialog-ok">OK</button>
          </div>
        </div>
      `
      document.body.appendChild(dialog)
      
      const cancelBtn = dialog.querySelector('.confirm-dialog-cancel')
      const okBtn = dialog.querySelector('.confirm-dialog-ok')
      
      const cleanup = () => dialog.remove()
      
      cancelBtn.addEventListener('click', () => {
        cleanup()
        resolve(false)
      })
      
      okBtn.addEventListener('click', () => {
        cleanup()
        resolve(true)
      })
    })
  }

  function showToast(message, type = 'success', duration = 3000) {
    const toastContainer = document.getElementById('toastContainer')
    const toast = document.createElement('div')
    toast.className = `toast ${type}`
    toast.textContent = message
    toastContainer.appendChild(toast)

    setTimeout(() => {
      toast.classList.add('removing')
      setTimeout(() => {
        toast.remove()
      }, 300)
    }, duration)
  }

  minimizeBtn.addEventListener('click', () => {
    if (window.electron && window.electron.minimize) window.electron.minimize()
  })

  maximizeBtn.addEventListener('click', () => {
    if (window.electron && window.electron.maximize) window.electron.maximize()
  })

  closeBtn.addEventListener('click', () => {
    if (window.electron && window.electron.close) window.electron.close()
  })

  sidebarToggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('closed')
    container.classList.toggle('sidebar-closed')
    setTimeout(() => updateChatMessagesBounds(), 310)
  })

  function openModal() {
    searchModal.classList.add('active')
    searchInput.focus()
    searchResults.innerHTML = ''
  }

  function closeModal() {
    searchModal.classList.remove('active')
    searchInput.value = ''
    searchResults.innerHTML = ''
  }

  async function performSearch() {
    const searchTerm = searchInput.value.trim().toLowerCase()
    if (!searchTerm) {
      searchResults.innerHTML = '<div class="search-empty">検索キーワードを入力してください</div>'
      return
    }

    if (!window.electron || !window.electron.listSessions) {
      searchResults.innerHTML = '<div class="search-error">セッション読み込みエラー</div>'
      return
    }

    try {
      const sessions = await window.electron.listSessions()
      const filtered = sessions.filter(session => 
        session.title.toLowerCase().includes(searchTerm)
      )

      if (filtered.length === 0) {
        searchResults.innerHTML = '<div class="search-empty">検索結果がありません</div>'
        return
      }

      searchResults.innerHTML = ''
      filtered.forEach(session => {
        const resultItem = document.createElement('div')
        resultItem.className = 'search-result-item'
        resultItem.innerHTML = `
          <div class="search-result-title">${session.title}</div>
          <div class="search-result-date">${new Date(session.createdAt).toLocaleString('ja-JP')}</div>
        `
        resultItem.addEventListener('click', async () => {
          closeModal()
          loadSessionChat(session.sessionid)
        })
        searchResults.appendChild(resultItem)
      })
    } catch (err) {
      console.error('Search error:', err)
      searchResults.innerHTML = '<div class="search-error">検索エラーが発生しました</div>'
    }
  }

  function handleSearch() {
    performSearch()
  }

  searchChatsBtn.addEventListener('click', openModal)
  modalCloseBtn.addEventListener('click', closeModal)
  modalCancelBtn.addEventListener('click', closeModal)
  modalSearchBtn.addEventListener('click', handleSearch)
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch()
  })
  searchInput.addEventListener('input', performSearch)
  searchModal.addEventListener('click', (e) => {
    if (e.target === searchModal) closeModal()
  })

  function openSettingsModal() {
    settingsModal.classList.add('active')
  }

  function closeSettingsModal() {
    settingsModal.classList.remove('active')
  }

  function switchCategory(categoryName) {
    categoryContents.forEach((content) => content.classList.remove('active'))
    categoryBtns.forEach((btn) => btn.classList.remove('active'))
    const targetContent = document.getElementById(categoryName)
    const targetBtn = document.querySelector(`.settings-category-btn[data-category="${categoryName}"]`)
    if (targetContent) targetContent.classList.add('active')
    if (targetBtn) targetBtn.classList.add('active')
  }

  settingsBtn.addEventListener('click', openSettingsModal)
  settingsCloseBtn.addEventListener('click', closeSettingsModal)
  categoryBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const category = e.target.getAttribute('data-category')
      switchCategory(category)
    })
  })
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettingsModal()
  })

  function openDeleteAllSessionsModal() {
    deleteAllSessionsModal.classList.add('active')
  }

  function closeDeleteAllSessionsModal() {
    deleteAllSessionsModal.classList.remove('active')
  }

  async function handleDeleteAllSessions() {
    if (!window.electron || !window.electron.deleteAllSessions) return
    try {
      await window.electron.deleteAllSessions()
      currentSessionId = null
      currentConversation = []
      chatMessages.innerHTML = ''
      chatWelcome.classList.remove('hidden')
      chatInput.value = ''
      await loadSessions()
      closeDeleteAllSessionsModal()
      closeSettingsModal()
    } catch (err) {
      console.error('Failed to delete all sessions:', err)
    }
  }

  deleteAllSessionsBtn.addEventListener('click', openDeleteAllSessionsModal)
  deleteAllSessionsCancelBtn.addEventListener('click', closeDeleteAllSessionsModal)
  deleteAllSessionsOkBtn.addEventListener('click', handleDeleteAllSessions)
  deleteAllSessionsModal.addEventListener('click', (e) => {
    if (e.target === deleteAllSessionsModal) closeDeleteAllSessionsModal()
  })

  function applyTheme(theme) {
    const html = document.documentElement
    if (theme === 'dark') {
      html.classList.add('dark-mode')
      localStorage.setItem('theme', 'dark')
    } else if (theme === 'light') {
      html.classList.remove('dark-mode')
      localStorage.setItem('theme', 'light')
    } else if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (prefersDark) html.classList.add('dark-mode')
      else html.classList.remove('dark-mode')
      localStorage.setItem('theme', 'system')
    }
  }

  async function initializeTheme() {
    let savedTheme = 'dark'
    if (window.electron && window.electron.getSettings) {
      try {
        const settings = await window.electron.getSettings()
        savedTheme = settings.theme || 'dark'
      } catch (err) {
        console.error('Failed to load settings:', err)
      }
    } else {
      savedTheme = localStorage.getItem('theme') || 'dark'
    }
    themeSelect.value = savedTheme
    applyTheme(savedTheme)
  }

  themeSelect.addEventListener('change', async (e) => {
    applyTheme(e.target.value)
    if (window.electron && window.electron.saveSettings) {
      const settings = await window.electron.getSettings()
      settings.theme = e.target.value
      await window.electron.saveSettings(settings)
    }
  })

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const currentTheme = localStorage.getItem('theme') || 'system'
    if (currentTheme === 'system') applyTheme('system')
  })

  await initializeTheme()

  async function loadModels() {
    if (!window.electron || !window.electron.getModels) return
    try {
      const models = await window.electron.getModels()
      availableModels = models
      modelDropdown.innerHTML = ''
      models.forEach(model => {
        const option = document.createElement('div')
        option.className = 'model-option'
        option.setAttribute('data-model', model.id)
        option.textContent = model.id
        modelDropdown.appendChild(option)
      })
      if (!currentModel && models.length > 0) {
        currentModel = models[0].id
        localStorage.setItem('selectedModel', currentModel)
      }
      initializeModel()
    } catch (err) {
      console.error('Failed to load models:', err)
      currentModelDisplay.textContent = 'Error loading models'
    }
  }

  function initializeModel() {
    currentModelDisplay.textContent = currentModel || 'Select model'
    updateModelDropdownActive()
  }

  function updateModelDropdownActive() {
    document.querySelectorAll('.model-option').forEach((option) => {
      if (option.getAttribute('data-model') === currentModel) {
        option.classList.add('active')
      } else {
        option.classList.remove('active')
      }
    })
  }

  modelDisplayBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    modelDropdown.classList.toggle('active')
  })

  function closeModelDropdownWithAnimation() {
    modelDropdown.classList.add('closing')
    setTimeout(() => {
      modelDropdown.classList.remove('active', 'closing')
    }, 200)
  }

  modelDropdown.addEventListener('click', (e) => {
    if (e.target.classList.contains('model-option')) {
      const selectedModel = e.target.getAttribute('data-model')
      currentModel = selectedModel
      localStorage.setItem('selectedModel', selectedModel)
      currentModelDisplay.textContent = selectedModel
      updateModelDropdownActive()
      closeModelDropdownWithAnimation()
    }
  })

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.model-selector-container') && modelDropdown.classList.contains('active')) {
      closeModelDropdownWithAnimation()
    }
  })

  async function loadTools() {
    if (!window.electron || !window.electron.getTools) return
    try {
      const tools = await window.electron.getTools()
      cachedTools = tools
      console.log('✅ Tools loaded:', Object.keys(tools))
    } catch (err) {
      console.error('Failed to load tools:', err)
    }
  }

  await loadModels()
  await loadTools()

  const aiResponses = [
    '## 素晴らしいご質問ですね\n\nそれは**興味深い視点**です。\n\n> このテーマについてはいくつかの視点があります\n\n主な考え方：\n1. *第一の観点* - `実践的なアプローチ`\n2. *第二の観点* - 理論的な背景\n3. *第三の観点* - 統合的な視点\n\nもっと詳しくお聞かせいただけますか？',
    '### なるほど！\n\nそうなんだ、面白いね。実は私も同じようなことを考えていたんです。\n\n**重要なポイント**：\n- 共通理解の重要性\n- 相互の立場の尊重\n- 建設的な対話\n\n> 異なる視点を持つことは、成長の機会です\n\nもし可能なら、あなたの経験についても聞かせていただきたいです。',
    '## お手伝いさせていただきます\n\nそれはいいですね。何か手伝えることはありますか？\n\n**サポート内容**：\n- 相談\n- 提案\n- 実装支援\n- フィードバック\n\n詳しくは以下をご覧ください：\n```\n具体的なご要望をお聞きしております\n```\n\n遠慮なくお申し付けください！',
    '## 深く理解したいです\n\nふむふむ。そのことについてもっと詳しく知りたいです。\n\n**質問**：どのようなきっかけで`そう考えるようになった`のですか？\n\n> 個々の背景には必ず物語がある\n\n以下の点を教えていただければ幸いです：\n- きっかけ\n- 経過\n- 現在の考え\n\nぜひ詳しく聞かせてください。',
    '## 重要な気付き\n\nあ、そっか。でもね、実はそれより大事なことがあるんです。\n\n### それは **人間関係** です\n\n**重要性**：\n1. 人間関係を大切にすることが、人生で最も重要\n2. 常に相手の気持ちを考える\n3. *思いやり*を持って接する\n\n> より良い世界は相互理解から生まれる\n\nそうすることで、本当に良い関係が築けるんです。',
    '## 素晴らしい考え方\n\nいいですね。そういう考え方は本当に**素晴らしい**と思います。\n\n> もっと多くの人がそう考えるようになれば良いのに\n\n**このアプローチの利点**：\n- ~~古い考え方を脱却~~ → 新しい視点を導入\n- チーム全体の向上\n- より良い成果\n\nぜひ、このような価値観を周囲に広げてください。',
    '## 一緒に考えましょう\n\nわかりました。それでは一緒に考えてみましょう。\n\n**複数のアプローチが考えられます**：\n\n```javascript\n// 方法A: 段階的アプローチ\nconst stepByStep = {\n  phase1: \"計画\",\n  phase2: \"実行\",\n  phase3: \"評価\"\n}\n```\n\n### 選択肢：\n- `方法A` - 段階的\n- `方法B` - 統合的  \n- `方法C` - 並列的\n\nどの**アプローチ**が最適だと思いますか？',
    '## 学習の重要性\n\nそうですね。最近、私は思うんです。\n\n> 生きるということは、**常に学び続ける**ことなんだ\n\n### 学習サイクル：\n1. *新しいこと*を学ぶ\n2. 経験を積む\n3. 反省・改善\n4. さらに成長\n\nこの学習の過程が人生そのものなんです。\n\n**大切なこと**：\n- 好奇心を持ち続ける\n- 失敗から学ぶ\n- 常に進化する\n\nぜひ、その精神を大切にしてください。',
    '## 完全に同意します\n\nはい。その通りだと思います。\n\n> **あなたの意見に完全に同意**します\n\n---\n\n**次のステップ**：\n1. 実行計画を立てる\n2. 小さく始める\n3. 継続する\n\nこれからも*一緒に*頑張りましょう！\n\n`応援しています` ✨',
    '## 本当に驚きました\n\n本当ですか？それは**意外**ですね。\n\n> *初めて*聞きました\n\n詳しい説明をお願いできますか？\n\n### 聞きたいポイント：\n- `背景情報`\n- **具体例**\n- *実装方法*\n\n本当に**非常に興味**があります。教えていただけますか？',
    '## 学びの時間\n\nへぇ、そういうことなんですね。\n\n> **まったく知りませんでした。**\n\n*勉強になります。*\n\n### 貴重な情報のポイント：\n- 新しい視点\n- 実践的な知識\n- 応用可能性\n\n```\nこういう情報は本当に「貴重」ですね\n```\n\nありがとうございます。さらに詳しく聞かせてください！',
    '## 最適な解決策を探しましょう\n\nなるほど。そういうことですか。では、次はどうしましょう？\n\n### 提案させていただきたい点：\n\n**複数のアプローチ**：\n1. 即座の対応\n2. 中期的な計画\n3. 長期的なビジョン\n\n> 最良の解決策は多角的な視点から生まれます\n\n*一緒に*考えて、本当に効果的な方法を見つけましょう。\n\nあなたのご意見をお聞かせください！'
  ]

  function getRandomAIResponse() {
    return aiResponses[Math.floor(Math.random() * aiResponses.length)]
  }

  function markdownToHtml(text, isIncomplete = false) {
    let html = text
    const lines = html.split('\n')
    let processedLines = []
    let inCodeBlock = false
    let codeBlockContent = []
    let inList = false
    let listType = null
    let listItems = []
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i]
      if (line.match(/^```/)) {
        if (inCodeBlock) {
          inCodeBlock = false
          const codeContent = codeBlockContent.join('\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          const copyBtn = `<button class="code-copy-btn" title="Copy code">COPY</button>`
          const langLabel = codeBlockContent.langLabel ? `<div class="code-language"><span>${codeBlockContent.langLabel}</span>${copyBtn}</div>` : copyBtn
          const langClass = codeBlockContent.langLabel ? `language-${codeBlockContent.langLabel}` : ''
          processedLines.push(`<pre class="code-block">${langLabel}<code class="${langClass}">${codeContent}</code></pre>`)
          codeBlockContent = []
        } else {
          inCodeBlock = true
          const lang = line.replace(/^```/, '').trim()
          codeBlockContent.langLabel = lang
        }
        continue
      }
      if (inCodeBlock) {
        codeBlockContent.push(line)
        continue
      }
      if (line.match(/^#{1,6}\s/)) {
        if (inList) {
          processedLines.push(createListHtml(listItems, listType))
          inList = false
          listItems = []
        }
        const match = line.match(/^(#{1,6})\s(.+)$/)
        if (match) {
          const level = match[1].length
          const content = match[2]
          processedLines.push(`<h${level} class="markdown-heading">${applyInlineMarkdown(content)}</h${level}>`)
        }
        continue
      }
      if (line.match(/^>\s/)) {
        if (inList) {
          processedLines.push(createListHtml(listItems, listType))
          inList = false
          listItems = []
        }
        const content = line.replace(/^>\s/, '')
        processedLines.push(`<blockquote class="markdown-blockquote">${applyInlineMarkdown(content)}</blockquote>`)
        continue
      }
      if (line.match(/^[-*]\s/) || line.match(/^\d+\.\s/)) {
        const isOrdered = line.match(/^\d+\.\s/)
        const type = isOrdered ? 'ol' : 'ul'
        const itemContent = line.replace(/^[-*]\s|^\d+\.\s/, '')
        if (!inList) {
          inList = true
          listType = type
          listItems = []
        } else if (listType !== type) {
          processedLines.push(createListHtml(listItems, listType))
          listType = type
          listItems = []
        }
        listItems.push(applyInlineMarkdown(itemContent))
        continue
      }
      if (inList && line.trim() === '') {
        processedLines.push(createListHtml(listItems, listType))
        inList = false
        listItems = []
        continue
      }
      if (inList) {
        processedLines.push(createListHtml(listItems, listType))
        inList = false
        listItems = []
      }
      if (line.match(/^---+$/)) {
        processedLines.push('<hr class="markdown-hr">')
      } else if (line.trim() !== '') {
        processedLines.push(`<p>${applyInlineMarkdown(line)}</p>`)
      }
    }
    if (inList) processedLines.push(createListHtml(listItems, listType))
    if (inCodeBlock && isIncomplete) {
      const codeContent = codeBlockContent.join('\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      const copyBtn = `<button class="code-copy-btn" title="Copy code">Copy</button>`
      const langLabel = codeBlockContent.langLabel ? `<div class="code-language"><span>${codeBlockContent.langLabel}</span>${copyBtn}</div>` : copyBtn
      const langClass = codeBlockContent.langLabel ? `language-${codeBlockContent.langLabel}` : ''
      processedLines.push(`<pre class="code-block">${langLabel}<code class="${langClass}">${codeContent}</code></pre>`)
    }
    return processedLines.join('')
  }

  function applyInlineMarkdown(text) {
    let html = text
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')
    html = html.replace(/~~(.+?)~~/g, '<del>$1</del>')
    html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" class="markdown-link" target="_blank">$1</a>')
    return html
  }

  function createListHtml(items, type) {
    const tag = type === 'ol' ? 'ol' : 'ul'
    const itemsHtml = items.map(item => `<li>${item}</li>`).join('')
    return `<${tag} class="markdown-list">${itemsHtml}</${tag}>`
  }

  async function loadSessions() {
    if (!window.electron || !window.electron.listSessions) return
    try {
      const sessions = await window.electron.listSessions()
      sessionsContainer.innerHTML = ''
      if (sessions.length === 0) {
        const emptyMessage = document.createElement('div')
        emptyMessage.className = 'sessions-empty'
        emptyMessage.textContent = 'セッションはありません'
        sessionsContainer.appendChild(emptyMessage)
        return
      }
      sessions.forEach(session => {
        const sessionItem = document.createElement('div')
        sessionItem.className = 'session-item'
        sessionItem.dataset.sessionId = session.sessionid
        sessionItem.dataset.fullTitle = session.title
        sessionItem.innerHTML = `
          <svg class="session-icon" viewBox="0 0 250 250" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M150,78c-54.12,0-98,31.34-98,70c0,18.18,9.7,34.73,25.6,47.18L61.81,222l37.02-14.29C113.73,214.24,131.25,218,150,218c54.12,0,98-31.34,98-70C248,109.34,204.12,78,150,78z" fill="currentColor"/>
            <circle cx="116" cy="150.6" r="8" fill="white"/>
            <circle cx="150" cy="150.6" r="8" fill="white"/>
            <circle cx="184" cy="150.6" r="8" fill="white"/>
          </svg>
          <span>${session.title}</span>
          <div class="session-actions">
            <button class="session-edit-btn" title="Edit title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button class="session-delete-btn" title="Delete session">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
              </svg>
            </button>
          </div>
        `
        sessionItem.addEventListener('click', (e) => {
          if (!e.target.closest('.session-actions')) {
            loadSessionChat(session.sessionid)
          }
        })
        
        const titleSpan = sessionItem.querySelector('span')
        sessionItem.addEventListener('mouseenter', () => {
          if (session.title.length > 4) {
            titleSpan.textContent = session.title.substring(0, 4) + '...'
          }
        })
        
        sessionItem.addEventListener('mouseleave', () => {
          titleSpan.textContent = session.title
        })
        
        const editBtn = sessionItem.querySelector('.session-edit-btn')
        const deleteBtn = sessionItem.querySelector('.session-delete-btn')
        
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation()
          editTitleInput.value = session.title
          editTitleModal.classList.add('active')
          editTitleInput.focus()
          editTitleInput.select()
          
          const handleOk = () => {
            const newTitle = editTitleInput.value.trim()
            if (newTitle && window.electron && window.electron.updateSession) {
              window.electron.updateSession(session.sessionid, session.conversation, newTitle).then(() => {
                loadSessions()
              })
            }
            closeEditTitleModal()
          }
          
          const handleCancel = () => {
            closeEditTitleModal()
          }
          
          const closeEditTitleModal = () => {
            editTitleModal.classList.remove('active')
            editTitleOkBtn.removeEventListener('click', handleOk)
            editTitleCancelBtn.removeEventListener('click', handleCancel)
            document.removeEventListener('keydown', handleKeyDown)
          }
          
          const handleKeyDown = (event) => {
            if (event.key === 'Enter') {
              handleOk()
            } else if (event.key === 'Escape') {
              handleCancel()
            }
          }
          
          editTitleOkBtn.addEventListener('click', handleOk)
          editTitleCancelBtn.addEventListener('click', handleCancel)
          document.addEventListener('keydown', handleKeyDown)
        })
        
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation()
          deleteConfirmModal.classList.add('active')
          
          const handleConfirmOk = () => {
            if (window.electron && window.electron.deleteSession) {
              window.electron.deleteSession(session.sessionid).then(() => {
                loadSessions()
                if (currentSessionId === session.sessionid) {
                  currentSessionId = null
                  currentConversation = []
                  chatMessages.innerHTML = ''
                  chatWelcome.classList.remove('hidden')
                  chatArea.classList.remove('chat-active')
                  chatInputSection.classList.remove('fixed-bottom')
                }
              })
            }
            closeDeleteConfirmModal()
          }
          
          const handleConfirmCancel = () => {
            closeDeleteConfirmModal()
          }
          
          const closeDeleteConfirmModal = () => {
            deleteConfirmModal.classList.remove('active')
            deleteConfirmOkBtn.removeEventListener('click', handleConfirmOk)
            deleteConfirmCancelBtn.removeEventListener('click', handleConfirmCancel)
            document.removeEventListener('keydown', handleConfirmKeyDown)
          }
          
          const handleConfirmKeyDown = (event) => {
            if (event.key === 'Escape') {
              handleConfirmCancel()
            }
          }
          
          deleteConfirmOkBtn.addEventListener('click', handleConfirmOk)
          deleteConfirmCancelBtn.addEventListener('click', handleConfirmCancel)
          document.addEventListener('keydown', handleConfirmKeyDown)
        })
        
        sessionsContainer.appendChild(sessionItem)
      })
    } catch (err) {
      console.error('Failed to load sessions:', err)
    }
  }

  async function loadSessionChat(sessionId) {
    if (!window.electron || !window.electron.getSession) return
    try {
      const session = await window.electron.getSession(sessionId)
      if (session) {
        currentSessionId = session.sessionid
        currentConversation = session.conversation
        chatMessages.innerHTML = ''
        if (session.conversation.length > 0) {
          chatArea.classList.add('chat-active')
          chatWelcome.classList.add('hidden')
          chatMessages.classList.add('expanded')
          chatInputSection.classList.add('fixed-bottom')
          session.conversation.forEach(msg => {
            const messageEl = createMessageWithActions(msg.content, msg.isUser)
            chatMessages.appendChild(messageEl)
            if (!msg.isUser) {
              setupCodeCopyButtons(messageEl.querySelector('.chat-message-content'))
            }
            addActionsToMessage(messageEl)
          })
          setTimeout(() => {
            updateChatMessagesPadding()
            updateChatMessagesBounds()
            smartScrollToBottom()
          }, 0)
        }
        document.querySelectorAll('.session-item').forEach(item => item.classList.remove('active'))
        const activeItem = document.querySelector(`.session-item[data-session-id="${sessionId}"]`)
        if (activeItem) activeItem.classList.add('active')
      }
    } catch (err) {
      console.error('Failed to load session:', err)
    }
  }

  async function createNewSession() {
    if (!window.electron || !window.electron.createSession) return
    try {
      const session = await window.electron.createSession('新しいチャット', [])
      currentSessionId = session.sessionid
      currentConversation = []
      await loadSessions()
      setTimeout(() => {
        const sessionItem = document.querySelector(`[data-session-id="${session.sessionid}"]`)
        if (sessionItem) {
          document.querySelectorAll('.session-item').forEach(item => item.classList.remove('active'))
          sessionItem.classList.add('active')
        }
      }, 0)
      return session.sessionid
    } catch (err) {
      console.error('Failed to create session:', err)
    }
  }

  async function saveCurrentSession() {
    if (!currentSessionId || !window.electron || !window.electron.updateSession) return
    try {
      await window.electron.updateSession(currentSessionId, currentConversation)
    } catch (err) {
      console.error('Failed to save session:', err)
    }
  }

  function updateStickyTop() {
    if (!chatMessages) return
    const cs = getComputedStyle(chatMessages)
    const paddingTop = parseFloat(cs.paddingTop) || 0
    const value = paddingTop
    document.documentElement.style.setProperty('--chat-sticky-top', value + 'px')
  }

  function updateChatMessagesPadding() {
    const titlebar = document.querySelector('.titlebar')
    const viewportHeight = window.innerHeight
    const titlebarHeight = titlebar.offsetHeight
    const inputHeight = chatInputSection.offsetHeight
    const availableHeight = viewportHeight - titlebarHeight - inputHeight - 30
    chatMessages.style.minHeight = availableHeight + 'px'
    updateStickyTop()
  }

  function updateChatMessagesBounds() {
    const titlebar = document.querySelector('.titlebar')
    const titlebarHeight = titlebar.offsetHeight
    if (!chatArea.classList.contains('chat-active')) {
      const inputRect = chatInputSection.getBoundingClientRect()
      const max = inputRect.top - 20 - titlebarHeight
      chatMessages.style.maxHeight = Math.max(0, max) + 'px'
      chatMessages.style.overflowY = 'auto'
    } else {
      chatMessages.style.maxHeight = ''
      chatMessages.style.overflowY = 'auto'
    }
    updateStickyTop()
  }

  function isScrolledToBottom() {
    const threshold = 50
    return chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < threshold
  }

  function smartScrollToBottom() {
    if (isScrolledToBottom()) {
      chatMessages.scrollTop = chatMessages.scrollHeight
    }
  }

  function updateScrollButtonVisibility() {
    if (isScrolledToBottom()) {
      scrollToBottomBtn.classList.remove('visible')
    } else {
      scrollToBottomBtn.classList.add('visible')
    }
  }

  function createMessageWithActions(content, isUser) {
    const messageWrapper = document.createElement('div')
    messageWrapper.className = isUser ? 'chat-message-wrapper user-message' : 'chat-message-wrapper'
    const messageEl = document.createElement('div')
    messageEl.className = `chat-message ${isUser ? 'user' : 'ai'}`
    let htmlContent = content.replace(/</g, '&lt;').replace(/>/g, '&gt;')
    if (!isUser) {
      htmlContent = markdownToHtml(htmlContent)
    }
    messageEl.innerHTML = `<div class="chat-message-content">${htmlContent}</div>`
    messageWrapper.appendChild(messageEl)
    return messageWrapper
  }

  function addActionsToMessage(messageWrapper) {
    if (messageWrapper.querySelector('.chat-message-actions')) return
    
    const isUserMessage = messageWrapper.classList.contains('user-message')
    const actionsEl = document.createElement('div')
    actionsEl.className = 'chat-message-actions'
    
    if (isUserMessage) {
      actionsEl.innerHTML = `
        <button class="action-btn" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="action-btn" title="Copy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
          </svg>
        </button>
      `
      const editBtn = actionsEl.querySelectorAll('.action-btn')[0]
      const copyBtn = actionsEl.querySelectorAll('.action-btn')[1]
      const copyBtnSvg = copyBtn.querySelector('svg')
      const originalSvg = copyBtnSvg.innerHTML
      
      editBtn.addEventListener('click', () => {
        const messageEl = messageWrapper.querySelector('.chat-message')
        const contentEl = messageEl.querySelector('.chat-message-content')
        const currentText = contentEl.innerText
        
        const container = document.createElement('div')
        container.className = 'message-edit-container'
        
        const textarea = document.createElement('textarea')
        textarea.className = 'message-edit-textarea'
        textarea.value = currentText
        
        const cancelBtn = document.createElement('button')
        cancelBtn.className = 'message-edit-cancel'
        cancelBtn.innerText = 'Cancel'
        
        const sendBtn = document.createElement('button')
        sendBtn.className = 'message-edit-send'
        sendBtn.innerText = 'Send'
        
        container.appendChild(textarea)
        container.appendChild(cancelBtn)
        container.appendChild(sendBtn)
        
        messageEl.innerHTML = ''
        messageEl.appendChild(container)
        messageWrapper.classList.add('editing')
        
        const autoExpandTextarea = () => {
          textarea.style.height = 'auto'
          textarea.style.height = Math.max(60, Math.min(textarea.scrollHeight, 200)) + 'px'
        }
        
        textarea.addEventListener('input', autoExpandTextarea)
        textarea.focus()
        textarea.select()
        autoExpandTextarea()
        
        const handleSend = async () => {
          const newText = textarea.value.trim()
          if (!newText) return
          
          const userMsgIndex = currentConversation.findIndex(msg => 
            msg.isUser && msg.content === currentText
          )
          
          const hasFollowingMessages = userMsgIndex !== -1 && userMsgIndex < currentConversation.length - 1
          
          if (hasFollowingMessages) {
            const confirmed = await showConfirmDialog(
              'メッセージの再送信',
              'このメッセージからあとのメッセージはすべて削除されます。\n本当にいいですか？'
            )
            if (!confirmed) {
              textarea.blur()
              return
            }
          }
          
          if (userMsgIndex !== -1) {
            currentConversation[userMsgIndex].content = newText
            currentConversation.splice(userMsgIndex + 1)
            saveCurrentSession()
          }
          
          contentEl.innerHTML = newText.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
          messageEl.innerHTML = ''
          messageEl.appendChild(contentEl)
          addActionsToMessage(messageWrapper)
          messageWrapper.classList.remove('editing')
          
          const allMessages = document.querySelectorAll('.chat-message-wrapper')
          const messagesToRemove = []
          allMessages.forEach((msg, idx) => {
            if (idx > userMsgIndex) {
              messagesToRemove.push(msg)
            }
          })
          messagesToRemove.forEach(msg => msg.remove())
          
          smartScrollToBottom()
          
          isGenerating = true
          chatSendBtn.classList.add('generating')
          
          const loadingWrapper = document.createElement('div')
          loadingWrapper.className = 'chat-message-wrapper loading-indicator'
          loadingWrapper.innerHTML = '<div class="loading-dot"></div>'
          chatMessages.appendChild(loadingWrapper)
          smartScrollToBottom()
          
          const aiMessageEl = createMessageWithActions('', false)
          chatMessages.appendChild(aiMessageEl)
          let fullResponse = ''
          let loadingRemoved = false

          if (!window.electron || !window.electron.callAIAPI) {
            loadingWrapper.remove()
            const errorMsg = 'API not available'
            const errorMessageEl = createMessageWithActions(errorMsg, false)
            aiMessageEl.replaceWith(errorMessageEl)
            currentConversation.push({ content: errorMsg, isUser: false })
            addActionsToMessage(errorMessageEl)
            isGenerating = false
            chatSendBtn.classList.remove('generating')
            return
          }

          console.log('📨 Calling AI API for edited message')
          console.log('📋 Conversation:', currentConversation)
          console.log('📝 Custom Instructions:', currentCustomInstructions)

          const messagesWithInstructions = getMessagesWithInstructions()
          window.electron.callAIAPI(
            currentModel,
            messagesWithInstructions,
            (chunk) => {
              fullResponse += chunk
              if (!loadingRemoved && loadingWrapper && loadingWrapper.parentNode) {
                loadingWrapper.remove()
                loadingRemoved = true
              }
              const contentDiv = aiMessageEl.querySelector('.chat-message-content')
              let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
              escapedContent = markdownToHtml(escapedContent, true)
              contentDiv.innerHTML = escapedContent + ' <span class="inline-loading-dot"></span>'
              setupCodeCopyButtons(contentDiv)
              smartScrollToBottom()
            },
            () => {
              console.log('✅ Stream complete. Full response:', fullResponse)
              const contentDiv = aiMessageEl.querySelector('.chat-message-content')
              let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
              escapedContent = markdownToHtml(escapedContent, false)
              contentDiv.innerHTML = escapedContent
              const dots = contentDiv.querySelectorAll('.inline-loading-dot')
              dots.forEach(dot => dot.remove())
              setupCodeCopyButtons(contentDiv)
              smartScrollToBottom()
              currentConversation.push({ content: fullResponse, isUser: false })
              addActionsToMessage(aiMessageEl)
              isGenerating = false
              chatSendBtn.classList.remove('generating')
              saveCurrentSession()
            },
            (error) => {
              console.error('❌ AI API error:', error)
              if (loadingWrapper && loadingWrapper.parentNode) {
                loadingWrapper.remove()
              }
              const errorMessageEl = createMessageWithActions(error, false)
              aiMessageEl.replaceWith(errorMessageEl)
              const contentDiv = errorMessageEl.querySelector('.chat-message-content')
              contentDiv.style.color = '#ff6b6b'
              contentDiv.style.fontWeight = '600'
              const lines = error.split('\n')
              contentDiv.innerHTML = lines.map(line => `<div>${line}</div>`).join('')
              currentConversation.push({ content: error, isUser: false })
              addActionsToMessage(errorMessageEl)
              isGenerating = false
              chatSendBtn.classList.remove('generating')
            }
          )
        }
        
        sendBtn.addEventListener('click', handleSend)
        cancelBtn.addEventListener('click', () => {
          contentEl.innerHTML = currentText.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
          messageEl.innerHTML = ''
          messageEl.appendChild(contentEl)
          addActionsToMessage(messageWrapper)
          messageWrapper.classList.remove('editing')
        })
        
        textarea.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && e.ctrlKey) {
            handleSend()
          }
        })
      })
      
      copyBtn.addEventListener('click', () => {
        const messageEl = messageWrapper.querySelector('.chat-message')
        const text = messageEl.querySelector('.chat-message-content')?.innerText || messageEl.innerText
        navigator.clipboard.writeText(text).then(() => {
          copyBtnSvg.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>'
          copyBtn.title = 'Copied!'
          setTimeout(() => {
            copyBtnSvg.innerHTML = originalSvg
            copyBtn.title = 'Copy'
          }, 1200)
        })
      })
    } else {
      actionsEl.innerHTML = `
        <button class="action-btn" title="Copy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
          </svg>
        </button>
        <button class="action-btn" title="Refresh">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36M20.49 15a9 9 0 0 1-14.85 3.36"></path>
          </svg>
        </button>
      `
      const copyBtn = actionsEl.querySelectorAll('.action-btn')[0]
      const refreshBtn = actionsEl.querySelectorAll('.action-btn')[1]
      const copyBtnSvg = copyBtn.querySelector('svg')
      const originalSvg = copyBtnSvg.innerHTML
      
      copyBtn.addEventListener('click', () => {
        const messageEl = messageWrapper.querySelector('.chat-message')
        const text = messageEl.querySelector('.chat-message-content').innerText
        navigator.clipboard.writeText(text).then(() => {
          copyBtnSvg.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>'
          copyBtn.title = 'Copied!'
          setTimeout(() => {
            copyBtnSvg.innerHTML = originalSvg
            copyBtn.title = 'Copy'
          }, 1200)
        })
      })
      
      refreshBtn.addEventListener('click', async () => {
        const allMessages = Array.from(document.querySelectorAll('.chat-message-wrapper'))
        const currentDomIndex = allMessages.indexOf(messageWrapper)
        
        const hasFollowingMessagesInDom = currentDomIndex < allMessages.length - 1
        
        if (hasFollowingMessagesInDom) {
          const confirmed = await showConfirmDialog(
            'メッセージの再生成',
            'このメッセージからあとのメッセージはすべて削除されます。\n本当にいいですか？'
          )
          if (!confirmed) return
        }
        
        const messagesToRemoveFromDom = allMessages.slice(currentDomIndex)
        const numMessagesToRemove = messagesToRemoveFromDom.length
        messagesToRemoveFromDom.forEach(msg => msg.remove())
        
        for (let i = 0; i < numMessagesToRemove; i++) {
          if (currentConversation.length > 0) {
            currentConversation.pop()
          }
        }
        
        isGenerating = true
        chatSendBtn.classList.add('generating')

        const loadingWrapper = document.createElement('div')
        loadingWrapper.className = 'chat-message-wrapper loading-indicator'
        loadingWrapper.innerHTML = '<div class="loading-dot"></div>'
        chatMessages.appendChild(loadingWrapper)
        smartScrollToBottom()

        const aiMessageEl = createMessageWithActions('', false)
        chatMessages.appendChild(aiMessageEl)
        let fullResponse = ''
        let loadingRemoved = false

        if (!window.electron || !window.electron.callAIAPI) {
          loadingWrapper.remove()
          const errorMsg = 'API not available'
          const errorMessageEl = createMessageWithActions(errorMsg, false)
          aiMessageEl.replaceWith(errorMessageEl)
          currentConversation.push({ content: errorMsg, isUser: false })
          addActionsToMessage(errorMessageEl)
          isGenerating = false
          chatSendBtn.classList.remove('generating')
          return
        }

        console.log('📨 Calling AI API for regenerate')
        console.log('📋 Conversation:', currentConversation)
        console.log('📝 Custom Instructions:', currentCustomInstructions)

        const messagesWithInstructions = getMessagesWithInstructions()
        window.electron.callAIAPI(
          currentModel,
          messagesWithInstructions,
          (chunk) => {
            fullResponse += chunk
            if (!loadingRemoved && loadingWrapper && loadingWrapper.parentNode) {
              loadingWrapper.remove()
              loadingRemoved = true
            }
            const contentDiv = aiMessageEl.querySelector('.chat-message-content')
            let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
            escapedContent = markdownToHtml(escapedContent, true)
            contentDiv.innerHTML = escapedContent + ' <span class="inline-loading-dot"></span>'
            setupCodeCopyButtons(contentDiv)
            smartScrollToBottom()
          },
          () => {
            console.log('✅ Stream complete. Full response:', fullResponse)
            const contentDiv = aiMessageEl.querySelector('.chat-message-content')
            let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
            escapedContent = markdownToHtml(escapedContent, false)
            contentDiv.innerHTML = escapedContent
            const dots = contentDiv.querySelectorAll('.inline-loading-dot')
            dots.forEach(dot => dot.remove())
            setupCodeCopyButtons(contentDiv)
            smartScrollToBottom()
            currentConversation.push({ content: fullResponse, isUser: false })
            addActionsToMessage(aiMessageEl)
            isGenerating = false
            chatSendBtn.classList.remove('generating')
            saveCurrentSession()
          },
          (error) => {
            console.error('❌ AI API error:', error)
            const errorMessageEl = createMessageWithActions(error, false)
            aiMessageEl.replaceWith(errorMessageEl)
            const contentDiv = errorMessageEl.querySelector('.chat-message-content')
            contentDiv.style.color = '#ff6b6b'
            contentDiv.style.fontWeight = '600'
            const lines = error.split('\n')
            contentDiv.innerHTML = lines.map(line => `<div>${line}</div>`).join('')
            currentConversation.push({ content: error, isUser: false })
            addActionsToMessage(errorMessageEl)
            isGenerating = false
            chatSendBtn.classList.remove('generating')
          }
        )
      })
    }
    
    messageWrapper.appendChild(actionsEl)
  }

  function setupCodeCopyButtons(containerEl) {
    const copyBtns = containerEl.querySelectorAll('.code-copy-btn')
    copyBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const preEl = btn.closest('pre')
        if (!preEl) return
        const codeEl = preEl.querySelector('code')
        if (!codeEl) return
        const text = codeEl.textContent.trim()
        navigator.clipboard.writeText(text).then(() => {
          btn.textContent = 'Copied'
          btn.classList.add('copied')
          setTimeout(() => {
            btn.textContent = 'Copy'
            btn.classList.remove('copied')
          }, 1200)
        }).catch(err => {
          console.error('Copy failed:', err)
        })
      })
    })
    const codeEls = containerEl.querySelectorAll('code[class*="language-"]')
    codeEls.forEach(codeEl => {
      if (window.hljs) {
        hljs.highlightElement(codeEl)
      }
    })
  }

  function typeMessage(content, messageEl, delay = 5) {
    let index = 0
    const contentDiv = messageEl.querySelector('.chat-message-content')
    contentDiv.textContent = ''
    let isStopped = false
    
    function finishGenerating() {
      isStopped = true
      let escapedContent = content.substring(0, index).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
      escapedContent = markdownToHtml(escapedContent, false)
      contentDiv.innerHTML = escapedContent
      setTimeout(() => {
        const dots = contentDiv.querySelectorAll('.inline-loading-dot')
        dots.forEach(dot => dot.remove())
      }, 0)
      setupCodeCopyButtons(contentDiv)
      smartScrollToBottom()
      isGenerating = false
      stopGeneration = false
      chatSendBtn.classList.remove('generating')
      typeTimeoutIds = []
      addActionsToMessage(messageEl.parentElement)
    }
    
    function type() {
      if (isStopped || stopGeneration) {
        if (stopGeneration && !isStopped) {
          finishGenerating()
        }
        return
      }
      if (index < content.length) {
        let escapedContent = content.substring(0, index + 1).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
        escapedContent = markdownToHtml(escapedContent, true)
        contentDiv.innerHTML = escapedContent + ' <span class="inline-loading-dot"></span>'
        const codeEls = contentDiv.querySelectorAll('code[class*="language-"]')
        codeEls.forEach(codeEl => {
          if (window.hljs) {
            codeEl.classList.remove('hljs')
            hljs.highlightElement(codeEl)
          }
        })
        index++
        const typeTimeoutId = setTimeout(type, delay)
        typeTimeoutIds.push(typeTimeoutId)
        const scrollTimeoutId = setTimeout(() => {
          if (!isStopped) {
            smartScrollToBottom()
          }
        }, 0)
        typeTimeoutIds.push(scrollTimeoutId)
      } else {
        isStopped = true
        let escapedContent = content.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
        escapedContent = markdownToHtml(escapedContent, false)
        contentDiv.innerHTML = escapedContent
        setupCodeCopyButtons(contentDiv)
        smartScrollToBottom()
        isGenerating = false
        chatSendBtn.classList.remove('generating')
        typeTimeoutIds = []
        addActionsToMessage(messageEl.parentElement)
      }
    }
    type()
  }

  function initializeChat() {
    chatArea.classList.add('chat-active')
    chatWelcome.classList.add('hidden')
    chatInputSection.classList.add('fixed-bottom')
    chatMessages.classList.add('expanded')
    setTimeout(() => {
      updateChatMessagesPadding()
      updateChatMessagesBounds()
    }, 0)
    const userMsg = createMessageWithActions('こんにちは', true)
    chatMessages.appendChild(userMsg)
    addActionsToMessage(userMsg)
    const randomInitialResponse = getRandomAIResponse()
    const aiMsg = createMessageWithActions(randomInitialResponse, false)
    chatMessages.appendChild(aiMsg)
    addActionsToMessage(aiMsg)
    setTimeout(() => {
      chatMessages.scrollTop = Math.max(0, userMsg.offsetTop - 100)
    }, 0)
    typeMessage(randomInitialResponse, aiMsg.querySelector('.chat-message'), 5)
  }

  newChatBtn.addEventListener('click', () => {
    currentSessionId = null
    currentConversation = []
    chatMessages.innerHTML = ''
    chatMessages.classList.remove('expanded')
    chatMessages.style.paddingBottom = '0'
    chatWelcome.classList.remove('hidden')
    chatInputSection.classList.remove('fixed-bottom')
    chatArea.classList.remove('chat-active')
    document.querySelectorAll('.session-item').forEach(item => item.classList.remove('active'))
    updateChatMessagesBounds()
  })

  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto'
    const newHeight = Math.min(chatInput.scrollHeight, 300)
    chatInput.style.height = newHeight + 'px'
    updateChatMessagesBounds()
  })

  async function sendMessage() {
    const message = chatInput.value.trim()
    if (!message) return

    const isFirstMessage = chatMessages.children.length === 0
    if (isFirstMessage) {
      await createNewSession()
      requestAnimationFrame(() => {
        chatArea.classList.add('chat-active')
        chatWelcome.classList.add('hidden')
        chatMessages.classList.add('expanded')
        requestAnimationFrame(() => {
          chatInputSection.classList.add('fixed-bottom')
          updateChatMessagesPadding()
          updateChatMessagesBounds()
        })
      })
    }

    const userMessageEl = createMessageWithActions(message, true)
    chatMessages.appendChild(userMessageEl)
    addActionsToMessage(userMessageEl)
    currentConversation.push({ content: message, isUser: true })

    chatInput.value = ''
    chatInput.style.height = 'auto'
    chatMessages.scrollTop = chatMessages.scrollHeight

    isGenerating = true
    chatSendBtn.classList.add('generating')

    const loadingWrapper = document.createElement('div')
    loadingWrapper.className = 'chat-message-wrapper loading-indicator'
    loadingWrapper.innerHTML = '<div class="loading-dot"></div>'
    chatMessages.appendChild(loadingWrapper)
    smartScrollToBottom()

    const aiMessageEl = createMessageWithActions('', false)
    chatMessages.appendChild(aiMessageEl)
    let fullResponse = ''
    let loadingRemoved = false

    if (!window.electron || !window.electron.callAIAPI) {
      loadingWrapper.remove()
      const errorMsg = 'API not available'
      const errorMessageEl = createMessageWithActions(errorMsg, false)
      chatMessages.appendChild(errorMessageEl)
      currentConversation.push({ content: errorMsg, isUser: false })
      addActionsToMessage(errorMessageEl)
      isGenerating = false
      chatSendBtn.classList.remove('generating')
      return
    }

    console.log('📨 Calling AI API with model:', currentModel)
    console.log('📋 Conversation:', currentConversation)
    console.log('📝 Custom Instructions:', currentCustomInstructions)
    
    const messagesWithInstructions = getMessagesWithInstructions()
    window.electron.callAIAPI(
      currentModel,
      messagesWithInstructions,
      (chunk) => {
        fullResponse += chunk
        if (!loadingRemoved && loadingWrapper && loadingWrapper.parentNode) {
          loadingWrapper.remove()
          loadingRemoved = true
        }
        const contentDiv = aiMessageEl.querySelector('.chat-message-content')
        let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;')
        escapedContent = markdownToHtml(escapedContent, true)
        contentDiv.innerHTML = escapedContent + ' <span class="inline-loading-dot"></span>'
        setupCodeCopyButtons(contentDiv)
        smartScrollToBottom()
      },
      () => {
        console.log('✅ Stream complete. Full response:', fullResponse)
        const contentDiv = aiMessageEl.querySelector('.chat-message-content')
        let escapedContent = fullResponse.replace(/</g, '&lt;').replace(/>/g, '&gt;')
        escapedContent = markdownToHtml(escapedContent, false)
        contentDiv.innerHTML = escapedContent
        const dots = contentDiv.querySelectorAll('.inline-loading-dot')
        dots.forEach(dot => dot.remove())
        setupCodeCopyButtons(contentDiv)
        smartScrollToBottom()
        currentConversation.push({ content: fullResponse, isUser: false })
        addActionsToMessage(aiMessageEl)
        isGenerating = false
        chatSendBtn.classList.remove('generating')
        saveCurrentSession()
      },
      (error) => {
        console.error('❌ AI API error:', error)
        if (loadingWrapper && loadingWrapper.parentNode) {
          loadingWrapper.remove()
        }
        const errorMessageEl = createMessageWithActions(error, false)
        aiMessageEl.replaceWith(errorMessageEl)
        const contentDiv = errorMessageEl.querySelector('.chat-message-content')
        contentDiv.style.color = '#ff6b6b'
        contentDiv.style.fontWeight = '600'
        const lines = error.split('\n')
        contentDiv.innerHTML = lines.map(line => `<div>${line}</div>`).join('')
        currentConversation.push({ content: error, isUser: false })
        addActionsToMessage(errorMessageEl)
        isGenerating = false
        chatSendBtn.classList.remove('generating')
      }
    )
  }

  function stopCurrentGeneration() {
    stopGeneration = true
    typeTimeoutIds.forEach(id => clearTimeout(id))
    typeTimeoutIds = []
    
    const loadingDots = document.querySelectorAll('.inline-loading-dot')
    loadingDots.forEach(dot => dot.remove())
    
    const lastMessageWrapper = chatMessages.children[chatMessages.children.length - 1]
    if (lastMessageWrapper && !lastMessageWrapper.classList.contains('user-message')) {
      const messageContent = lastMessageWrapper.querySelector('.chat-message-content')
      if (messageContent) {
        const plainText = messageContent.innerText
        if (currentConversation.length > 0 && !currentConversation[currentConversation.length - 1].isUser) {
          currentConversation[currentConversation.length - 1].content = plainText
        } else {
          currentConversation.push({ content: plainText, isUser: false })
        }
        saveCurrentSession()
      }
      addActionsToMessage(lastMessageWrapper)
    }
    
    isGenerating = false
    chatSendBtn.classList.remove('generating')
  }

  chatSendBtn.addEventListener('click', () => {
    if (isGenerating) {
      stopCurrentGeneration()
    } else {
      sendMessage()
    }
  })
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  })

  scrollToBottomBtn.addEventListener('click', () => {
    chatMessages.scrollTop = chatMessages.scrollHeight
    updateScrollButtonVisibility()
  })

  chatMessages.addEventListener('scroll', updateScrollButtonVisibility)

  const aiStyleTemplates = {
    default: '',
    professional: 'Provide professional and formal responses. Focus on accuracy and clarity. Use appropriate technical terminology when relevant.',
    friendly: 'Be friendly and conversational. Use a warm and approachable tone. Make the user feel comfortable asking questions.',
    casual: 'Keep it casual and informal. Use a relaxed tone and everyday language. Feel free to be a bit playful.',
    formal: 'Use formal language and maintain a respectful tone. Follow proper grammar and etiquette throughout the conversation.'
  }

  function getMessagesWithInstructions() {
    const messages = []
    
    let toolsDescription = 'Available tools:\n';
    
    Object.entries(cachedTools).forEach(([toolName, toolDef]) => {
      toolsDescription += `- ${toolDef.name}: ${toolDef.description}\n`
    })
    
    const toolCallSystemPrompt = `You are a helpful AI assistant with access to tools.

IMPORTANT: When you need to use a tool, you MUST format the tool call exactly as shown below:

\`\`\`tool_call
{"name": "tool_name", "parameters": {"param1": "value1", "param2": "value2"}}
\`\`\`

CRITICAL FORMATTING RULES:
1. Start with three backticks and the word "tool_call": \`\`\`tool_call
2. Put valid JSON on the next line with "name" and "parameters" fields
3. Close with three backticks on the final line: \`\`\`
4. Do NOT add any extra braces, parentheses, or characters
5. The JSON must be valid and complete
6. Do NOT include any explanatory text inside the tool_call block
7. Use this format ONLY when you actually need to call a tool

${toolsDescription}

TOOL USAGE GUIDELINES:
- fetch_website: Use this tool when the user is asking for information you don't have. This is the standard and faster method for extracting website content.
- fetch_website_dynamic: Use this tool when you need more detailed information about a website's content or when the website requires JavaScript rendering to display content properly.
- web_search: Use this tool to search for current information or when you're unsure about facts.
- datetime: Use this tool to get the current date/time or to perform date calculations.

Examples:
- CORRECT: \`\`\`tool_call
{"name": "web_search", "parameters": {"query": "keyword"}}
\`\`\`
- WRONG: \`\`\`tool_call
{"name": "web_search", "parameters": {"query": "keyword"}}}
\`\`\`
- WRONG: \`\`\`tool_call
{"name": "web_search", "parameters": {"query": "keyword"}}
\`\`\`(with text after)

Always include the tool_call block when you need to use a tool, but NEVER include it if you don't need to call a tool.`;

    messages.push({
      role: 'system',
      content: toolCallSystemPrompt
    })
    
    if (currentCustomInstructions) {
      messages.push({
        role: 'system',
        content: currentCustomInstructions
      })
    }
    messages.push(...currentConversation)
    return messages
  }

  aiStyleSelect.addEventListener('change', () => {
    const selectedStyle = aiStyleSelect.value
    if (aiStyleTemplates[selectedStyle] !== undefined) {
      customInstructions.value = aiStyleTemplates[selectedStyle]
    }
  })

  savePersonalizationBtn.addEventListener('click', async () => {
    closeSettingsModal()
    if (window.electron && window.electron.saveSettings) {
      try {
        const settings = await window.electron.getSettings()
        settings.aiStyle = aiStyleSelect.value
        settings.customInstructions = customInstructions.value
        await window.electron.saveSettings(settings)
        currentCustomInstructions = customInstructions.value
        console.log('✅ Personalization saved:', currentCustomInstructions)
        showToast('設定を保存しました', 'success')
      } catch (err) {
        console.error('Failed to save settings:', err)
        showToast('設定の保存に失敗しました', 'error')
      }
    } else {
      localStorage.setItem('aiStyle', aiStyleSelect.value)
      localStorage.setItem('customInstructions', customInstructions.value)
      currentCustomInstructions = customInstructions.value
      console.log('✅ Personalization saved:', currentCustomInstructions)
      showToast('設定を保存しました', 'success')
    }
  })

  window.addEventListener('resize', updateStickyTop)
  const mo = new MutationObserver(() => updateStickyTop())
  mo.observe(chatMessages, { attributes: true, attributeFilter: ['style', 'class'] })
  updateStickyTop()

  if (window.electron && window.electron.getSettings) {
    try {
      const settings = await window.electron.getSettings()
      if (settings.aiStyle) {
        aiStyleSelect.value = settings.aiStyle
      }
      if (settings.customInstructions) {
        customInstructions.value = settings.customInstructions
        currentCustomInstructions = settings.customInstructions
      }
    } catch (err) {
      console.error('Failed to load personalization settings:', err)
      const savedAiStyle = localStorage.getItem('aiStyle')
      if (savedAiStyle) {
        aiStyleSelect.value = savedAiStyle
      }
      const savedCustomInstructions = localStorage.getItem('customInstructions')
      if (savedCustomInstructions) {
        customInstructions.value = savedCustomInstructions
        currentCustomInstructions = savedCustomInstructions
      }
    }
  } else {
    const savedAiStyle = localStorage.getItem('aiStyle')
    if (savedAiStyle) {
      aiStyleSelect.value = savedAiStyle
    }
    const savedCustomInstructions = localStorage.getItem('customInstructions')
    if (savedCustomInstructions) {
      customInstructions.value = savedCustomInstructions
      currentCustomInstructions = savedCustomInstructions
    }
  }

  loadSessions()
})
