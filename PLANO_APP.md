# Plano do Aplicativo Web (PWA) — Resumidor de Textos

Este documento descreve o plano para transformar as regras da skill `.agent/skills/resumidor-textos/SKILL.md` em um aplicativo web simples (Progressive Web App — PWA), utilizável tanto no computador quanto instalado na tela inicial do celular.

---

## 1. Arquitetura Simplificada

A proposta adota a arquitetura mais enxuta possível, **100% estática e executada no próprio navegador**, sem necessidade de backend próprio, banco de dados ou ferramentas de compilação (*build tools*):

- **Página única estática (*Single Page Application*)**: construída apenas com **HTML**, **CSS** e **JavaScript puro (Vanilla JS)**.
- **Sem servidor complexo**: todo o processamento de interface e a chamada para a IA acontecem diretamente no dispositivo do usuário (navegador do computador ou celular).
- **Funcionamento local e hospedagem gratuita**: pode ser testado localmente via servidor estático simples e publicado gratuitamente em qualquer serviço de páginas estáticas com HTTPS (como GitHub Pages, Netlify ou Vercel), garantindo acesso imediato pelo navegador do celular.

---

## 2. Organização da Interface (UI/UX)

A interface será pensada primeiro para telas pequenas (*mobile-first*), adaptando-se confortavelmente ao navegador do computador em uma única coluna centralizada:

1. **Cabeçalho simples**:
   - Nome do aplicativo (**Resumidor de Textos**).
   - Botão de **Configurações** (ícone de engrenagem) para abrir a tela/painel onde a chave de API é informada.
2. **Área de entrada de texto**:
   - Caixa de texto ampla (`textarea`) para colar o conteúdo a ser resumido, com indicação visual clara de onde colar o texto.
   - Botão secundário para **Limpar** o texto rapidamente.
   - Botão principal de destaque **"Resumir"**, que exibe um indicador de carregamento enquanto o resumo está sendo gerado e bloqueia cliques repetidos durante a requisição.
3. **Área de resultado formatada**:
   - Exibida logo abaixo após o processamento, seguindo exatamente a estrutura definida na skill `resumidor-textos`:
     - **Ideia Central**: 1 frase direta sintetizando o tema principal.
     - **Pontos Principais**: lista em tópicos com 3 a 5 pontos objetivos.
     - **Ações Recomendadas**: lista de próximos passos sugeridos, exibida apenas quando houver ações identificáveis no texto.
   - **Ações sobre o resultado**:
     - Botão **"Copiar resumo"**, que copia o resumo completo já formatado em Markdown para a área de transferência e mostra uma confirmação visual rápida (ex.: *"Copiado!"*).
     - Opcionalmente, um botão para baixar o resultado como arquivo `.md` (`resumo.md`), mantendo paridade com o comportamento da skill original.
4. **Mensagens de estado e erro amigáveis**:
   - Avisos claros caso o usuário clique em "Resumir" sem texto colado, sem chave de API configurada, sem conexão com a internet ou em caso de falha na resposta da API.

---

## 3. Como o App Vai Gerar o Resumo (Integração com a API do Gemini)

Em vez de manter um servidor intermediário para guardar segredos, o próprio usuário informa sua chave da API do Google Gemini diretamente no aplicativo:

- **Configuração na própria tela**: ao clicar no ícone de configurações, abre-se um painel simples com um campo para colar a **Chave de API do Gemini** (e, opcionalmente, selecionar um modelo rápido e econômico como padrão, por exemplo da família Gemini Flash), além de botões para **Salvar** e **Remover chave**.
- **Armazenamento local no navegador**: a chave é salva apenas no `localStorage` do navegador daquele dispositivo — ela nunca é enviada para servidores de terceiros além da própria API oficial do Google Gemini via HTTPS.
  - *Nota de segurança*: por ficar armazenada localmente no navegador, recomenda-se não salvar a chave em computadores públicos ou compartilhados e usar o botão de remover chave sempre que necessário.
- **Regras de resumo idênticas à skill**: ao clicar em **"Resumir"**, o aplicativo envia ao Gemini o texto colado acompanhado de instruções fixas derivadas de `.agent/skills/resumidor-textos/SKILL.md`, exigindo resposta estruturada com:
  1. **Ideia Central** (exatamente 1 frase);
  2. **Pontos Principais** (entre 3 e 5 tópicos);
  3. **Ações Recomendadas** (apenas se houver ações aplicáveis no texto).
- **Tratamento de falhas**: se a chave for inválida, a cota tiver sido excedida ou o dispositivo estiver offline, o aplicativo informa o motivo em linguagem simples e orienta o usuário a revisar as configurações.

---

## 4. Arquivos Mínimos para Funcionar como PWA

Para que o site seja reconhecido pelos navegadores móveis como um aplicativo instalável (**Adicionar à tela inicial**), o projeto precisará apenas dos seguintes arquivos na pasta raiz:

- `index.html`: estrutura da página única, referência ao `manifest.json`, metadados de visualização mobile (`viewport`), cor do tema e registro do Service Worker.
- `styles.css`: estilos visuais responsivos para desktop e celular, tipografia legível e formatação das seções do resumo.
- `app.js`: lógica de interface, salvamento/leitura da chave no `localStorage`, chamada HTTPS para a API do Gemini, renderização do resultado e ação de copiar resumo.
- `manifest.json`: arquivo de identidade do PWA, definindo:
  - nome completo e nome curto do app que aparecerá abaixo do ícone no celular;
  - modo de exibição `standalone` (abre como aplicativo próprio, sem a barra de endereço do navegador);
  - cores de fundo e de tema;
  - apontamento para o ícone principal.
- `icon.svg`: ícone vetorial simples e leve em formato SVG, usado pelo manifesto na tela inicial e na aba do navegador (podendo ser complementado futuramente por um PNG caso algum dispositivo específico exija).
- `sw.js` *(Service Worker mínimo)*: script leve para armazenar em cache os arquivos estáticos da interface (`index.html`, `styles.css`, `app.js`, `icon.svg`). Além de acelerar a abertura, o Service Worker é exigido pelo Chrome/Android para liberar a opção nativa de instalação do PWA (enquanto a geração de novos resumos continua dependendo de acesso à internet para consultar a API do Gemini).

### Requisitos para adicionar à tela inicial do celular
- **Conexão HTTPS**: navegadores só permitem instalar um PWA quando acessado via HTTPS (ou `localhost` no computador durante testes). Publicar a pasta estática no GitHub Pages, Netlify ou Vercel já fornece HTTPS automaticamente.
- **No Android (Chrome/Edge)**: abrir o link do app e tocar no banner *"Adicionar à tela inicial"* / *"Instalar aplicativo"* no menu do navegador.
- **No iPhone/iPad (Safari)**: abrir o link do app, tocar no botão **Compartilhar** e selecionar **"Adicionar à Tela de Início"**.
