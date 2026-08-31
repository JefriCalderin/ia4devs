document.addEventListener('DOMContentLoaded', () => {
  // Current language state (Default: 'en')
  let currentLang = 'en';

  // DOM Elements
  const inquirySection = document.getElementById('inquirySection');
  const chatSection = document.getElementById('chatSection');
  const langToggleBtn = document.getElementById('langToggleBtn');
  const langText = document.getElementById('langText');

  const inquiryForm = document.getElementById('inquiryForm');
  const queryInput = document.getElementById('queryInput');
  const studentNameInput = document.getElementById('studentName');
  const topicFilter = document.getElementById('topicFilter');
  const submitBtn = document.getElementById('submitBtn');
  const clearBtn = document.getElementById('clearBtn');
  const newChatBtn = document.getElementById('newChatBtn');

  const chatStream = document.getElementById('chatStream');
  const chatFollowupForm = document.getElementById('chatFollowupForm');
  const chatFollowupInput = document.getElementById('chatFollowupInput');
  const chatSendBtn = document.getElementById('chatSendBtn');

  const metricsToggleBtn = document.getElementById('metricsToggleBtn');
  const metricsDrawer = document.getElementById('metricsDrawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');

  // Metric elements
  const metricTotalQueries = document.getElementById('metricTotalQueries');
  const metricEscalationRate = document.getElementById('metricEscalationRate');
  const metricTotalCost = document.getElementById('metricTotalCost');
  const metricCacheHits = document.getElementById('metricCacheHits');
  const metricTotalTokens = document.getElementById('metricTotalTokens');
  const metricSavedTokens = document.getElementById('metricSavedTokens');
  const metricHitRate = document.getElementById('metricHitRate');
  const metricAvgLatency = document.getElementById('metricAvgLatency');

  // Conversation state
  let conversationHistory = [];
  let isSessionEnded = false;

  // Language Dictionary
  const i18n = {
    en: {
      toggleBtnLabel: 'Español',
      brandTitle: 'Riwi Global <span>Languages</span>',
      brandSubtitle: 'RAG Virtual Assistant + Google AI Studio (Gemini)',
      ragStatus: 'RAG Active',
      metricsBtn: 'Metrics',
      inquiryTitle: 'Inquiry Reception',
      inquirySubtitle: 'Ask about schedules, COP pricing, learning modes, CEFR levels, and certifications.',
      quickLabel: '<i class="fa-solid fa-bolt"></i> Popular queries:',
      nameLabel: '<i class="fa-regular fa-user"></i> Your Name <span class="required">*</span>',
      namePlaceholder: 'E.g., Camilo Martínez',
      topicLabel: '<i class="fa-solid fa-tag"></i> Topic of Interest',
      queryLabel: '<i class="fa-solid fa-pen-to-square"></i> Your Inquiry or Question <span class="required">*</span>',
      queryPlaceholder: 'Type your question here, e.g., What are your weekend schedules and COP prices?',
      clearBtnText: 'Clear',
      submitBtnText: 'Submit Query & Start Chat',
      loaderText: 'Querying RAG...',
      chatHeaderTitle: 'Live Chat with Sofía',
      chatHeaderSubtitle: 'Virtual Advisor • Riwi Global Language Academy',
      newChatBtnText: 'New Chat',
      chatFollowupPlaceholder: 'Ask Sofía a follow-up question...',
      sendBtnText: 'Send',
      optAll: 'Any topic / General',
      optHorarios: 'Schedules & Duration',
      optPrecios: 'Prices, Discounts & Payments',
      optNiveles: 'CEFR Levels (A1 to C2)',
      optCert: 'IELTS / TOEFL / Cambridge',
      optMod: 'On-Campus & Online Modes',
      // Drawer labels
      drawerTitle: 'Performance & Usage Metrics',
      drawerSubtitle: 'Real-time system telemetry and token consumption',
      labelTotalQueries: 'Total Queries',
      labelEscalationRate: 'Escalation Rate',
      labelTotalCost: 'Est. Cost (USD)',
      labelCacheHits: 'Cache Hits',
      titleTokenUsage: 'Token Consumption & Cache',
      labelTotalTokens: 'Total Tokens',
      labelSavedTokens: 'Saved Tokens (Cache)',
      labelHitRate: 'Cache Hit Rate',
      labelAvgLatency: 'Avg. Latency',
      // Dynamic strings
      sourcesTitle: 'Consulted Sources',
      noSourcesText: 'No direct document chunks were required.',
      escalationTitle: 'Case Escalated to Human Advisor',
      sessionEndTitle: 'CHAT SESSION ENDED',
      escalationReasonDefault: 'Personalized admissions support required.',
      ticketLabel: 'Ticket #',
      escalateOptBtn: '¿Deseas solicitar un asesor humano? / Request human advisor',
      sessionEndedAlert: 'The session has ended. Click "New Chat" to start a new conversation.'
    },
    es: {
      toggleBtnLabel: 'English',
      brandTitle: 'Riwi Global <span>Idiomas</span>',
      brandSubtitle: 'Asistente Virtual RAG + Google AI Studio (Gemini)',
      ragStatus: 'RAG Activo',
      metricsBtn: 'Métricas',
      inquiryTitle: 'Recepción de Consultas',
      inquirySubtitle: 'Pregunta sobre horarios, precios en COP, modalidades, niveles MCER y certificaciones.',
      quickLabel: '<i class="fa-solid fa-bolt"></i> Consultas frecuentes:',
      nameLabel: '<i class="fa-regular fa-user"></i> Tu Nombre <span class="required">*</span>',
      namePlaceholder: 'Ej: Camilo Martínez',
      topicLabel: '<i class="fa-solid fa-tag"></i> Tema de Interés',
      queryLabel: '<i class="fa-solid fa-pen-to-square"></i> Tu Consulta o Pregunta <span class="required">*</span>',
      queryPlaceholder: 'Escribe aquí tu duda, por ejemplo: ¿Cuáles son los precios y horarios de fin de semana?',
      clearBtnText: 'Limpiar',
      submitBtnText: 'Enviar Consulta e Iniciar Chat',
      loaderText: 'Consultando RAG...',
      chatHeaderTitle: 'Chat en Vivo con Sofía',
      chatHeaderSubtitle: 'Asesora Virtual • Academia de Idiomas Riwi Global',
      newChatBtnText: 'Nuevo Chat',
      chatFollowupPlaceholder: 'Hazle otra pregunta a Sofía...',
      sendBtnText: 'Enviar',
      optAll: 'Cualquier tema / General',
      optHorarios: 'Horarios y Duración',
      optPrecios: 'Precios, Descuentos y Pagos',
      optNiveles: 'Niveles MCER (A1 a C2)',
      optCert: 'IELTS / TOEFL / Cambridge',
      optMod: 'Sedes Presenciales y Virtual',
      // Drawer labels
      drawerTitle: 'Métricas de Rendimiento y Uso',
      drawerSubtitle: 'Telemetría del sistema en tiempo real y consumo de tokens',
      labelTotalQueries: 'Consultas Totales',
      labelEscalationRate: 'Tasa de Escalamiento',
      labelTotalCost: 'Costo Est. (USD)',
      labelCacheHits: 'Hits de Caché',
      titleTokenUsage: 'Consumo de Tokens y Caché',
      labelTotalTokens: 'Tokens Totales',
      labelSavedTokens: 'Tokens Ahorrados (Caché)',
      labelHitRate: 'Tasa de Acierto Caché',
      labelAvgLatency: 'Latencia Promedio',
      // Dynamic strings
      sourcesTitle: 'Fuentes Consultadas',
      noSourcesText: 'No se requirieron fragmentos directos.',
      escalationTitle: 'Caso Escalado a Asesor Humano',
      sessionEndTitle: 'FIN DE LA SESIÓN DE CHAT',
      escalationReasonDefault: 'Atención personalizada de admisiones requerida.',
      ticketLabel: 'Ticket #',
      escalateOptBtn: '¿Deseas solicitar un asesor humano?',
      sessionEndedAlert: 'La sesión ha finalizado. Haz clic en "Nuevo Chat" para continuar.'
    }
  };

  function applyLanguage(lang) {
    currentLang = lang;
    const t = i18n[lang];

    if (langText) langText.textContent = t.toggleBtnLabel;

    // Header
    const brandTitle = document.getElementById('brandTitle');
    const brandSubtitle = document.getElementById('brandSubtitle');
    const ragStatusText = document.getElementById('ragStatusText');
    const metricsBtnLabel = document.getElementById('metricsBtnLabel');

    if (brandTitle) brandTitle.innerHTML = t.brandTitle;
    if (brandSubtitle) brandSubtitle.textContent = t.brandSubtitle;
    if (ragStatusText) ragStatusText.textContent = t.ragStatus;
    if (metricsBtnLabel) metricsBtnLabel.textContent = t.metricsBtn;

    // Form
    const inquiryTitle = document.getElementById('inquiryTitle');
    const inquirySubtitle = document.getElementById('inquirySubtitle');
    const quickLabel = document.getElementById('quickLabel');
    const nameLabel = document.getElementById('nameLabel');
    const nameInput = document.getElementById('studentName');
    const topicLabel = document.getElementById('topicLabel');
    const queryLabel = document.getElementById('queryLabel');
    const queryInput = document.getElementById('queryInput');
    const clearBtnText = document.getElementById('clearBtnText');
    const submitBtnText = document.getElementById('submitBtnText');
    const loaderText = document.getElementById('loaderText');

    if (inquiryTitle) inquiryTitle.textContent = t.inquiryTitle;
    if (inquirySubtitle) inquirySubtitle.textContent = t.inquirySubtitle;
    if (quickLabel) quickLabel.innerHTML = t.quickLabel;
    if (nameLabel) nameLabel.innerHTML = t.nameLabel;
    if (nameInput) nameInput.placeholder = t.namePlaceholder;
    if (topicLabel) topicLabel.innerHTML = t.topicLabel;
    if (queryLabel) queryLabel.innerHTML = t.queryLabel;
    if (queryInput) queryInput.placeholder = t.queryPlaceholder;
    if (clearBtnText) clearBtnText.textContent = t.clearBtnText;
    if (submitBtnText) submitBtnText.textContent = t.submitBtnText;
    if (loaderText) loaderText.textContent = t.loaderText;

    // Select options
    const optAll = document.getElementById('optAll');
    const optHorarios = document.getElementById('optHorarios');
    const optPrecios = document.getElementById('optPrecios');
    const optNiveles = document.getElementById('optNiveles');
    const optCert = document.getElementById('optCert');
    const optMod = document.getElementById('optMod');

    if (optAll) optAll.textContent = t.optAll;
    if (optHorarios) optHorarios.textContent = t.optHorarios;
    if (optPrecios) optPrecios.textContent = t.optPrecios;
    if (optNiveles) optNiveles.textContent = t.optNiveles;
    if (optCert) optCert.textContent = t.optCert;
    if (optMod) optMod.textContent = t.optMod;

    // Chat Header
    const chatHeaderTitle = document.getElementById('chatHeaderTitle');
    const chatHeaderSubtitle = document.getElementById('chatHeaderSubtitle');
    const newChatBtnText = document.getElementById('newChatBtnText');
    const chatFollowupInput = document.getElementById('chatFollowupInput');
    const sendBtnText = document.getElementById('sendBtnText');

    if (chatHeaderTitle) chatHeaderTitle.textContent = t.chatHeaderTitle;
    if (chatHeaderSubtitle) chatHeaderSubtitle.textContent = t.chatHeaderSubtitle;
    if (newChatBtnText) newChatBtnText.textContent = t.newChatBtnText;
    if (chatFollowupInput) chatFollowupInput.placeholder = t.chatFollowupPlaceholder;
    if (sendBtnText) sendBtnText.textContent = t.sendBtnText;

    // Quick Prompts Chips text update
    const chips = document.querySelectorAll('.chip');
    chips.forEach(chip => {
      const textSpan = chip.querySelector('.chip-text');
      if (textSpan) {
        const queryAttr = chip.getAttribute(`data-query-${lang}`);
        if (queryAttr && lang === 'en') {
          if (chip.classList.contains('chip-warning')) textSpan.textContent = 'Test Human Escalation';
          else if (queryAttr.includes('schedules')) textSpan.textContent = 'Weekend Schedules';
          else if (queryAttr.includes('prices')) textSpan.textContent = 'COP Prices & Discounts';
          else if (queryAttr.includes('IELTS')) textSpan.textContent = 'TOEFL / IELTS Certifications';
          else if (queryAttr.includes('campuses')) textSpan.textContent = 'Campuses & Modes';
        } else if (lang === 'es') {
          if (chip.classList.contains('chip-warning')) textSpan.textContent = 'Prueba Escalamiento Humano';
          else if (queryAttr.includes('horarios')) textSpan.textContent = 'Horarios Fin de Semana';
          else if (queryAttr.includes('cuesta')) textSpan.textContent = 'Precios y Descuentos COP';
          else if (queryAttr.includes('IELTS')) textSpan.textContent = 'Certificaciones TOEFL/IELTS';
          else if (queryAttr.includes('sedes')) textSpan.textContent = 'Sedes y Modalidades';
        }
      }
    });

    // Drawer labels
    const drawerTitle = document.getElementById('drawerTitle');
    const drawerSubtitle = document.getElementById('drawerSubtitle');
    const labelTotalQueries = document.getElementById('labelTotalQueries');
    const labelEscalationRate = document.getElementById('labelEscalationRate');
    const labelTotalCost = document.getElementById('labelTotalCost');
    const labelCacheHits = document.getElementById('labelCacheHits');
    const titleTokenUsage = document.getElementById('titleTokenUsage');
    const labelTotalTokens = document.getElementById('labelTotalTokens');
    const labelSavedTokens = document.getElementById('labelSavedTokens');
    const labelHitRate = document.getElementById('labelHitRate');
    const labelAvgLatency = document.getElementById('labelAvgLatency');

    if (drawerTitle) drawerTitle.textContent = t.drawerTitle;
    if (drawerSubtitle) drawerSubtitle.textContent = t.drawerSubtitle;
    if (labelTotalQueries) labelTotalQueries.textContent = t.labelTotalQueries;
    if (labelEscalationRate) labelEscalationRate.textContent = t.labelEscalationRate;
    if (labelTotalCost) labelTotalCost.textContent = t.labelTotalCost;
    if (labelCacheHits) labelCacheHits.textContent = t.labelCacheHits;
    if (titleTokenUsage) titleTokenUsage.textContent = t.titleTokenUsage;
    if (labelTotalTokens) labelTotalTokens.textContent = t.labelTotalTokens;
    if (labelSavedTokens) labelSavedTokens.textContent = t.labelSavedTokens;
    if (labelHitRate) labelHitRate.textContent = t.labelHitRate;
    if (labelAvgLatency) labelAvgLatency.textContent = t.labelAvgLatency;
  }

  // Toggle Language Handler
  if (langToggleBtn) {
    langToggleBtn.addEventListener('click', () => {
      const nextLang = currentLang === 'en' ? 'es' : 'en';
      applyLanguage(nextLang);
    });
  }

  // Initialize with default language (English)
  applyLanguage('en');

  // Global safe resetChat function
  async function resetChat() {
    conversationHistory = [];
    isSessionEnded = false;
    chatStream.innerHTML = '';

    // Toggle Sections: Hide Chat, Show Initial Form & Show Language Toggle Button
    chatSection.classList.add('hidden');
    inquirySection.classList.remove('hidden');
    if (langToggleBtn) {
      langToggleBtn.style.display = 'inline-flex';
    }

    // Ensure chat input bar is visible for future chats
    if (chatFollowupForm) {
      chatFollowupForm.classList.remove('hidden');
    }

    // Re-enable form controls
    queryInput.disabled = false;
    submitBtn.disabled = false;
    chatFollowupInput.disabled = false;
    chatSendBtn.disabled = false;

    queryInput.value = '';
    chatFollowupInput.value = '';

    if (studentNameInput.value.trim()) {
      queryInput.focus();
    } else {
      studentNameInput.focus();
    }
  }

  // Expose globally for inline onclick attributes
  window.resetChat = resetChat;

  // Attach New Chat button listener
  if (newChatBtn) {
    newChatBtn.addEventListener('click', resetChat);
  }

  // Quick Prompts Chips Listener
  const chips = document.querySelectorAll('.chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const queryAttr = chip.getAttribute(`data-query-${currentLang}`) || chip.getAttribute('data-query-es');
      queryInput.value = queryAttr;
      if (!studentNameInput.value.trim()) {
        studentNameInput.focus();
      } else {
        queryInput.focus();
        handleInitialSubmit();
      }
    });
  });

  // Clear Input
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      queryInput.value = '';
      queryInput.focus();
    });
  }

  // Metrics Drawer Toggle
  function openDrawer() {
    metricsDrawer.classList.add('open');
    drawerOverlay.classList.remove('hidden');
    fetchMetrics();
  }

  function closeDrawer() {
    metricsDrawer.classList.remove('open');
    drawerOverlay.classList.add('hidden');
  }

  metricsToggleBtn.addEventListener('click', openDrawer);
  closeDrawerBtn.addEventListener('click', closeDrawer);
  drawerOverlay.addEventListener('click', closeDrawer);

  // Form Handlers
  inquiryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleInitialSubmit();
  });

  chatFollowupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleChatFollowupSubmit();
  });

  // Enter Key Handler for Chat Input
  chatFollowupInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatFollowupSubmit();
    }
  });

  function handleInitialSubmit() {
    const userName = studentNameInput.value.trim();
    if (!userName) {
      studentNameInput.focus();
      studentNameInput.style.borderColor = 'var(--danger)';
      setTimeout(() => studentNameInput.style.borderColor = '', 2000);
      return;
    }

    const query = queryInput.value.trim();
    if (!query) {
      queryInput.focus();
      return;
    }

    // Switch view: Hide Initial Form & Hide Language Selector during active chat
    inquirySection.classList.add('hidden');
    chatSection.classList.remove('hidden');
    if (langToggleBtn) {
      langToggleBtn.style.display = 'none';
    }
    if (chatFollowupForm) {
      chatFollowupForm.classList.remove('hidden');
    }

    sendQueryToBackend(query, userName);
  }

  function handleChatFollowupSubmit() {
    const t = i18n[currentLang];
    if (isSessionEnded) {
      alert(t.sessionEndedAlert);
      return;
    }

    const userName = studentNameInput.value.trim() || 'Student';
    const query = chatFollowupInput.value.trim();
    if (!query) return;

    chatFollowupInput.value = '';
    sendQueryToBackend(query, userName);
  }

  async function sendQueryToBackend(query, userName) {
    // 1. Append User Bubble
    appendUserBubble(userName, query);
    scrollToBottom();

    // 2. Append Typing Indicator
    const typingElem = appendTypingIndicator();
    scrollToBottom();

    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          history: conversationHistory,
          studentName: userName,
          lang: currentLang
        })
      });

      const data = await response.json();

      // Remove typing indicator
      if (typingElem) typingElem.remove();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'An error occurred while querying the assistant.');
      }

      // Update history
      conversationHistory.push({ role: 'user', content: query });
      conversationHistory.push({ role: 'assistant', content: data.answer });

      // 3. Append Assistant Bubble
      appendAssistantBubble(data);

      if (data.escalate_to_human) {
        isSessionEnded = true;
        chatFollowupInput.disabled = true;
        chatSendBtn.disabled = true;
        if (chatFollowupForm) {
          chatFollowupForm.classList.add('hidden');
        }
      }

      scrollToBottom();
      fetchMetrics();
    } catch (err) {
      if (typingElem) typingElem.remove();
      console.error('Fetch error:', err);
      appendErrorBubble(err.message);
      scrollToBottom();
    } finally {
      setLoading(false);
    }
  }

  window.requestHumanEscalation = function() {
    const userName = studentNameInput.value.trim() || 'Student';
    const reqText = currentLang === 'en' 
      ? 'I want to speak directly with a human admissions advisor' 
      : 'Quiero hablar directamente con un asesor humano de admisiones';
    sendQueryToBackend(reqText, userName);
  };

  function appendUserBubble(userName, text) {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const div = document.createElement('div');
    div.className = 'chat-msg msg-user';
    div.innerHTML = `
      <div class="msg-avatar"><i class="fa-solid fa-user"></i></div>
      <div class="msg-bubble">
        <div class="msg-author-bar">
          <span class="msg-author-name">${escapeHtml(userName)}</span>
          <span>${timeStr}</span>
        </div>
        <div class="msg-text">${escapeHtml(text)}</div>
      </div>
    `;
    chatStream.appendChild(div);
  }

  function appendAssistantBubble(data) {
    const t = i18n[currentLang];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const div = document.createElement('div');
    div.className = 'chat-msg msg-assistant';

    const markdownText = window.marked ? window.marked.parse(data.answer) : escapeHtml(data.answer);

    const isEscalated = data.escalate_to_human;
    const ticketId = `TICK-${Math.floor(1000 + Math.random() * 9000)}`;

    const usage = data.usage || { total_tokens: 0, prompt_tokens: 0, completion_tokens: 0 };
    const promptTok = usage.prompt_tokens || 0;
    const compTok = usage.completion_tokens || 0;
    const totalTok = usage.total_tokens || (promptTok + compTok);
    const latency = data.latencyMs || 0;

    const sourcesCount = (data.sources && data.sources.length) || 0;

    const topicMap = {
      en: {
        precios: 'Prices & Fees',
        prices: 'Prices & Fees',
        horarios: 'Schedules',
        schedules: 'Schedules',
        niveles: 'CEFR Levels',
        levels: 'CEFR Levels',
        certificaciones: 'Certifications',
        certifications: 'Certifications',
        modalidades: 'Learning Modes',
        modes: 'Learning Modes',
        saludo: 'Greeting',
        greeting: 'Greeting',
        aclaracion: 'Clarification',
        clarification: 'Clarification',
        fuera_de_alcance: 'Out of Scope',
        out_of_scope: 'Out of Scope',
        atencion_humana: 'Human Advisor',
        human_advisor: 'Human Advisor',
        general: 'General'
      },
      es: {
        precios: 'Precios y Tarifas',
        prices: 'Precios y Tarifas',
        horarios: 'Horarios',
        schedules: 'Horarios',
        niveles: 'Niveles MCER',
        levels: 'Niveles MCER',
        certificaciones: 'Certificaciones',
        certifications: 'Certificaciones',
        modalidades: 'Modalidades',
        modes: 'Modalidades',
        saludo: 'Saludo',
        greeting: 'Saludo',
        aclaracion: 'Aclaración',
        clarification: 'Aclaración',
        fuera_de_alcance: 'Fuera de Alcance',
        out_of_scope: 'Fuera de Alcance',
        atencion_humana: 'Atención Humana',
        human_advisor: 'Atención Humana',
        general: 'General'
      }
    };

    const rawTopic = (data.topic || 'general').toLowerCase();
    const topicTagLabel = topicMap[currentLang]?.[rawTopic] || capitalize(data.topic || 'General');

    const sourcesHtml = `
      <details class="sources-details">
        <summary class="details-summary-bar">
          <span><i class="fa-solid fa-book-bookmark"></i> ${t.sourcesTitle} (${sourcesCount})</span>
          <span class="tokens-badge"><i class="fa-solid fa-layer-group"></i> ${totalTok} tokens (${promptTok} in / ${compTok} out)</span>
          <span class="latency-badge"><i class="fa-solid fa-clock"></i> ${latency} ms</span>
        </summary>
        ${sourcesCount > 0 ? `
          <div class="sources-list" style="margin-top:8px">
            ${data.sources.map(s => `
              <div class="source-item">
                <div class="source-item-header">
                  <span><i class="fa-regular fa-file-lines"></i> ${escapeHtml(s.document)}</span>
                  <span class="source-score">${(s.score * 100).toFixed(0)}%</span>
                </div>
                <div class="source-preview">"${escapeHtml(s.preview || '')}"</div>
              </div>
            `).join('')}
          </div>
        ` : `<div style="margin-top:6px; color:var(--text-muted); font-style:italic;">${t.noSourcesText}</div>`}
      </details>
    `;

    const escalationAlertHtml = isEscalated ? `
      <div class="alert-box alert-escalation">
        <div class="alert-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <div class="alert-content">
          <div class="session-end-title"><i class="fa-solid fa-flag-checkered"></i> ${t.sessionEndTitle}</div>
          <h4>${t.escalationTitle}</h4>
          <p>${escapeHtml(data.escalation_reason || t.escalationReasonDefault)}</p>
          <div class="ticket-badge">${t.ticketLabel}${ticketId}</div>
          <br>
          <button class="btn-new-chat-in-chat" onclick="resetChat()">
            <i class="fa-solid fa-rotate-left"></i> ${t.newChatBtnText}
          </button>
        </div>
      </div>
    ` : '';

    const escalateOptionBtnHtml = (!isEscalated && (data.topic === 'aclaracion' || data.topic === 'clarification')) ? `
      <button class="btn-escalate-opt" onclick="requestHumanEscalation()">
        <i class="fa-solid fa-headset"></i> ${t.escalateOptBtn}
      </button>
    ` : '';

    div.innerHTML = `
      <div class="msg-avatar avatar-ai"><img src="sofia.png" alt="Sofía" class="avatar-sofia-img"></div>
      <div class="msg-bubble">
        <div class="msg-author-bar">
          <span class="msg-author-name">Sofía (${currentLang === 'en' ? 'Virtual Advisor' : 'Asesora Virtual'})</span>
          <span>${timeStr}</span>
        </div>
        <div class="response-meta-bar" style="margin-bottom:4px">
          <span class="tag tag-topic"><i class="fa-solid fa-tag"></i> ${topicTagLabel}</span>
          ${data.cached ? `<span class="tag tag-cache"><i class="fa-solid fa-bolt"></i> ${currentLang === 'en' ? 'Cache' : 'Caché'}</span>` : ''}
        </div>
        ${escalationAlertHtml}
        <div class="markdown-content">${markdownText}</div>
        ${escalateOptionBtnHtml}
        ${sourcesHtml}
      </div>
    `;

    chatStream.appendChild(div);
  }

  function appendTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'chat-msg msg-assistant';
    const statusMsg = currentLang === 'en' 
      ? 'Sofía is searching the knowledge base...' 
      : 'Sofía está consultando la base de conocimiento...';
    div.innerHTML = `
      <div class="msg-avatar avatar-ai"><img src="sofia.png" alt="Sofía" class="avatar-sofia-img"></div>
      <div class="msg-bubble" style="padding: 10px 16px;">
        <span style="font-size:0.84rem; color: var(--text-muted);"><i class="fa-solid fa-circle-notch fa-spin"></i> ${statusMsg}</span>
      </div>
    `;
    chatStream.appendChild(div);
    return div;
  }

  function appendErrorBubble(errorMessage) {
    const div = document.createElement('div');
    div.className = 'chat-msg msg-assistant';
    div.innerHTML = `
      <div class="msg-avatar avatar-ai" style="background: var(--danger)"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <div class="msg-bubble" style="border-color: rgba(239, 68, 68, 0.4)">
        <p style="color: var(--danger); font-size: 0.9rem;">An error occurred: ${escapeHtml(errorMessage)}</p>
      </div>
    `;
    chatStream.appendChild(div);
  }

  function scrollToBottom() {
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function setLoading(isLoading) {
    const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;
    const btnLoader = submitBtn ? submitBtn.querySelector('.btn-loader') : null;
    const chatBtnText = chatSendBtn ? chatSendBtn.querySelector('.btn-text') : null;
    const chatBtnLoader = chatSendBtn ? chatSendBtn.querySelector('.btn-loader') : null;

    if (isLoading) {
      if (submitBtn) submitBtn.disabled = true;
      if (chatSendBtn) chatSendBtn.disabled = true;
      if (btnText) btnText.classList.add('hidden');
      if (btnLoader) btnLoader.classList.remove('hidden');
      if (chatBtnText) chatBtnText.classList.add('hidden');
      if (chatBtnLoader) chatBtnLoader.classList.remove('hidden');
    } else {
      if (submitBtn && !isSessionEnded) submitBtn.disabled = false;
      if (chatSendBtn && !isSessionEnded) chatSendBtn.disabled = false;
      if (btnText) btnText.classList.remove('hidden');
      if (btnLoader) btnLoader.classList.add('hidden');
      if (chatBtnText) chatBtnText.classList.remove('hidden');
      if (chatBtnLoader) chatBtnLoader.classList.add('hidden');
    }
  }

  async function fetchMetrics() {
    try {
      const res = await fetch('/api/metrics');
      const data = await res.json();
      if (data.success && data.metrics) {
        const s = data.metrics.summary;
        const c = data.cache;

        if (metricTotalQueries) metricTotalQueries.textContent = s.totalQueries;
        if (metricEscalationRate) metricEscalationRate.textContent = s.escalationRatePercentage;
        if (metricTotalCost) metricTotalCost.textContent = `$${s.totalCostUSD.toFixed(4)}`;
        if (metricCacheHits) metricCacheHits.textContent = c.hits;

        if (metricTotalTokens) metricTotalTokens.textContent = s.totalTokens.toLocaleString();
        if (metricSavedTokens) metricSavedTokens.textContent = c.savedTokens.toLocaleString();
        if (metricHitRate) metricHitRate.textContent = c.hitRatePercentage;
        if (metricAvgLatency) metricAvgLatency.textContent = `${s.averageLatencyMs} ms`;
      }
    } catch (e) {
      console.warn('Metrics polling error:', e);
    }
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Initial metrics fetch
  fetchMetrics();
});
