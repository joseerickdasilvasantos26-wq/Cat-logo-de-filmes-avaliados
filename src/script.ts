import filmesCatalogo, { type Classificacao, type Filme } from "./filmes.js";

type ResultadoValidacao =
  | { valido: true; filmeId: number; nota: number }
  | { valido: false; mensagem: string };

interface IndicadoresFilme {
  mediaAprovacao: number;
  quantidadeAvaliacoes: number;
  classificacao: { nome: Classificacao; classes: string };
}

const formatoNumero = new Intl.NumberFormat("pt-BR");
const formatoPercentual = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});
const estilosClassificacao: Record<Classificacao, string> = {
  "Muito recomendado": "border-emerald-300 bg-emerald-100 text-emerald-800",
  Recomendado: "border-sky-300 bg-sky-100 text-sky-800",
  Mediano: "border-stone-300 bg-stone-100 text-stone-700",
};

// O estado começa com os seis registros originais e mantém a nota da sessão em memória.
let estadoFilmes: Filme[] = filmesCatalogo.map((filme) => ({ ...filme }));

function elementoObrigatorio<T extends Element>(seletor: string): T {
  const elemento = document.querySelector<T>(seletor);
  if (!elemento) throw new Error(`Elemento obrigatório não encontrado: ${seletor}`);
  return elemento;
}

function definirTexto(seletor: string, valor: string): void {
  elementoObrigatorio<HTMLElement>(seletor).textContent = valor;
}

function calcularMedia(valores: readonly number[]): number {
  if (valores.length === 0) return 0;
  return valores.reduce((soma, valor) => soma + valor, 0) / valores.length;
}

function classificarFilme(
  mediaAprovacao: number,
  ajusteEditorial?: Classificacao,
): IndicadoresFilme["classificacao"] {
  const nome: Classificacao = ajusteEditorial ??
    (mediaAprovacao >= 90
      ? "Muito recomendado"
      : mediaAprovacao >= 75
        ? "Recomendado"
        : "Mediano");
  return { nome, classes: estilosClassificacao[nome] };
}

function calcularIndicadores(filme: Filme): IndicadoresFilme {
  const mediaAprovacao = calcularMedia([filme.criticScore, filme.audienceScore]);
  const quantidadeAvaliacoes = filme.criticReviews + filme.audienceRatingCount +
    (filme.userRating === undefined ? 0 : 1);
  return {
    mediaAprovacao,
    quantidadeAvaliacoes,
    classificacao: classificarFilme(mediaAprovacao, filme.recommendationOverride),
  };
}

function formatarAprovacao(media: number): string {
  return `${formatoPercentual.format(media)}%`;
}

function formatarQuantidadeAvaliacoes(quantidade: number): string {
  return `Mais de ${formatoNumero.format(quantidade)} avaliações contabilizadas`;
}

function criarCard(filme: Filme): DocumentFragment {
  const template = elementoObrigatorio<HTMLTemplateElement>("#template-filme");
  const card = template.content.cloneNode(true) as DocumentFragment;
  const indicadores = calcularIndicadores(filme);
  const nota = (filme.userRating ?? filme.rating).toFixed(1);
  const classificacao = card.querySelector<HTMLElement>("[data-filme-classificacao]");
  if (!classificacao) throw new Error("Classificação do card ausente no template.");

  const colocarNoCard = (seletor: string, texto: string): void => {
    const elemento = card.querySelector<HTMLElement>(seletor);
    if (!elemento) throw new Error(`Campo de card ausente: ${seletor}`);
    elemento.textContent = texto;
  };

  colocarNoCard("[data-filme-titulo]", filme.title);
  colocarNoCard("[data-filme-ano]", String(filme.year));
  colocarNoCard("[data-filme-diretor]", filme.director);
  colocarNoCard("[data-filme-sinopse]", filme.synopsis);
  colocarNoCard("[data-filme-nota]", nota);
  colocarNoCard("[data-filme-media]", formatarAprovacao(indicadores.mediaAprovacao));
  colocarNoCard(
    "[data-filme-total-avaliacoes]",
    formatarQuantidadeAvaliacoes(indicadores.quantidadeAvaliacoes),
  );
  classificacao.textContent = indicadores.classificacao.nome;
  classificacao.classList.add(...indicadores.classificacao.classes.split(" "));

  const imagem = card.querySelector<HTMLImageElement>("[data-filme-imagem]");
  const link = card.querySelector<HTMLAnchorElement>("[data-filme-link]");
  const notaContainer = card.querySelector<HTMLElement>("[data-filme-nota-container]");
  if (!imagem || !link || !notaContainer) throw new Error("Template do card incompleto.");
  imagem.src = filme.image;
  imagem.alt = `Pôster de ${filme.title}`;
  link.href = `detalhes.html?id=${filme.id}`;
  notaContainer.setAttribute("aria-label", `Nota do catálogo ${nota} de 10`);
  return card;
}

function renderizarColecao(filmes: readonly Filme[]): void {
  const lista = elementoObrigatorio<HTMLElement>("#lista-filmes");
  if (filmes.length === 0) {
    lista.textContent = "Nenhum filme corresponde à seleção atual.";
    return;
  }
  const cards = document.createDocumentFragment();
  filmes.forEach((filme) => cards.append(criarCard(filme)));
  lista.replaceChildren(cards);
}

function atualizarIndicadores(filmes: readonly Filme[]): void {
  const total = elementoObrigatorio<HTMLElement>("#total-filmes");
  const media = elementoObrigatorio<HTMLElement>("#media-geral");
  const classificacao = elementoObrigatorio<HTMLElement>("#classificacao-geral");
  const notasPessoais = elementoObrigatorio<HTMLElement>("#total-notas-pessoais");
  notasPessoais.textContent = String(filmes.filter((filme) => filme.userRating !== undefined).length).padStart(2, "0");
  total.textContent = String(filmes.length).padStart(2, "0");
  classificacao.className = "mt-2 inline-flex rounded-full border border-white/10 px-3 py-1 text-sm font-semibold";

  if (filmes.length === 0) {
    media.textContent = "—";
    classificacao.textContent = "Sem dados";
    return;
  }
  const mediaGeral = calcularMedia(filmes.map((filme) => calcularIndicadores(filme).mediaAprovacao));
  const resultado = classificarFilme(mediaGeral);
  media.textContent = formatarAprovacao(mediaGeral);
  classificacao.textContent = resultado.nome;
  classificacao.classList.add(...resultado.classes.split(" "));
}

function atualizarRecomendacao(filmes: readonly Filme[]): void {
  const alvo = elementoObrigatorio<HTMLElement>("#recomendacao");
  if (filmes.length === 0) {
    alvo.textContent = "Ainda não há filmes para recomendar.";
    return;
  }
  const escolhido = filmes.reduce((melhor, filme) =>
    (filme.userRating ?? filme.rating) > (melhor.userRating ?? melhor.rating) ? filme : melhor,
  );
  const template = elementoObrigatorio<HTMLTemplateElement>("#template-recomendacao");
  const conteudo = template.content.cloneNode(true) as DocumentFragment;
  const campos: [string, string][] = [
    ["[data-recomendacao-titulo]", escolhido.title],
    ["[data-recomendacao-ano]", String(escolhido.year)],
    ["[data-recomendacao-diretor]", escolhido.director],
    ["[data-recomendacao-nota]", (escolhido.userRating ?? escolhido.rating).toFixed(1)],
  ];
  campos.forEach(([seletor, texto]) => {
    const campo = conteudo.querySelector<HTMLElement>(seletor);
    if (!campo) throw new Error(`Campo de recomendação ausente: ${seletor}`);
    campo.textContent = texto;
  });
  alvo.replaceChildren(conteudo);
}

function atualizarEstado(filmeId: number, nota: number): Filme[] {
  estadoFilmes = estadoFilmes.map((filme) =>
    filme.id === filmeId ? { ...filme, userRating: nota } : filme,
  );
  renderizarColecao(estadoFilmes);
  atualizarIndicadores(estadoFilmes);
  atualizarRecomendacao(estadoFilmes);
  return estadoFilmes;
}

function validarAvaliacao(formulario: HTMLFormElement): ResultadoValidacao {
  const selecao = formulario.querySelector<HTMLSelectElement>("#filme-escolhido");
  const campoNota = formulario.querySelector<HTMLInputElement>("#nota-usuario");
  if (!selecao || !campoNota) return { valido: false, mensagem: "Não foi possível ler os campos do formulário." };
  if (selecao.value.trim() === "" || campoNota.value.trim() === "") {
    return { valido: false, mensagem: "Escolha um filme e informe uma nota." };
  }
  const filmeId = Number(selecao.value);
  const nota = campoNota.valueAsNumber;
  if (!Number.isFinite(filmeId) || !Number.isInteger(filmeId) || !Number.isFinite(nota)) {
    return { valido: false, mensagem: "Informe um filme válido e uma nota numérica." };
  }
  if (!estadoFilmes.some((filme) => filme.id === filmeId)) {
    return { valido: false, mensagem: "O filme selecionado não existe no catálogo." };
  }
  if (nota < 0 || nota > 10) {
    return { valido: false, mensagem: "A nota deve estar entre 0 e 10." };
  }
  return { valido: true, filmeId, nota };
}

function configurarFormularioAvaliacao(): void {
  const formulario = document.querySelector<HTMLFormElement>("#formulario-avaliacao");
  if (!formulario) return;
  const selecao = elementoObrigatorio<HTMLSelectElement>("#filme-escolhido");
  const placeholder = selecao.querySelector<HTMLOptionElement>('option[value=""]');
  selecao.replaceChildren(placeholder ?? new Option("Selecione um filme", ""));
  estadoFilmes.forEach((filme) => {
    const opcao = document.createElement("option");
    opcao.value = String(filme.id);
    opcao.textContent = filme.title;
    selecao.append(opcao);
  });
  formulario.addEventListener("submit", (evento: SubmitEvent) => {
    evento.preventDefault();
    const resultado = validarAvaliacao(formulario);
    const mensagem = elementoObrigatorio<HTMLElement>("#mensagem-avaliacao");
    if (!resultado.valido) {
      mensagem.textContent = resultado.mensagem;
      mensagem.className = "mt-3 text-sm text-rose-200";
      return;
    }
    atualizarEstado(resultado.filmeId, resultado.nota);
    mensagem.textContent = "Avaliação registrada nesta página. Os cards e a recomendação foram atualizados.";
    mensagem.className = "mt-3 text-sm text-emerald-200";
    formulario.reset();
  });
}

function renderizarCatalogo(): void {
  renderizarColecao(estadoFilmes);
  atualizarIndicadores(estadoFilmes);
  atualizarRecomendacao(estadoFilmes);
  configurarFormularioAvaliacao();
}

function renderizarDetalhes(filme: Filme): void {
  document.title = `${filme.title} | CineAtlas`;
  const imagem = elementoObrigatorio<HTMLImageElement>("#imagem-filme");
  imagem.src = filme.image;
  imagem.alt = `Pôster de ${filme.title}`;
  const campos: [string, string][] = [
    ["#titulo-filme", filme.title], ["#ano-filme", String(filme.year)],
    ["#duracao-filme", filme.runtime], ["#diretor-filme", filme.director],
    ["#sinopse-filme", filme.synopsis], ["#genero-filme", filme.genre],
    ["#genero-resumo", filme.genre], ["#nota-catalogo", filme.rating.toFixed(1)],
    ["#nota-critica", `${filme.criticScore}%`],
    ["#quantidade-criticas", `${filme.criticReviews} críticas contabilizadas`],
    ["#nota-publico", `${filme.audienceScore}%`],
    ["#quantidade-avaliacoes", `${filme.audienceRatings} avaliações do público`],
  ];
  campos.forEach(([seletor, valor]) => definirTexto(seletor, valor));
  const indicadores = calcularIndicadores(filme);
  definirTexto("#media-aprovacao", formatarAprovacao(indicadores.mediaAprovacao));
  definirTexto("#total-avaliacoes", formatarQuantidadeAvaliacoes(indicadores.quantidadeAvaliacoes));
  const classificacao = elementoObrigatorio<HTMLElement>("#classificacao-filme");
  classificacao.textContent = indicadores.classificacao.nome;
  classificacao.classList.add(...indicadores.classificacao.classes.split(" "));
  elementoObrigatorio<HTMLAnchorElement>("#fonte-notas").href = filme.ratingsSource;

  const aviso = document.querySelector<HTMLElement>("#aviso-conteudo");
  if (aviso && filme.contentNotice) {
    aviso.textContent = filme.contentNotice;
    aviso.hidden = false;
  }
  const elenco = document.createDocumentFragment();
  const templateAtor = elementoObrigatorio<HTMLTemplateElement>("#template-ator");
  filme.cast.forEach((ator) => {
    const item = templateAtor.content.cloneNode(true) as DocumentFragment;
    const nome = item.querySelector<HTMLElement>("[data-ator-nome]");
    const personagem = item.querySelector<HTMLElement>("[data-ator-personagem]");
    if (!nome || !personagem) throw new Error("Template de elenco incompleto.");
    nome.textContent = ator.name;
    personagem.textContent = ator.character;
    elenco.append(item);
  });
  elementoObrigatorio<HTMLElement>("#lista-elenco").replaceChildren(elenco);

  const resenhas = document.createDocumentFragment();
  const templateResenha = elementoObrigatorio<HTMLTemplateElement>("#template-resenha");
  filme.reviews.forEach((resenha) => {
    const item = templateResenha.content.cloneNode(true) as DocumentFragment;
    const titulo = item.querySelector<HTMLElement>("[data-resenha-titulo]");
    const texto = item.querySelector<HTMLElement>("[data-resenha-texto]");
    if (!titulo || !texto) throw new Error("Template de resenha incompleto.");
    titulo.textContent = resenha.title;
    texto.textContent = resenha.text;
    resenhas.append(item);
  });
  elementoObrigatorio<HTMLElement>("#lista-resenhas").replaceChildren(resenhas);
  elementoObrigatorio<HTMLElement>("#detalhes-filme").hidden = false;
}

const listaCatalogo = document.querySelector<HTMLElement>("#lista-filmes");
if (listaCatalogo) {
  renderizarCatalogo();
} else {
  const parametros = new URLSearchParams(window.location.search);
  const idFilme = Number(parametros.get("id"));
  const filmeEncontrado = estadoFilmes.find((filme) => filme.id === idFilme);
  if (filmeEncontrado) {
    renderizarDetalhes(filmeEncontrado);
  } else {
    const naoEncontrado = document.querySelector<HTMLElement>("#filme-nao-encontrado");
    if (naoEncontrado) naoEncontrado.hidden = false;
  }
}
