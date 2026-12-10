# CineAtlas

Catálogo responsivo de seis filmes com notas, sinopses, elenco, resenhas e recomendação em destaque. A interface original em HTML semântico e Tailwind foi mantida e recebeu uma avaliação interativa por sessão.

## Execução

Requisitos: Node.js e npm instalados.

```bash
npm install
npm run build
```

Depois, sirva a pasta do projeto com um servidor HTTP local e abra `src/index.html`. O build gera `dist/script.js` e `dist/filmes.js`, carregados como módulos pelo HTML. `npm run dev` compila o TypeScript antes de iniciar o observador do CSS. No Docker Compose, o Nginx monta também `dist/` para servir os módulos compilados.

## Decisões

- `Filme` tipa os seis registros, com `readonly id`, nota pessoal opcional e aviso de conteúdo opcional. `Classificacao` limita os estados às três categorias exibidas na interface.
- Os dados originais de crítica e público continuam sendo a base da média de aprovação e da classificação. A nota submetida pela pessoa atualiza a nota do catálogo do filme e pode alterar a recomendação em destaque.
- A avaliação aceita valores de 0 a 10, valida filme e nota antes de alterar o estado e informa sucesso, erro ou estado vazio. As notas e o indicador de notas registradas vivem em memória na página atual.
- O DOM usa `textContent`, criação de opções e templates; elementos opcionais são verificados antes do uso. Os links internos, foco visível, layout Tailwind e avisos educativos em temas sensíveis foram preservados.
- `dist/` contém a saída compilada carregada pelo HTML; `versao-encontro-15/` contém uma cópia dos arquivos rastreados no commit anterior à migração.

## Verificação

```bash
npm run check
```

O comando executa o TypeScript em modo estrito, sem gerar arquivos. Também é possível verificar o build completo com `npm run build`.

Roteiro manual da interação: enviar o formulário vazio; tentar nota fora do intervalo; selecionar um filme e enviar nota válida; conferir a mudança no card, na recomendação e no indicador “Notas desta sessão”; navegar pelos campos e enviar usando apenas o teclado. Confira também os seis links de detalhes e a exibição do aviso de conteúdo nos filmes sinalizados.
