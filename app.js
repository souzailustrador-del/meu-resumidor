const STORAGE_KEYS = {
  apiKey: "resumidor_gemini_api_key",
  model: "resumidor_gemini_model",
  history: "resumidor_historico_v1",
  size: "resumidor_tamanho_resumo"
};

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_SIZE = "medio";
const MAX_HISTORY_ITEMS = 15;
const MAX_FILE_BYTES = 18 * 1024 * 1024;

const SIZE_LABELS = {
  curto: "Curto",
  medio: "Médio",
  detalhado: "Detalhado"
};

const SKILL_BASE_INSTRUCTION = [
  "Você é um assistente especialista em síntese de textos, documentos e imagens em português do Brasil.",
  "Siga rigorosamente as regras da skill resumidor-textos:",
  "1. Leia integralmente o conteúdo ou documento (PDF, TXT ou MD) fornecido pelo usuário. Se houver uma foto ou imagem anexada, realize a leitura OCR completa do texto visível na imagem (páginas, anotações, documentos ou quadros) e resuma seu conteúdo com fidelidade.",
  "2. Gere sempre um título curto e descritivo (máximo de 8 palavras) para identificar o resumo.",
  "3. Gere sempre a Ideia Central em exatamente 1 frase clara e direta sintetizando o tema principal."
].join("\n");

const SIZE_CONFIGS = {
  curto: {
    instruction: [
      SKILL_BASE_INSTRUCTION,
      "Modo CURTO selecionado:",
      "- Retorne apenas 'titulo', 'ideiaCentral' (1 frase) e exatamente 3 'pontosPrincipais' curtos e diretos."
    ].join("\n"),
    schema: {
      type: "OBJECT",
      properties: {
        titulo: {
          type: "STRING",
          description: "Título curto e descritivo do conteúdo (até 8 palavras)."
        },
        ideiaCentral: {
          type: "STRING",
          description: "Exatamente 1 frase sintetizando o tema principal."
        },
        pontosPrincipais: {
          type: "ARRAY",
          description: "Exatamente 3 tópicos curtos e diretos.",
          items: { type: "STRING" }
        }
      },
      required: ["titulo", "ideiaCentral", "pontosPrincipais"]
    }
  },
  medio: {
    instruction: [
      SKILL_BASE_INSTRUCTION,
      "Modo MÉDIO (padrão da skill) selecionado:",
      "- Retorne 'titulo', 'ideiaCentral' (1 frase), de 3 a 5 'pontosPrincipais' objetivos e 'acoesRecomendadas' apenas se houver ações identificáveis no conteúdo (caso contrário, retorne lista vazia)."
    ].join("\n"),
    schema: {
      type: "OBJECT",
      properties: {
        titulo: {
          type: "STRING",
          description: "Título curto e descritivo do conteúdo (até 8 palavras)."
        },
        ideiaCentral: {
          type: "STRING",
          description: "Exatamente 1 frase sintetizando o tema principal."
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
      required: ["titulo", "ideiaCentral", "pontosPrincipais", "acoesRecomendadas"]
    }
  },
  detalhado: {
    instruction: [
      SKILL_BASE_INSTRUCTION,
      "Modo DETALHADO selecionado:",
      "- Retorne 'titulo', 'ideiaCentral' (1 frase), 'secoesDetalhadas' (2 a 5 blocos temáticos com 'subtitulo' e 'conteudo' explicativo completo), de 4 a 6 'pontosPrincipais' aprofundados e 'acoesRecomendadas' detalhadas (ou lista vazia se não houver ações aplicáveis)."
    ].join("\n"),
    schema: {
      type: "OBJECT",
      properties: {
        titulo: {
          type: "STRING",
          description: "Título curto e descritivo do conteúdo (até 8 palavras)."
        },
        ideiaCentral: {
          type: "STRING",
          description: "Exatamente 1 frase sintetizando o tema principal."
        },
        secoesDetalhadas: {
          type: "ARRAY",
          description: "De 2 a 5 seções temáticas aprofundando os argumentos e dados do conteúdo.",
          items: {
            type: "OBJECT",
            properties: {
              subtitulo: { type: "STRING" },
              conteudo: { type: "STRING" }
            },
            required: ["subtitulo", "conteudo"]
          }
        },
        pontosPrincipais: {
          type: "ARRAY",
          description: "De 4 a 6 pontos principais completos.",
          items: { type: "STRING" }
        },
        acoesRecomendadas: {
          type: "ARRAY",
          description: "Ações recomendadas detalhadas, ou lista vazia se não houver.",
          items: { type: "STRING" }
        }
      },
      required: ["titulo", "ideiaCentral", "secoesDetalhadas", "pontosPrincipais", "acoesRecomendadas"]
    }
  }
};

const elements = {
  inputText: document.getElementById("input-text"),
  charCount: document.getElementById("char-count"),
  uploadZone: document.getElementById("upload-zone"),
  fileInput: document.getElementById("file-input"),
  btnPickFile: document.getElementById("btn-pick-file"),
  fileChip: document.getElementById("file-chip"),
  fileThumb: document.getElementById("file-thumb"),
  fileBadge: document.getElementById("file-badge"),
  fileName: document.getElementById("file-name"),
  fileSize: document.getElementById("file-size"),
  btnRemoveFile: document.getElementById("btn-remove-file"),
  sizeButtons: Array.from(document.querySelectorAll(".size-option")),
  alertBox: document.getElementById("alert-box"),
  btnClear: document.getElementById("btn-clear"),
  btnSummarize: document.getElementById("btn-summarize"),
  btnLabel: document.querySelector("#btn-summarize .btn-label"),
  resultSection: document.getElementById("result-section"),
  resultTitle: document.getElementById("result-title"),
  resultMeta: document.getElementById("result-meta"),
  outCentral: document.getElementById("out-central"),
  detailedBlock: document.getElementById("detailed-block"),
  outDetailed: document.getElementById("out-detailed"),
  outPoints: document.getElementById("out-points"),
  actionsBlock: document.getElementById("actions-block"),
  outActions: document.getElementById("out-actions"),
  btnCopy: document.getElementById("btn-copy"),
  btnDownload: document.getElementById("btn-download"),
  btnHistory: document.getElementById("btn-history"),
  historyCount: document.getElementById("history-count"),
  historyDrawer: document.getElementById("history-drawer"),
  btnCloseHistory: document.getElementById("btn-close-history"),
  historyEmpty: document.getElementById("history-empty"),
  historyList: document.getElementById("history-list"),
  btnClearHistory: document.getElementById("btn-clear-history"),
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

let attachedFile = null; // { name, baseName, ext, sizeBytes, kind: 'pdf' | 'text', base64?, textContent? }
let selectedSize = DEFAULT_SIZE;
let lastSummaryMarkdown = "";
let lastDownloadFilename = "resumo.md";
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

function getSavedSize() {
  const saved = localStorage.getItem(STORAGE_KEYS.size);
  return saved && SIZE_CONFIGS[saved] ? saved : DEFAULT_SIZE;
}

function setSelectedSize(size) {
  selectedSize = SIZE_CONFIGS[size] ? size : DEFAULT_SIZE;
  localStorage.setItem(STORAGE_KEYS.size, selectedSize);

  elements.sizeButtons.forEach((btn) => {
    const isActive = btn.dataset.size === selectedSize;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-checked", isActive ? "true" : "false");
  });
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
  elements.btnPickFile.disabled = isLoading;
  elements.btnSummarize.classList.toggle("is-loading", isLoading);
  elements.btnLabel.textContent = isLoading ? "Resumindo..." : "Resumir";
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
}

function getFileExtension(fileName) {
  const match = /\.([a-z0-9]+)$/i.exec(fileName || "");
  return match ? match[1].toLowerCase() : "";
}

function getBaseFileName(fileName) {
  return (fileName || "documento").replace(/\.[^.]+$/, "") || "documento";
}

function clearAttachedFile() {
  attachedFile = null;
  elements.fileInput.value = "";
  elements.fileChip.hidden = true;
  elements.fileThumb.hidden = true;
  elements.fileThumb.removeAttribute("src");
  elements.fileBadge.hidden = false;
  elements.fileName.textContent = "";
  elements.fileSize.textContent = "";
}

function renderFileChip(fileInfo) {
  if (fileInfo.kind === "image" && fileInfo.dataUrl) {
    elements.fileThumb.src = fileInfo.dataUrl;
    elements.fileThumb.hidden = false;
    elements.fileBadge.hidden = true;
  } else {
    elements.fileThumb.hidden = true;
    elements.fileThumb.removeAttribute("src");
    elements.fileBadge.textContent = fileInfo.ext.toUpperCase();
    elements.fileBadge.hidden = false;
  }
  elements.fileName.textContent = fileInfo.name;
  elements.fileSize.textContent = formatBytes(fileInfo.sizeBytes);
  elements.fileChip.hidden = false;
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo de texto."));
    reader.readAsText(file, "UTF-8");
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIndex = dataUrl.indexOf(",");
      if (commaIndex === -1) {
        reject(new Error("Não foi possível codificar o arquivo em Base64."));
        return;
      }
      resolve({
        dataUrl,
        base64: dataUrl.slice(commaIndex + 1)
      });
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo anexado."));
    reader.readAsDataURL(file);
  });
}

async function handleSelectedFile(file) {
  clearAlert();
  if (!file) {
    return;
  }

  const ext = getFileExtension(file.name);
  const isPdf = ext === "pdf" || file.type === "application/pdf";
  const isImage =
    file.type.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp"].includes(ext);
  const isText = ext === "txt" || ext === "md" || file.type === "text/plain" || file.type === "text/markdown";

  if (!isPdf && !isImage && !isText) {
    showAlert("Formato não suportado. Selecione um arquivo .pdf, imagem (.jpg, .png, .webp), .txt ou .md.");
    elements.fileInput.value = "";
    return;
  }

  if (file.size === 0) {
    showAlert("O arquivo selecionado está vazio.");
    elements.fileInput.value = "";
    return;
  }

  if (file.size > MAX_FILE_BYTES) {
    showAlert("O arquivo ultrapassa o limite recomendado de 18 MB para envio direto pelo navegador.");
    elements.fileInput.value = "";
    return;
  }

  try {
    if (isPdf) {
      const { base64 } = await readFileAsDataUrl(file);
      attachedFile = {
        name: file.name,
        baseName: getBaseFileName(file.name),
        ext: "pdf",
        mimeType: "application/pdf",
        sizeBytes: file.size,
        kind: "pdf",
        base64
      };
    } else if (isImage) {
      const { dataUrl, base64 } = await readFileAsDataUrl(file);
      const fallbackMime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      attachedFile = {
        name: file.name,
        baseName: getBaseFileName(file.name),
        ext: ext || "img",
        mimeType: file.type && file.type.startsWith("image/") ? file.type : fallbackMime,
        sizeBytes: file.size,
        kind: "image",
        dataUrl,
        base64
      };
    } else {
      const textContent = await readFileAsText(file);
      if (!textContent.trim()) {
        showAlert("O arquivo de texto selecionado está vazio.");
        elements.fileInput.value = "";
        return;
      }
      attachedFile = {
        name: file.name,
        baseName: getBaseFileName(file.name),
        ext: ext || "txt",
        sizeBytes: file.size,
        kind: "text",
        textContent
      };
    }
    renderFileChip(attachedFile);
  } catch (err) {
    clearAttachedFile();
    showAlert(err.message || "Falha ao ler o arquivo selecionado.");
  }
}

/* Configurações */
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

/* Formatação e Renderização do Resumo */
function buildMarkdown(summary, sizeMode) {
  const title = summary.titulo || "Resumo";
  const lines = [
    `# ${title}`,
    "",
    "## Ideia Central",
    summary.ideiaCentral
  ];

  if (sizeMode === "detalhado" && Array.isArray(summary.secoesDetalhadas) && summary.secoesDetalhadas.length > 0) {
    lines.push("", "## Análise Detalhada");
    summary.secoesDetalhadas.forEach((sec) => {
      lines.push("", `### ${sec.subtitulo}`, sec.conteudo);
    });
  }

  lines.push(
    "",
    "## Pontos Principais",
    ...summary.pontosPrincipais.map((point) => `- ${point}`)
  );

  if (sizeMode !== "curto" && Array.isArray(summary.acoesRecomendadas) && summary.acoesRecomendadas.length > 0) {
    lines.push(
      "",
      "## Ações Recomendadas",
      ...summary.acoesRecomendadas.map((action) => `- ${action}`)
    );
  }

  return `${lines.join("\n")}\n`;
}

function getSuggestedDownloadFilename(sourceName) {
  if (!sourceName || sourceName === "Texto colado") {
    return "resumo.md";
  }
  const safeBase = getBaseFileName(sourceName).replace(/[^\w\-À-ÿ.]+/g, "_");
  return `resumo_${safeBase}.md`;
}

function renderSummary(summary, options = {}) {
  const sizeMode = options.size || selectedSize;
  const sourceName = options.sourceName || "Texto colado";
  const createdAt = options.createdAt || null;

  elements.resultTitle.textContent = summary.titulo || "Resumo Estruturado";

  const metaParts = [SIZE_LABELS[sizeMode] || "Médio", sourceName];
  if (createdAt) {
    metaParts.push(formatDateTime(createdAt));
  }
  elements.resultMeta.textContent = metaParts.join(" • ");
  elements.resultMeta.hidden = false;

  elements.outCentral.textContent = summary.ideiaCentral;

  elements.outDetailed.innerHTML = "";
  if (sizeMode === "detalhado" && Array.isArray(summary.secoesDetalhadas) && summary.secoesDetalhadas.length > 0) {
    summary.secoesDetalhadas.forEach((sec) => {
      const box = document.createElement("div");
      box.className = "detailed-section";

      const h4 = document.createElement("h4");
      h4.textContent = sec.subtitulo;

      const p = document.createElement("p");
      p.textContent = sec.conteudo;

      box.appendChild(h4);
      box.appendChild(p);
      elements.outDetailed.appendChild(box);
    });
    elements.detailedBlock.hidden = false;
  } else {
    elements.detailedBlock.hidden = true;
  }

  elements.outPoints.innerHTML = "";
  summary.pontosPrincipais.forEach((point) => {
    const li = document.createElement("li");
    li.textContent = point;
    elements.outPoints.appendChild(li);
  });

  elements.outActions.innerHTML = "";
  if (sizeMode !== "curto" && Array.isArray(summary.acoesRecomendadas) && summary.acoesRecomendadas.length > 0) {
    summary.acoesRecomendadas.forEach((action) => {
      const li = document.createElement("li");
      li.textContent = action;
      elements.outActions.appendChild(li);
    });
    elements.actionsBlock.hidden = false;
  } else {
    elements.actionsBlock.hidden = true;
  }

  lastSummaryMarkdown = options.markdown || buildMarkdown(summary, sizeMode);
  lastDownloadFilename = getSuggestedDownloadFilename(sourceName);
  elements.resultSection.hidden = false;
  elements.resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function deriveFallbackTitle(text, fileInfo) {
  if (fileInfo && fileInfo.baseName) {
    return fileInfo.baseName;
  }
  const words = (text || "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  return words.length > 0 ? `${words.join(" ")}...` : "Resumo";
}

function normalizeSummaryPayload(rawText, sizeMode, fallbackTitle) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("A resposta da API não veio no formato estruturado esperado. Tente novamente.");
  }

  const titulo = typeof parsed.titulo === "string" && parsed.titulo.trim()
    ? parsed.titulo.trim()
    : fallbackTitle;
  const ideiaCentral = typeof parsed.ideiaCentral === "string" ? parsed.ideiaCentral.trim() : "";

  const rawPoints = Array.isArray(parsed.pontosPrincipais)
    ? parsed.pontosPrincipais.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const maxPoints = sizeMode === "curto" ? 3 : sizeMode === "detalhado" ? 6 : 5;
  const pontosPrincipais = rawPoints.slice(0, maxPoints);

  const secoesDetalhadas = sizeMode === "detalhado" && Array.isArray(parsed.secoesDetalhadas)
    ? parsed.secoesDetalhadas
        .map((sec) => ({
          subtitulo: typeof sec?.subtitulo === "string" ? sec.subtitulo.trim() : "",
          conteudo: typeof sec?.conteudo === "string" ? sec.conteudo.trim() : ""
        }))
        .filter((sec) => sec.subtitulo && sec.conteudo)
    : [];

  const acoesRecomendadas = sizeMode !== "curto" && Array.isArray(parsed.acoesRecomendadas)
    ? parsed.acoesRecomendadas.map((item) => String(item).trim()).filter(Boolean)
    : [];

  if (!ideiaCentral || pontosPrincipais.length === 0) {
    throw new Error("Não foi possível extrair um resumo completo do conteúdo informado.");
  }

  return {
    titulo,
    ideiaCentral,
    secoesDetalhadas,
    pontosPrincipais,
    acoesRecomendadas
  };
}

function buildGeminiParts(pastedText, fileInfo) {
  const parts = [];

  if (fileInfo && fileInfo.kind === "pdf") {
    parts.push({
      inline_data: {
        mime_type: "application/pdf",
        data: fileInfo.base64
      }
    });
  } else if (fileInfo && fileInfo.kind === "image") {
    parts.push({
      inline_data: {
        mime_type: fileInfo.mimeType || "image/jpeg",
        data: fileInfo.base64
      }
    });
  }

  const textSections = [];
  if (fileInfo && fileInfo.kind === "text") {
    textSections.push(`Arquivo anexado (${fileInfo.name}):\n\n${fileInfo.textContent}`);
  }
  if (pastedText) {
    textSections.push(
      fileInfo
        ? `Observações/texto adicional do usuário:\n\n${pastedText}`
        : `Resuma o seguinte conteúdo:\n\n${pastedText}`
    );
  } else if (fileInfo && fileInfo.kind === "pdf") {
    textSections.push(`Resuma o documento PDF anexado (${fileInfo.name}) seguindo exatamente as instruções do sistema.`);
  } else if (fileInfo && fileInfo.kind === "image") {
    textSections.push(`Extraia via OCR todo o texto e informações relevantes da imagem anexada (${fileInfo.name}) e gere o resumo estruturado seguindo exatamente as instruções do sistema.`);
  }

  parts.push({ text: textSections.join("\n\n") });
  return parts;
}

async function requestGeminiSummary({ pastedText, fileInfo, apiKey, model, sizeMode }) {
  const sizeConfig = SIZE_CONFIGS[sizeMode] || SIZE_CONFIGS[DEFAULT_SIZE];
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
        parts: [{ text: sizeConfig.instruction }]
      },
      contents: [
        {
          role: "user",
          parts: buildGeminiParts(pastedText, fileInfo)
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: sizeConfig.schema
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
        apiErrorMessage && apiErrorMessage.toLowerCase().includes("api key")
          ? "Chave de API inválida ou sem permissão. Verifique sua chave nas configurações."
          : apiErrorMessage || "Requisição recusada pela API do Gemini. Verifique sua chave ou o arquivo enviado."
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
    throw new Error("A API retornou uma resposta vazia. Tente ajustar o conteúdo e resumir novamente.");
  }

  return normalizeSummaryPayload(textPart, sizeMode, deriveFallbackTitle(pastedText, fileInfo));
}

/* Histórico Local */
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(trimmed));
  } catch (err) {
    if (err && err.name === "QuotaExceededError" && trimmed.length > 1) {
      saveHistory(trimmed.slice(0, -1));
    }
  }
}

function addSummaryToHistory({ summary, sizeMode, sourceName, markdown }) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    titulo: summary.titulo,
    createdAt: new Date().toISOString(),
    size: sizeMode,
    sourceName,
    summary,
    markdown
  };

  const current = loadHistory();
  const updated = [entry, ...current].slice(0, MAX_HISTORY_ITEMS);
  saveHistory(updated);
  renderHistory();
  return entry;
}

function formatDateTime(isoString) {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short"
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

function renderHistory() {
  const items = loadHistory();
  const count = items.length;

  elements.historyCount.textContent = String(count);
  elements.historyCount.hidden = count === 0;
  elements.historyEmpty.hidden = count > 0;
  elements.btnClearHistory.hidden = count === 0;

  elements.historyList.innerHTML = "";

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const title = document.createElement("h3");
    title.className = "history-item-title";
    title.textContent = item.titulo || "Resumo";

    const meta = document.createElement("div");
    meta.className = "history-item-meta";

    const sizeBadge = document.createElement("span");
    sizeBadge.className = "history-pill";
    sizeBadge.textContent = SIZE_LABELS[item.size] || "Médio";

    const sourceSpan = document.createElement("span");
    sourceSpan.textContent = item.sourceName || "Texto colado";

    const dateSpan = document.createElement("span");
    dateSpan.textContent = `• ${formatDateTime(item.createdAt)}`;

    meta.appendChild(sizeBadge);
    meta.appendChild(sourceSpan);
    meta.appendChild(dateSpan);

    const preview = document.createElement("p");
    preview.className = "history-item-preview";
    preview.textContent = item.summary?.ideiaCentral || "";

    const actions = document.createElement("div");
    actions.className = "history-item-actions";

    const btnOpen = document.createElement("button");
    btnOpen.type = "button";
    btnOpen.className = "btn btn-primary btn-sm";
    btnOpen.textContent = "Reabrir";
    btnOpen.addEventListener("click", () => {
      renderSummary(item.summary, {
        size: item.size,
        sourceName: item.sourceName,
        createdAt: item.createdAt,
        markdown: item.markdown
      });
      closeHistoryDrawer();
    });

    const btnCopyItem = document.createElement("button");
    btnCopyItem.type = "button";
    btnCopyItem.className = "btn btn-secondary btn-sm";
    btnCopyItem.textContent = "Copiar";
    btnCopyItem.addEventListener("click", async () => {
      const md = item.markdown || buildMarkdown(item.summary, item.size);
      await copyTextWithFeedback(md, btnCopyItem, "Copiar");
    });

    const btnDownloadItem = document.createElement("button");
    btnDownloadItem.type = "button";
    btnDownloadItem.className = "btn btn-secondary btn-sm";
    btnDownloadItem.textContent = "Baixar";
    btnDownloadItem.addEventListener("click", () => {
      const md = item.markdown || buildMarkdown(item.summary, item.size);
      const filename = getSuggestedDownloadFilename(item.sourceName);
      downloadMarkdownFile(md, filename);
    });

    const btnDelete = document.createElement("button");
    btnDelete.type = "button";
    btnDelete.className = "btn btn-danger-outline btn-sm";
    btnDelete.textContent = "Excluir";
    btnDelete.addEventListener("click", () => {
      const next = loadHistory().filter((entry) => entry.id !== item.id);
      saveHistory(next);
      renderHistory();
    });

    actions.appendChild(btnOpen);
    actions.appendChild(btnCopyItem);
    actions.appendChild(btnDownloadItem);
    actions.appendChild(btnDelete);

    li.appendChild(title);
    li.appendChild(meta);
    li.appendChild(preview);
    li.appendChild(actions);
    elements.historyList.appendChild(li);
  });
}

function openHistoryDrawer() {
  renderHistory();
  elements.historyDrawer.hidden = false;
  elements.btnCloseHistory.focus();
}

function closeHistoryDrawer() {
  elements.historyDrawer.hidden = true;
  elements.btnHistory.focus();
}

function handleClearHistory() {
  if (!window.confirm("Deseja realmente apagar todos os resumos salvos no histórico?")) {
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.history);
  renderHistory();
}

/* Ações principais */
async function handleSummarize() {
  clearAlert();
  const pastedText = elements.inputText.value.trim();

  if (!pastedText && !attachedFile) {
    showAlert("Cole um texto ou anexe um arquivo PDF, foto ou TXT/MD antes de clicar em Resumir.");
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
  const sizeMode = selectedSize;
  const sourceName = attachedFile ? attachedFile.name : "Texto colado";
  setLoading(true);

  try {
    const summary = await requestGeminiSummary({
      pastedText,
      fileInfo: attachedFile,
      apiKey,
      model,
      sizeMode
    });
    const markdown = buildMarkdown(summary, sizeMode);
    const saved = addSummaryToHistory({ summary, sizeMode, sourceName, markdown });
    renderSummary(summary, {
      size: sizeMode,
      sourceName,
      createdAt: saved.createdAt,
      markdown
    });
  } catch (error) {
    showAlert(error.message || "Ocorreu um erro inesperado ao gerar o resumo.");
  } finally {
    setLoading(false);
  }
}

function handleClear() {
  elements.inputText.value = "";
  updateCharCount();
  clearAttachedFile();
  clearAlert();
  elements.resultSection.hidden = true;
  lastSummaryMarkdown = "";
  lastDownloadFilename = "resumo.md";
  elements.inputText.focus();
}

async function copyTextWithFeedback(text, button, defaultLabel) {
  if (!text) {
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copiado!";
    button.classList.add("btn-copied");
    setTimeout(() => {
      button.textContent = defaultLabel;
      button.classList.remove("btn-copied");
    }, 2000);
  } catch {
    showAlert("Não foi possível copiar automaticamente. Selecione e copie o texto manualmente.");
  }
}

async function handleCopySummary() {
  if (!lastSummaryMarkdown) {
    return;
  }
  if (copyResetTimeout) {
    clearTimeout(copyResetTimeout);
  }
  try {
    await navigator.clipboard.writeText(lastSummaryMarkdown);
    elements.btnCopy.textContent = "Copiado!";
    elements.btnCopy.classList.add("btn-copied");
    copyResetTimeout = setTimeout(() => {
      elements.btnCopy.textContent = "Copiar resumo";
      elements.btnCopy.classList.remove("btn-copied");
    }, 2000);
  } catch {
    showAlert("Não foi possível copiar automaticamente. Selecione e copie o texto manualmente.");
  }
}

function downloadMarkdownFile(markdown, filename) {
  if (!markdown) {
    return;
  }

  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "resumo.md";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function handleDownloadSummary() {
  downloadMarkdownFile(lastSummaryMarkdown, lastDownloadFilename || "resumo.md");
}

function bindEvents() {
  elements.inputText.addEventListener("input", updateCharCount);
  elements.btnSummarize.addEventListener("click", handleSummarize);
  elements.btnClear.addEventListener("click", handleClear);
  elements.btnCopy.addEventListener("click", handleCopySummary);
  elements.btnDownload.addEventListener("click", handleDownloadSummary);

  // Upload e drag-and-drop
  elements.btnPickFile.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) {
      handleSelectedFile(file);
    }
  });
  elements.btnRemoveFile.addEventListener("click", clearAttachedFile);

  ["dragenter", "dragover"].forEach((evtName) => {
    elements.uploadZone.addEventListener(evtName, (event) => {
      event.preventDefault();
      elements.uploadZone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evtName) => {
    elements.uploadZone.addEventListener(evtName, (event) => {
      event.preventDefault();
      elements.uploadZone.classList.remove("is-dragover");
    });
  });

  elements.uploadZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleSelectedFile(file);
    }
  });

  // Seletor de tamanho
  elements.sizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setSelectedSize(btn.dataset.size);
    });
  });

  // Histórico
  elements.btnHistory.addEventListener("click", openHistoryDrawer);
  elements.btnCloseHistory.addEventListener("click", closeHistoryDrawer);
  elements.btnClearHistory.addEventListener("click", handleClearHistory);
  elements.historyDrawer.addEventListener("click", (event) => {
    if (event.target === elements.historyDrawer) {
      closeHistoryDrawer();
    }
  });

  // Configurações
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
    if (event.key === "Escape") {
      if (!elements.settingsModal.hidden) {
        closeSettingsModal();
      } else if (!elements.historyDrawer.hidden) {
        closeHistoryDrawer();
      }
    }
  });
}

registerServiceWorker();
updateKeyStatusIndicator();
updateCharCount();
setSelectedSize(getSavedSize());
renderHistory();
bindEvents();
