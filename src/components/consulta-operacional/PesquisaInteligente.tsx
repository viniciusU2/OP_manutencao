import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";

import {
  consultaOperacionalService,
  getApiErrorMessage,
} from "../../services/consultaOperacionalService";
import type {
  RagBuscaResponse,
  RagInfo,
  RagTrecho,
} from "../../types/consultaOperacional";
import {
  inputClass,
  normalizarParaBusca,
  Pill,
} from "./helpers";

const EXEMPLOS_PERGUNTAS = [
  "Como recompor a LT BJD–JAÍBA?",
  "Desligamento total da SE GOR",
  "Limites operacionais da área 500 kV Nordeste",
  "Como tratar falta de comunicação operacional?",
  "Energização de reator",
  "IO.PM da SE BJD",
];

const STOPWORDS_DESTAQUE = new Set([
  "a",
  "o",
  "as",
  "os",
  "ao",
  "aos",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "um",
  "uma",
  "uns",
  "umas",
  "e",
  "ou",
  "que",
  "para",
  "por",
  "com",
  "sem",
  "como",
  "qual",
  "quais",
  "quando",
  "onde",
  "porque",
  "pode",
  "podem",
  "deve",
  "devem",
  "fazer",
  "ser",
  "sao",
  "esta",
  "estao",
  "este",
  "isso",
  "isto",
  "seu",
  "sua",
  "seus",
  "suas",
  "mais",
  "menos",
  "muito",
  "pouco",
  "entao",
  "tambem",
  "apenas",
  "cada",
  "todo",
  "toda",
  "todos",
  "todas",
  "outro",
  "outra",
  "apos",
  "antes",
  "durante",
  "entre",
  "preciso",
  "quero",
  "saber",
  "realizar",
  "tratar",
  "existe",
  "ha",
]);

function extrairTermosDestaque(consulta: string): string[] {
  const normalizada = normalizarParaBusca(consulta)
    .replace(/[^a-z0-9.\s-]/g, " ")
    .replace(/[–—−]/g, "-");
  const termos: string[] = [];
  for (const bruto of normalizada.split(/\s+/)) {
    const termo = bruto.replace(/^[.-]+|[.-]+$/g, "");
    if (
      termo.length >= 2 &&
      !STOPWORDS_DESTAQUE.has(termo) &&
      !termos.includes(termo)
    ) {
      termos.push(termo);
    }
  }
  return termos;
}

function textoCorrespondeAoTermo(textoNorm: string, termo: string): boolean {
  if (!textoNorm || !termo) return false;
  if (termo.includes(".") || termo.includes("-")) {
    return (
      textoNorm.includes(termo) ||
      textoNorm.includes(termo.replace(/\./g, "-"))
    );
  }
  const prefixo =
    termo.length >= 5
      ? termo.slice(0, Math.max(5, termo.length - 3))
      : termo;
  const tokens = textoNorm.split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.some((token) =>
    prefixo.length >= 5 ? token.startsWith(prefixo) : token === prefixo,
  );
}

function destacarConteudo(conteudo: string, termos: string[]): ReactNode {
  if (!termos.length) return conteudo;
  const partes = conteudo.split(/(\s+)/);
  return partes.map((parte, indice) => {
    if (!parte || /^\s+$/.test(parte)) return parte;
    const normalizada = normalizarParaBusca(parte);
    const casou = termos.some((termo) =>
      textoCorrespondeAoTermo(normalizada, termo),
    );
    if (!casou) return parte;
    return (
      <mark
        key={`${indice}-${parte.slice(0, 12)}`}
        className="rounded bg-amber-200 px-0.5 text-slate-900"
      >
        {parte}
      </mark>
    );
  });
}

function rotuloModo(modo?: string | null): string {
  switch (modo) {
    case "hibrido_lexical_semantico":
      return "Busca híbrida (lexical + semântica)";
    case "lexical":
      return "Busca lexical";
    default:
      return "Pesquisa inteligente";
  }
}

function estiloModo(modo?: string | null): string {
  switch (modo) {
    case "hibrido_lexical_semantico":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "lexical":
      return "border-sky-200 bg-sky-50 text-sky-700";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
}

function percentual(valor?: number | null): number {
  if (typeof valor !== "number" || Number.isNaN(valor)) return 0;
  return Math.round(Math.max(0, Math.min(1, valor)) * 100);
}

function rotuloPagina(trecho: RagTrecho): string | null {
  if (!trecho.pagina_inicio) return null;
  if (trecho.pagina_fim && trecho.pagina_fim !== trecho.pagina_inicio) {
    return `p. ${trecho.pagina_inicio}–${trecho.pagina_fim}`;
  }
  return `p. ${trecho.pagina_inicio}`;
}

function urlSegura(valor?: string | null): string | null {
  if (!valor) return null;
  const texto = valor.trim();
  if (/^https?:\/\//i.test(texto)) return texto;
  return null;
}

interface PesquisaInteligenteProps {
  rag?: RagInfo | null;
  categoria: string;
  tema: string;
  idSubestacao: string;
  onAbrirPdf: (id: number, pagina?: number | null) => void;
  abrindoPdfId: number | null;
  onAbrirDocumento: (id: number) => void;
  onAbrirGuia: (id: number) => void;
  abrindoOrigem: string | null;
  versao: number;
}

export function PesquisaInteligente({
  rag,
  categoria,
  tema,
  idSubestacao,
  onAbrirPdf,
  abrindoPdfId,
  onAbrirDocumento,
  onAbrirGuia,
  abrindoOrigem,
  versao,
}: PesquisaInteligenteProps) {
  const [entrada, setEntrada] = useState("");
  const [consulta, setConsulta] = useState("");
  const [nonce, setNonce] = useState(0);
  const [limite, setLimite] = useState(10);
  const [resultado, setResultado] = useState<RagBuscaResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const indisponivel = Boolean(rag && !rag.habilitado);
  const chaveAtual = `${consulta}|${nonce}|${limite}|${categoria}|${tema}|${idSubestacao}|${versao}`;
  const [chaveConcluida, setChaveConcluida] = useState("");
  const carregando =
    Boolean(consulta.trim()) && !indisponivel && chaveConcluida !== chaveAtual;
  const modoAtual = resultado?.modo || rag?.modo;
  const termosDestaque = useMemo(
    () => extrairTermosDestaque(resultado?.consulta || consulta),
    [resultado?.consulta, consulta],
  );

  useEffect(() => {
    if (!consulta.trim() || indisponivel) return;
    let ativo = true;
    const chave = chaveAtual;
    const params: {
      q: string;
      limite: number;
      categoria?: string;
      tema?: string;
      id_subestacao?: number;
    } = { q: consulta.trim(), limite };
    if (categoria) params.categoria = categoria;
    if (tema) params.tema = tema;
    if (idSubestacao) params.id_subestacao = Number(idSubestacao);

    consultaOperacionalService
      .pesquisaInteligente(params)
      .then(({ data }) => {
        if (ativo) {
          setResultado(data);
          setErro(null);
        }
      })
      .catch((error) => {
        if (ativo) {
          setResultado(null);
          setErro(
            getApiErrorMessage(
              error,
              "Não foi possível realizar a pesquisa inteligente.",
            ),
          );
        }
      })
      .finally(() => {
        if (ativo) setChaveConcluida(chave);
      });

    return () => {
      ativo = false;
    };
  }, [chaveAtual, consulta, limite, categoria, tema, idSubestacao, indisponivel]);

  function executarPesquisa(valor: string) {
    const texto = valor.trim();
    if (!texto) {
      setEntrada("");
      setConsulta("");
      setResultado(null);
      setErro(null);
      setChaveConcluida("");
      return;
    }
    setEntrada(texto);
    if (texto === consulta) {
      setNonce((valorAtual) => valorAtual + 1);
    } else {
      setConsulta(texto);
    }
  }

  function submeter(event: FormEvent) {
    event.preventDefault();
    executarPesquisa(entrada);
  }

  function limparPesquisa() {
    setEntrada("");
    setConsulta("");
    setResultado(null);
    setErro(null);
    setChaveConcluida("");
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-white via-blue-50/50 to-slate-50 p-4 shadow-xs md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Sparkles size={19} />
            </span>
            <div>
              <h2 className="text-lg font-semibold leading-tight text-slate-900">
                Pesquisa inteligente
              </h2>
              <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-slate-500">
                Faça perguntas em linguagem natural ou informe códigos e termos
                técnicos. Os trechos retornados vêm apenas de documentos
                publicados e guias aprovados, com referência de código, título
                e página.
              </p>
            </div>
          </div>
          <Pill className={estiloModo(modoAtual)}>
            <Sparkles size={12} />
            {rotuloModo(modoAtual)}
          </Pill>
        </div>

        <form onSubmit={submeter} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={entrada}
              onChange={(event) => setEntrada(event.target.value)}
              disabled={indisponivel}
              placeholder="Ex.: Como recompor a LT BJD–JAÍBA? Qual o procedimento para desligamento total da SE GOR?"
              aria-label="Pergunta para a pesquisa inteligente"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-800 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
            />
            {entrada && (
              <button
                type="button"
                onClick={limparPesquisa}
                aria-label="Limpar pergunta"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <select
            aria-label="Quantidade de resultados da pesquisa inteligente"
            value={limite}
            disabled={indisponivel}
            onChange={(event) => setLimite(Number(event.target.value))}
            className={`${inputClass} h-11 sm:w-36`}
          >
            <option value={5}>5 resultados</option>
            <option value={10}>10 resultados</option>
            <option value={20}>20 resultados</option>
          </select>
          <button
            type="submit"
            disabled={carregando || indisponivel || !entrada.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Search size={16} />
            )}
            Pesquisar
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500">
            Exemplos de perguntas:
          </span>
          {EXEMPLOS_PERGUNTAS.map((exemplo) => (
            <button
              key={exemplo}
              type="button"
              disabled={indisponivel}
              onClick={() => executarPesquisa(exemplo)}
              className="rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] text-blue-700 shadow-xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exemplo}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
        <Info size={15} className="mt-0.5 shrink-0 text-amber-600" />
        <span>
          {resultado?.aviso ||
            "A pesquisa inteligente não gera respostas por IA: ela apenas localiza trechos com referências verificáveis. O conteúdo não substitui as instruções oficiais vigentes nem autoriza manobras."}
        </span>
      </div>

      {indisponivel ? (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" />
          <div>
            <p className="font-medium text-slate-800">
              Pesquisa inteligente indisponível no momento.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {rag?.descricao ||
                "A estrutura de trechos documentais ainda está em preparação."}
            </p>
          </div>
        </div>
      ) : carregando ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <Loader2 className="animate-spin text-blue-600" size={22} />
          <span>Procurando trechos nos documentos publicados e guias aprovados...</span>
          <span className="text-xs text-slate-400">
            A busca combina correspondência lexical e similaridade semântica.
          </span>
        </div>
      ) : erro ? (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Não foi possível concluir a pesquisa.</p>
            <p className="mt-1 text-xs">{erro}</p>
            <button
              type="button"
              onClick={() => executarPesquisa(consulta)}
              className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      ) : !consulta ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <Sparkles size={26} className="mx-auto text-blue-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Pergunte em linguagem natural ou busque por código, instalação ou
            assunto.
          </p>
          <p className="mx-auto mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
            Exemplos: “Como tratar falta de comunicação operacional?”,
            “Energização de reator na SE BJD” ou “RO-EP.BR.01.”. Os filtros de
            categoria, tema e instalação selecionados acima são aplicados à
            pesquisa.
          </p>
        </div>
      ) : resultado ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Trechos encontrados
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {resultado.total}{" "}
                {resultado.total === 1
                  ? "trecho relevante"
                  : "trechos relevantes"}{" "}
                para “{resultado.consulta}” · {rotuloModo(resultado.modo)}
              </p>
            </div>
            {resultado.trechos.length > 0 && (
              <span className="text-[11px] text-slate-400">
                Exibindo {resultado.trechos.length} de {resultado.total} ·
                ordenados por relevância
              </span>
            )}
          </div>

          {resultado.total === 0 || resultado.trechos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <Search size={26} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                Nenhum trecho com evidência suficiente foi encontrado.
              </p>
              <p className="mx-auto mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                {resultado.mensagem ||
                  "Tente termos mais específicos, um código documental ou ajuste os filtros aplicados."}
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                A pesquisa não inventa respostas: sem trecho correspondente,
                nenhum resultado é apresentado.
              </p>
            </div>
          ) : (
            <ol className="space-y-3">
              {resultado.trechos.map((trecho, indice) => {
                const ehDocumento = trecho.origem_tipo === "DOCUMENTO";
                const pagina = rotuloPagina(trecho);
                const linkOficial = urlSegura(
                  trecho.link_documento_oficial || trecho.url_externa,
                );
                const abrindoDetalhe =
                  abrindoOrigem ===
                  `${trecho.origem_tipo}-${trecho.origem_id}`;
                const abrindoArquivo =
                  ehDocumento && abrindoPdfId === trecho.origem_id;
                return (
                  <li
                    key={`${trecho.origem_tipo}-${trecho.origem_id}-${trecho.pagina_inicio ?? "s"}-${indice}`}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                            {indice + 1}
                          </span>
                          {trecho.codigo ? (
                            <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                              {trecho.codigo}
                            </span>
                          ) : (
                            <Pill className="border-emerald-200 bg-emerald-50 text-emerald-700">
                              Guia
                            </Pill>
                          )}
                          {trecho.categoria_label && (
                            <Pill className="border-sky-200 bg-sky-50 text-sky-700">
                              {trecho.categoria_label}
                            </Pill>
                          )}
                          {trecho.tema_label && (
                            <Pill className="border-violet-200 bg-violet-50 text-violet-700">
                              {trecho.tema_label}
                            </Pill>
                          )}
                          {trecho.revisao && (
                            <Pill className="border-slate-200 bg-slate-50 text-slate-600">
                              Rev. {trecho.revisao}
                            </Pill>
                          )}
                        </div>
                        <h4 className="mt-1.5 text-sm font-semibold leading-snug text-slate-800">
                          {trecho.titulo ||
                            trecho.referencia ||
                            "Documento operacional"}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          {pagina ? (
                            <span className="inline-flex items-center gap-1 font-medium text-blue-700">
                              <FileText size={12} /> {pagina}
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              Página não informada
                            </span>
                          )}
                          {trecho.orgao_emissor && (
                            <span>{trecho.orgao_emissor}</span>
                          )}
                          <span>
                            {ehDocumento
                              ? "Documento publicado"
                              : "Guia aprovado"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Pill className="border-blue-200 bg-blue-50 text-blue-700">
                          Relevância {percentual(trecho.score)}%
                        </Pill>
                        {typeof trecho.score_lexical === "number" &&
                          trecho.score_lexical > 0 && (
                            <Pill className="border-slate-200 bg-slate-50 text-slate-600">
                              Lexical {percentual(trecho.score_lexical)}%
                            </Pill>
                          )}
                        {typeof trecho.score_semantico === "number" &&
                          trecho.score_semantico > 0 && (
                            <Pill className="border-teal-200 bg-teal-50 text-teal-700">
                              Semântica {percentual(trecho.score_semantico)}%
                            </Pill>
                          )}
                      </div>
                    </div>

                    <blockquote className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2.5 text-xs leading-relaxed text-slate-700">
                      {destacarConteudo(trecho.conteudo, termosDestaque)}
                    </blockquote>

                    {(trecho.instalacoes?.length ?? 0) > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <Building2 size={12} className="shrink-0" />
                        <span className="font-medium text-slate-600">
                          Instalações:
                        </span>
                        {(trecho.instalacoes ?? []).slice(0, 6).map((nome) => (
                          <span
                            key={nome}
                            className="rounded-full border border-slate-200 bg-white px-2 py-0.5"
                          >
                            {nome}
                          </span>
                        ))}
                        {(trecho.instalacoes?.length ?? 0) > 6 && (
                          <span>
                            +{(trecho.instalacoes?.length ?? 0) - 6}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      {ehDocumento && trecho.tem_arquivo && (
                        <button
                          type="button"
                          onClick={() =>
                            onAbrirPdf(trecho.origem_id, trecho.pagina_inicio)
                          }
                          disabled={abrindoArquivo}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {abrindoArquivo ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <FileText size={13} />
                          )}
                          Abrir PDF{pagina ? ` (${pagina})` : ""}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          ehDocumento
                            ? onAbrirDocumento(trecho.origem_id)
                            : onAbrirGuia(trecho.origem_id)
                        }
                        disabled={abrindoDetalhe}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      >
                        {abrindoDetalhe ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Eye size={13} />
                        )}
                        {ehDocumento ? "Ver documento" : "Ver guia"}
                      </button>
                      {linkOficial && (
                        <a
                          href={linkOficial}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100"
                        >
                          <ExternalLink size={13} /> Abrir link oficial
                        </a>
                      )}
                      {ehDocumento && !trecho.tem_arquivo && !linkOficial && (
                        <span className="text-[11px] text-slate-400">
                          Documento sem PDF ou link cadastrado.
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <Sparkles size={26} className="mx-auto text-blue-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Pronto para pesquisar.
          </p>
        </div>
      )}
    </section>
  );
}
