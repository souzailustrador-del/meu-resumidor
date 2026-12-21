# Plano da Versão 2.0 (v2) — Resumidor de Textos PWA

Este documento planeja as três melhorias da versão 2.0 do aplicativo **Resumidor de Textos**, mantendo a arquitetura 100% estática (HTML, CSS e JavaScript puro no navegador, sem backend) e preservando as regras originais da skill `.agent/skills/resumidor-textos/SKILL.md`.

---

## 1. Upload de PDF (e TXT/MD)

Permitir que o usuário selecione documentos diretamente do computador ou do celular sem precisar copiar e colar manualmente o conteúdo.

### Experiência do usuário (UI)
- **Área/botão de anexo compacto**: acima ou integrado ao topo da caixa de texto, com suporte a clique para abrir o seletor de arquivos do sistema (computador e celular) e arrastar e soltar (*drag-and-drop*) no computador.
- **Formatos aceitos**: `.pdf`, `.txt` e `.md`.
- **Cartão/chip do arquivo selecionado**: ao anexar um arquivo, exibir o nome e o tamanho aproximado (ex.: `relatorio.pdf — 1,2 MB`) com um botão simples para remover o anexo antes ou depois de resumir.
- **Uso combinado ou exclusivo**: o usuário poderá resumir apenas um arquivo anexado (sem precisar digitar nada na caixa de texto) ou combinar texto colado com um arquivo anexado. Ao clicar em **Limpar**, tanto o texto quanto o anexo atual são limpos.

### Funcionamento técnico (sem backend)
- **Arquivos `.txt` e `.md`**: lidos localmente no navegador com `FileReader.readAsText`, preenchendo ou complementando o texto enviado à API como texto puro.
- **Arquivos `.pdf`**: lidos localmente no navegador com `FileReader.readAsDataURL`, extraindo o conteúdo em Base64 e enviando diretamente na requisição para a API do Gemini por meio do suporte nativo a documentos (`inline_data` com `mime_type: "application/pdf"`), acompanhado do prompt de resumo da Skill.
- **Validação e limites**:
  - Validar a extensão/MIME do arquivo e exibir mensagem amigável caso o usuário tente anexar um formato não suportado.
  - Definir um limite prático de tamanho (por exemplo, ~15 a 20 MB) para evitar travamentos de memória em celulares e respeitar o limite de payload direto da API do Gemini, informando o usuário caso o arquivo ultrapasse o máximo recomendado.
- **Nome sugerido ao baixar `.md`**: quando o resumo vier de um arquivo anexado (ex.: `artigo.pdf`), o botão **Baixar .md** poderá sugerir automaticamente o nome `resumo_artigo.md`, seguindo o padrão da Skill original.

---

## 2. Ajuste de Tamanho do Resumo

Dar controle ao usuário sobre o nível de profundidade da síntese antes de clicar em **Resumir**.

### Seletor visual na interface
- Um seletor segmentado de 3 botões/opções posicionado logo acima do botão **Resumir** (com visual acessível por toque no celular):
  1. **Curto**: entrega rápida e direta — exibe apenas a **Ideia Central** (1 frase) e **3 Pontos Principais** objetivos (sem ações recomendadas).
  2. **Médio** *(padrão selecionado)*: mantém exatamente o comportamento atual da v1.0 / `SKILL.md` — **Ideia Central** (1 frase), **3 a 5 Pontos Principais** e **Ações Recomendadas** (quando houver).
  3. **Detalhado**: análise completa e aprofundada — exibe **Ideia Central**, **Subtítulos / Seções temáticas** organizando os argumentos do texto, **Pontos Principais** mais completos e **Ações Recomendadas** detalhadas.

### Adaptação do prompt, esquema e renderização
- **Instruções dinâmicas e esquema JSON (`responseSchema`)**:
  - O prompt enviado ao Gemini e a definição do JSON estruturado passarão a incluir um campo curto de **`titulo`** (para identificar o resumo no histórico) e, no modo **Detalhado**, um campo opcional **`secoesDetalhadas`** (lista de pares com subtítulo e parágrafo/tópicos explicativos).
  - As instruções do pedido variarão conforme o tamanho selecionado (*Curto*, *Médio* ou *Detalhado*), garantindo fidelidade estrita às regras de cada modo.
- **Renderização e exportação Markdown**:
  - A área de resultado exibirá apenas os blocos correspondentes ao modo escolhido (ocultando **Ações Recomendadas** no modo *Curto* e exibindo **Análise Detalhada por Tópicos** com subtítulos no modo *Detalhado*).
  - Tanto **Copiar resumo** quanto **Baixar .md** gerarão o Markdown já estruturado de acordo com o tamanho escolhido.

---

## 3. Histórico Local (Últimos 15 Resumos)

Permitir consultar, reutilizar e gerenciar resumos gerados anteriormente diretamente no dispositivo, mesmo offline.

### Armazenamento no navegador (`localStorage`)
- Salvar automaticamente cada novo resumo bem-sucedido em uma lista persistida no `localStorage` (em chave própria, separada da chave de API), mantendo no máximo os **15 resumos mais recentes** (ao inserir o 16º, o mais antigo é descartado automaticamente — política FIFO).
- **Estrutura leve por item** *(para não estourar a cota do `localStorage`, nunca armazenar o Base64 do PDF original)*:
  - identificador único (`id`);
  - **título automático** (gerado pelo Gemini a partir do conteúdo ou derivado do nome do arquivo/primeiras palavras do texto);
  - **data e hora** da geração;
  - **tamanho escolhido** (*Curto*, *Médio* ou *Detalhado*);
  - **origem** (ex.: `"Texto colado"` ou nome do arquivo anexado, como `"relatorio.pdf"`);
  - objeto com o resumo estruturado e o texto final em Markdown.

### Gaveta lateral "Histórico" (Drawer)
- **Botão no cabeçalho**: adicionar um botão **"Histórico"** (com contador discreto de itens salvos) ao lado do botão de Configurações.
- **Painel deslizante responsivo**: ao clicar, abre uma gaveta lateral (*drawer*) sobre a tela (adaptada tanto para desktop quanto para celular), fechável pelo botão `×`, clique no fundo escuro ou tecla `Escape`.
- **Ações em cada item do histórico**:
  - **Reabrir**: carrega imediatamente o resumo salvo na área principal de resultado e fecha a gaveta.
  - **Copiar**: copia o Markdown completo daquele item para a área de transferência com feedback visual (*"Copiado!"*).
  - **Excluir**: remove apenas aquele item específico do histórico.
- **Gerenciamento adicional**:
  - Estado vazio amigável quando ainda não houver resumos salvos.
  - Botão discreto **"Limpar histórico"** com confirmação para apagar todos os registros salvos de uma vez.

---

## 4. Impacto nos Arquivos e Atualização do PWA

Quando a implementação da v2 for aprovada, apenas os arquivos do app abaixo serão atualizados (sem adicionar bibliotecas externas ou servidor):

- **`index.html`**: inclusão da área de upload de arquivos (`.pdf`, `.txt`, `.md`), seletor de tamanho (*Curto / Médio / Detalhado*), bloco opcional de seções detalhadas no resultado, botão de Histórico no cabeçalho e gaveta lateral de Histórico.
- **`styles.css`**: estilos responsivos para a zona de anexo/drag-and-drop, chip de arquivo, seletor segmentado de 3 opções, subtítulos do modo Detalhado e gaveta lateral deslizante.
- **`app.js`**: leitura local de `.txt`/`.md`/`.pdf` em Base64 (`inline_data`), prompts e `responseSchema` por tamanho, geração de título automático, persistência FIFO dos últimos 15 resumos no `localStorage` e controle da gaveta de histórico.
- **`sw.js`**: atualização do nome do cache (ex.: de `resumidor-pwa-v1` para `resumidor-pwa-v2`) para garantir que usuários com o PWA já instalado recebam automaticamente a nova versão após o deploy no GitHub Pages.

### Checklist de verificação pós-implementação (v2)
1. Testar upload de `.txt`/`.md` e de `.pdf` (incluindo o arquivo `texto_complexo_teste_ia.pdf` do projeto) verificando o envio em `inline_data` e o nome sugerido no download `.md`.
2. Testar os 3 modos (*Curto*, *Médio* e *Detalhado*) conferindo estrutura visual e Markdown copiado.
3. Gerar e reabrir/copiar/excluir resumos no Histórico, validar o limite de 15 itens e confirmar que nenhum PDF em Base64 é gravado no `localStorage`.
4. Confirmar no navegador sem erros de console antes de publicar a nova versão no GitHub Pages.
