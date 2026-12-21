# Plano da Versão 2.0 (v2) — Resumidor de Textos PWA

Este documento planeja as 5 melhorias solicitadas para o aplicativo web **Resumidor de Textos**, mantendo a arquitetura 100% estática (HTML, CSS e JavaScript puro no navegador, sem backend) e preservando as regras de síntese definidas em `.agent/skills/resumidor-textos/SKILL.md`.

---

## 1. Upload de PDF e Fotos/Câmera (OCR nativo)

Permitir anexar documentos ou fotografar páginas impressas, anotações manuscritas e telas diretamente pelo celular ou computador, usando a capacidade multimodal nativa do Gemini para ler e resumir o conteúdo sem servidor intermediário.

### Experiência do usuário (UI)
- **Botão/área de anexo unificada**: aceita arquivos `.pdf`, `.txt`, `.md` e imagens (`.jpg`, `.jpeg`, `.png`, `.webp`) configurada com o filtro `accept="application/pdf,image/*,.txt,.md"`. No celular, essa configuração faz o sistema oferecer tanto a galeria/arquivos quanto a opção de **tirar foto pela câmera na hora**.
- **Pré-visualização antes de resumir**:
  - Para **imagens/fotos**: exibir uma **miniatura visual (*thumbnail*)** ao lado do nome e tamanho do arquivo, com botão para remover o anexo.
  - Para **PDF, TXT e MD**: exibir o selo do tipo de arquivo, nome e tamanho no chip removível.
- **Arrastar e soltar (*drag-and-drop*)**: mantido no desktop para soltar qualquer arquivo suportado direto sobre a área de anexo.

### Funcionamento técnico (sem backend)
- **Arquivos `.txt` e `.md`**: lidos localmente via `FileReader.readAsText` e enviados como texto no prompt.
- **Arquivos `.pdf` e imagens (`.jpg`, `.png`, `.webp`)**: convertidos localmente em Base64 via `FileReader.readAsDataURL` e enviados diretamente para a API do Gemini usando `inline_data` com o respectivo `mime_type` (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`).
- **Instrução de OCR nativo no prompt**: quando houver imagem anexada, orientar o Gemini a transcrever/interpretar todo o texto visível na foto (documentos, páginas de livro, quadros ou anotações) antes de gerar o resumo estruturado da Skill.
- **Validação e otimização**:
  - Validar extensão/MIME e exibir mensagem amigável se o arquivo não for suportado ou exceder o limite prático (~18 MB).
  - Prever redimensionamento/compressão opcional no navegador (via `canvas`) para fotos muito grandes de câmera móvel, evitando lentidão no envio via rede móvel.

---

## 2. Ajuste de Tamanho do Resumo

Oferecer um seletor visual claro antes de clicar em **Resumir** para controlar a profundidade do resultado:

1. **Curto**: retorno rápido — exibe apenas **Ideia Central** (1 frase) + **3 Pontos Principais** diretos.
2. **Médio** *(padrão)*: mantém exatamente o padrão da Skill original — **Ideia Central**, **3 a 5 Pontos Principais** e **Ações Recomendadas** (quando aplicáveis).
3. **Detalhado**: análise aprofundada — exibe **Ideia Central**, **Subtítulos / Seções temáticas** com explicação completa, **Pontos Principais** e **Ações Recomendadas**.

- A preferência selecionada é salva no `localStorage`, o prompt e o esquema JSON enviado ao Gemini são ajustados dinamicamente para cada modo, e a renderização/exportação acompanham a estrutura escolhida.

---

## 3. Botão de Baixar Resumo

Facilitar o salvamento do resumo gerado em arquivo local tanto no computador quanto no celular:

- Ao lado do botão **"Copiar resumo"** na área de resultado, exibir o botão **"Baixar (.md)"** (com opção clara de exportação em `.md` — ou `.txt` caso desejado futuramente).
- Ao clicar, o navegador gera o arquivo localmente via `Blob` e inicia o download automático.
- Quando o resumo tiver origem em um arquivo anexado (ex.: `foto_contrato.jpg` ou `artigo.pdf`), sugerir automaticamente o nome `resumo_foto_contrato.md` / `resumo_artigo.md`; para texto colado, usar `resumo.md`.
- Disponibilizar também um botão **"Baixar"** diretamente nos cards do **Histórico**, permitindo baixar resumos antigos sem precisar reabri-los antes.

---

## 4. Histórico Local (Últimos 15 Resumos)

Permitir acessar, reutilizar e gerenciar os últimos resumos gerados diretamente no dispositivo:

- **Persistência no `localStorage`**: guardar automaticamente os **15 resumos mais recentes** (política FIFO, descartando o mais antigo ao salvar o 16º). Para não esgotar a cota do `localStorage`, **nunca armazenar o Base64 de PDFs ou fotos**, apenas os metadados e o resumo gerado.
- **Campos salvos por item**: identificador único, **título automático**, **data e hora**, **tamanho escolhido** (*Curto*, *Médio* ou *Detalhado*), **origem** (nome do arquivo/foto ou `"Texto colado"`), resumo estruturado e conteúdo Markdown.
- **Aba/gaveta "Histórico"**: botão no cabeçalho com contador de itens salvos que abre a gaveta lateral contendo as 4 ações diretas por item: **Reabrir**, **Copiar**, **Baixar** e **Excluir** (além da opção **Limpar histórico** com confirmação).

---

## 5. Layout Mobile-First

Garantir uso confortável com uma mão em telas de celular e boa organização em telas maiores:

- **Alvos de toque adequados**: todos os botões (anexar arquivo/câmera, opções do seletor de tamanho, **Limpar**, **Resumir**, **Copiar**, **Baixar (.md)** e ações do Histórico) com altura mínima de toque confortável (`>= 44px`) e espaçamento suficiente para evitar cliques acidentais.
- **Tipografia sem zoom automático no iOS**: campos de texto e seletores com fonte `>= 16px`.
- **Alinhamento responsivo**:
  - Pré-visualização de miniatura da foto/arquivo bem alinhada sem estourar a largura da tela;
  - Seletor de 3 tamanhos empilhado ou distribuído de forma limpa em telas estreitas;
  - Botões **Copiar** e **Baixar (.md)** lado a lado com quebra proporcional em telas pequenas;
  - Gaveta de **Histórico** ocupando a largura apropriada no celular sem rolagem horizontal e com botões de ação bem organizados em cada card.

---

## Status Atual vs. Ajustes Previstos na Implementação

- **Já presente na base atual (`index.html`, `styles.css`, `app.js`, `sw.js`)**: upload de `.pdf`/`.txt`/`.md`, seletor de tamanho (*Curto / Médio / Detalhado*), download `.md` no resultado principal e gaveta de Histórico com *Reabrir*, *Copiar* e *Excluir*.
- **Pendências a implementar após aprovação deste plano**:
  1. Ampliar o upload em `index.html` e `app.js` para aceitar imagens (`accept="application/pdf,image/*,.txt,.md"`), exibir **miniatura da imagem** antes de resumir, validar tipos/tamanhos de imagem (com compressão opcional se necessário) e enviar imagens em Base64 via `inline_data` com instrução de OCR nativo ao Gemini.
  2. Renomear/ajustar o rótulo do botão de download para **"Baixar (.md)"** e adicionar o botão **"Baixar"** dentro de cada item da gaveta **Histórico**.
  3. Revisar o **layout mobile-first** em `styles.css` (miniatura responsiva no chip de anexo, alinhamento dos botões do histórico e alvos de toque em telas estreitas de celular).
  4. Incrementar a versão do cache em `sw.js` (para `resumidor-pwa-v3`) para que o PWA instalado receba a atualização automaticamente.
