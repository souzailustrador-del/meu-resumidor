const STORAGE_KEYS = {
  apiKey: "resumidor_gemini_api_key",
  model: "resumidor_gemini_model"
};

const DEFAULT_MODEL = "gemini-2.5-flash";

const SKILL_SYSTEM_INSTRUCTION = [
  "Você é um assistente especialista em síntese de textos em português do Brasil.",
  "Siga rigorosamente as regras da skill resumidor-textos:",
  "1. Leia integralmente o texto fornecido pelo usuário.",
  "2. Gere uma Ideia Central em exatamente 1 frase clara e direta sintetizando o tema principal.",
  "3. Extraia de 3 a 5 Pontos Principais objetivos e informativos em lista.",
  "4. Liste Ações Recomendadas apenas se houver próximos passos, tarefas ou recomendações identificáveis no texto; caso não existam, retorne uma lista vazia."
].join("\n");

const SUMMARY_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    ideiaCentral: {
      type: "STRING",
      description: "Exatamente 1 frase sintetizando o tema principal do texto."
    },
    pontosPrincipais: {
      type: "ARRAY",
      description: "De 3 a 5 pontos principais objetivos.",
      items: { type: "STRING" }
    },
    acoesRecomendadas: {
      type: "ARRAY",
      description: "Ações recomendadas identificadas no texto, ou lista vazia se não houver.",
      items: { type: "STRING" }
    }
  },
  required: ["ideiaCentral", "pontosPrincipais", "acoesRecomendadas"]
};

const elements = {
  inputText: document.getElementById("input-text"),
  charCount: document.getElementById("char-count"),
  alertBox: document.getElementById("alert-box"),
  btnClear: document.getElementById("btn-clear"),
  btnSummarize: document.getElementById("btn-summarize"),
  btnLabel: document.querySelector("#btn-summarize .btn-label"),
  resultSection: document.getElementById("result-section"),
  outCentral: document.getElementById("out-central"),
  outPoints: document.getElementById("out-points"),
  actionsBlock: document.getElementById("actions-block"),
  outActions: document.getElementById("out-actions"),
  btnCopy: document.getElementById("btn-copy"),
  btnDownload: document.getElementById("btn-download"),
  btnSettings: document.getElementById("btn-settings"),
  keyStatusDot: document.getElementById("key-status-dot"),
  settingsModal: document.getElementById("settings-modal"),
  btnCloseModal: document.getElementById("btn-close-modal"),
  settingsForm: document.getElementById("settings-form"),
  apiKeyInput: document.getElementById("api-key-input"),
  btnToggleKey: document.getElementById("btn-toggle-key"),
  modelSelect: document.getElementById("model-select"),
  btnRemoveKey: document.getElementById("btn-remove-key"),
  settingsStatus: document.getElementById("settings-status")
};

let lastSummaryMarkdown = "";
let copyResetTimeout = null;

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Falha ao registrar Service Worker:", err);
      });
    });
  }
}

function getSavedApiKey() {
  return (localStorage.getItem(STORAGE_KEYS.apiKey) || "").trim();
}

function getSavedModel() {
  return localStorage.getItem(STORAGE_KEYS.model) || DEFAULT_MODEL;
}

function updateKeyStatusIndicator() {
  const hasKey = Boolean(getSavedApiKey());
  elements.keyStatusDot.classList.toggle("configured", hasKey);
  elements.btnSettings.title = hasKey
    ? "Configurações da API (chave configurada)"
    : "Configurações da API (nenhuma chave salva)";
}

function updateCharCount() {
  const length = elements.inputText.value.length;
  elements.charCount.textContent =
    length === 1 ? "1 caractere" : `${length.toLocaleString("pt-BR")} caracteres`;
}

function showAlert(message) {
  elements.alertBox.textContent = message;
  elements.alertBox.hidden = false;
}

function clearAlert() {
  elements.alertBox.textContent = "";
  elements.alertBox.hidden = true;
}

function setLoading(isLoading) {
  elements.btnSummarize.disabled = isLoading;
  elements.btnClear.disabled = isLoading;
  elements.btnSummarize.classList.toggle("is-loading", isLoading);
  elements.btnLabel.textContent = isLoading ? "Resumindo..." : "Resumir";
}

function showSettingsStatus(message, isError = false) {
  elements.settingsStatus.textContent = message;
  elements.settingsStatus.classList.toggle("is-error", isError);
  elements.settingsStatus.hidden = false;
}

function clearSettingsStatus() {
  elements.settingsStatus.textContent = "";
  elements.settingsStatus.classList.remove("is-error");
  elements.settingsStatus.hidden = true;
}

function openSettingsModal() {
  elements.apiKeyInput.value = getSavedApiKey();
  elements.apiKeyInput.type = "password";
  elements.btnToggleKey.textContent = "Mostrar";
  elements.modelSelect.value = getSavedModel();
  clearSettingsStatus();
  elements.settingsModal.hidden = false;
  elements.apiKeyInput.focus();
}

function closeSettingsModal() {
  elements.settingsModal.hidden = true;
  elements.btnSettings.focus();
}

function toggleKeyVisibility() {
  const isPassword = elements.apiKeyInput.type === "password";
  elements.apiKeyInput.type = isPassword ? "text" : "password";
  elements.btnToggleKey.textContent = isPassword ? "Ocultar" : "Mostrar";
}

function handleSaveSettings(event) {
  event.preventDefault();
  const apiKey = elements.apiKeyInput.value.trim();
  const model = elements.modelSelect.value || DEFAULT_MODEL;

  if (!apiKey) {
    showSettingsStatus("Cole uma chave de API do Gemini antes de salvar.", true);
    elements.apiKeyInput.focus();
    return;
  }

  localStorage.setItem(STORAGE_KEYS.apiKey, apiKey);
  localStorage.setItem(STORAGE_KEYS.model, model);
  updateKeyStatusIndicator();
  clearAlert();
  showSettingsStatus("Configurações salvas localmente neste navegador.");
}

function handleRemoveKey() {
  localStorage.removeItem(STORAGE_KEYS.apiKey);
  elements.apiKeyInput.value = "";
  updateKeyStatusIndicator();
  showSettingsStatus("Chave removida deste navegador.");
}

function buildMarkdown(summary) {
  const lines = [
    "# Resumo",
    "",
    "## Ideia Central",
    summary.ideiaCentral,
    "",
    "## Pontos Principais",
    ...summary.pontosPrincipais.map((point) => `- ${point}`)
  ];

  if (summary.acoesRecomendadas.length > 0) {
    lines.push(
      "",
      "## Ações Recomendadas",
      ...summary.acoesRecomendadas.map((action) => `- ${action}`)
    );
  }

  return `${lines.join("\n")}\n`;
}

function renderSummary(summary) {
  elements.outCentral.textContent = summary.ideiaCentral;

  elements.outPoints.innerHTML = "";
  summary.pontosPrincipais.forEach((point) => {
    const li = document.createElement("li");
    li.textContent = point;
    elements.outPoints.appendChild(li);
  });

  elements.outActions.innerHTML = "";
  if (summary.acoesRecomendadas.length > 0) {
    summary.acoesRecomendadas.forEach((action) => {
      const li = document.createElement("li");
      li.textContent = action;
      elements.outActions.appendChild(li);
    });
    elements.actionsBlock.hidden = false;
  } else {
    elements.actionsBlock.hidden = true;
  }

  lastSummaryMarkdown = buildMarkdown(summary);
  elements.resultSection.hidden = false;
  elements.resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function normalizeSummaryPayload(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("A resposta da API não veio no formato estruturado esperado. Tente novamente.");
  }

  const ideiaCentral = typeof parsed.ideiaCentral === "string" ? parsed.ideiaCentral.trim() : "";
  const pontosPrincipais = Array.isArray(parsed.pontosPrincipais)
    ? parsed.pontosPrincipais.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const acoesRecomendadas = Array.isArray(parsed.acoesRecomendadas)
    ? parsed.acoesRecomendadas.map((item) => String(item).trim()).filter(Boolean)
    : [];

  if (!ideiaCentral || pontosPrincipais.length === 0) {
    throw new Error("Não foi possível extrair um resumo completo do texto informado.");
  }

  return {
    ideiaCentral,
    pontosPrincipais: pontosPrincipais.slice(0, 5),
    acoesRecomendadas
  };
}

async function requestGeminiSummary(text, apiKey, model) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SKILL_SYSTEM_INSTRUCTION }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Resuma o seguinte conteúdo:\n\n${text}` }]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: SUMMARY_RESPONSE_SCHEMA
      }
    })
  });

  if (!response.ok) {
    let apiErrorMessage = "";
    try {
      const errorData = await response.json();
      apiErrorMessage = errorData?.error?.message || "";
    } catch {
      apiErrorMessage = "";
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(
        "Chave de API inválida ou sem permissão. Verifique sua chave nas configurações."
      );
    }

    if (response.status === 429) {
      throw new Error(
        "Limite de requisições da API do Gemini atingido. Aguarde um instante ou tente outro modelo."
      );
    }

    throw new Error(
      apiErrorMessage
        ? `Erro na API do Gemini (${response.status}): ${apiErrorMessage}`
        : `Falha ao consultar a API do Gemini (HTTP ${response.status}).`
    );
  }

  const data = await response.json();
  const textPart = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!textPart) {
    throw new Error("A API retornou uma resposta vazia. Tente ajustar o texto e resumir novamente.");
  }

  return normalizeSummaryPayload(textPart);
}

async function handleSummarize() {
  clearAlert();
  const text = elements.inputText.value.trim();

  if (!text) {
    showAlert("Cole um texto na caixa acima antes de clicar em Resumir.");
    elements.inputText.focus();
    return;
  }

  const apiKey = getSavedApiKey();
  if (!apiKey) {
    showAlert("Configure sua chave de API do Gemini antes de resumir.");
    openSettingsModal();
    return;
  }

  if (!navigator.onLine) {
    showAlert("Você está sem conexão com a internet no momento. Conecte-se para gerar o resumo.");
    return;
  }

  const model = getSavedModel();
  setLoading(true);

  try {
    const summary = await requestGeminiSummary(text, apiKey, model);
    renderSummary(summary);
  } catch (error) {
    showAlert(error.message || "Ocorreu um erro inesperado ao gerar o resumo.");
  } finally {
    setLoading(false);
  }
}

function handleClear() {
  elements.inputText.value = "";
  updateCharCount();
  clearAlert();
  elements.resultSection.hidden = true;
  lastSummaryMarkdown = "";
  elements.inputText.focus();
}

async function handleCopySummary() {
  if (!lastSummaryMarkdown) {
    return;
  }

  try {
    await navigator.clipboard.writeText(lastSummaryMarkdown);
    elements.btnCopy.textContent = "Copiado!";
    elements.btnCopy.classList.add("btn-copied");

    if (copyResetTimeout) {
      clearTimeout(copyResetTimeout);
    }
    copyResetTimeout = setTimeout(() => {
      elements.btnCopy.textContent = "Copiar resumo";
      elements.btnCopy.classList.remove("btn-copied");
    }, 2000);
  } catch {
    showAlert("Não foi possível copiar automaticamente. Selecione e copie o texto manualmente.");
  }
}

function handleDownloadSummary() {
  if (!lastSummaryMarkdown) {
    return;
  }

  const blob = new Blob([lastSummaryMarkdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "resumo.md";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function bindEvents() {
  elements.inputText.addEventListener("input", updateCharCount);
  elements.btnSummarize.addEventListener("click", handleSummarize);
  elements.btnClear.addEventListener("click", handleClear);
  elements.btnCopy.addEventListener("click", handleCopySummary);
  elements.btnDownload.addEventListener("click", handleDownloadSummary);

  elements.btnSettings.addEventListener("click", openSettingsModal);
  elements.btnCloseModal.addEventListener("click", closeSettingsModal);
  elements.btnToggleKey.addEventListener("click", toggleKeyVisibility);
  elements.settingsForm.addEventListener("submit", handleSaveSettings);
  elements.btnRemoveKey.addEventListener("click", handleRemoveKey);

  elements.settingsModal.addEventListener("click", (event) => {
    if (event.target === elements.settingsModal) {
      closeSettingsModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.settingsModal.hidden) {
      closeSettingsModal();
    }
  });
}

registerServiceWorker();
updateKeyStatusIndicator();
updateCharCount();
bindEvents();
