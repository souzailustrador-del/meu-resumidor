---
name: resumidor-textos
description: >-
  Use esta skill sempre que o usuário pedir para resumir um arquivo .txt ou .md
  presente na pasta do projeto, gerando um resumo estruturado e salvando-o
  automaticamente em formato Markdown.
---

# Resumidor de Textos

## Quando usar
Sempre que o usuário solicitar o resumo de um arquivo `.txt` ou `.md` localizado nesta pasta ou projeto.

## Procedimento

1. **Ler o arquivo original**: Leia integralmente o conteúdo do arquivo `.txt` ou `.md` indicado pelo usuário.
2. **Gerar o resumo estruturado**: Elabore um resumo claro em Markdown contendo as seguintes seções:
   - **Ideia Central**: exatamente 1 frase sintetizando o tema principal do texto.
   - **Pontos Principais**: de 3 a 5 tópicos (bullet points) objetivos com as informações mais relevantes.
   - **Ações Recomendadas**: lista de próximos passos ou ações sugeridas (incluir apenas se houver ações identificáveis no texto; caso contrário, omitir a seção ou indicar que não há ações aplicáveis).
3. **Salvar automaticamente o resultado**: Crie um novo arquivo Markdown chamado `resumo_[nome-do-arquivo-original].md` na mesma pasta do arquivo original, utilizando o nome base do arquivo sem duplicar a extensão (por exemplo, `notas.txt` -> `resumo_notas.md` e `artigo.md` -> `resumo_artigo.md`).
4. **Confirmar ao usuário**: Informe o caminho do arquivo de resumo criado.
