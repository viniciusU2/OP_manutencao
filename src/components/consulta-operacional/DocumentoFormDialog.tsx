import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Paperclip, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  consultaOperacionalService,
  getApiErrorMessage,
} from "../../services/consultaOperacionalService";
import type {
  InstalacaoResumo,
  OpcoesConsultaOperacional,
} from "../../types/consultaOperacional";
import {
  formatarTamanho,
  inputClass,
  labelClass,
  textareaClass,
} from "./helpers";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentoId: number | null;
  opcoes: OpcoesConsultaOperacional | null;
  instalacoes: InstalacaoResumo[];
  onSaved: () => void;
}

interface DocFormState {
  codigo: string;
  titulo: string;
  categoria: string;
  orgao_emissor: string;
  revisao: string;
  data_publicacao: string;
  vigencia_inicio: string;
  vigencia_fim: string;
  situacao: string;
  status: string;
  tema: string;
  descricao: string;
  palavras_chave: string;
  url_externa: string;
  conteudo_rag: string;
  permite_rag: boolean;
  instalacoes_ids: number[];
  remover_arquivo: boolean;
}

const estadoInicial = (): DocFormState => ({
  codigo: "",
  titulo: "",
  categoria: "PROCEDIMENTO_REDE_ONS",
  orgao_emissor: "ONS",
  revisao: "",
  data_publicacao: "",
  vigencia_inicio: "",
  vigencia_fim: "",
  situacao: "VIGENTE",
  status: "RASCUNHO",
  tema: "",
  descricao: "",
  palavras_chave: "",
  url_externa: "",
  conteudo_rag: "",
  permite_rag: true,
  instalacoes_ids: [],
  remover_arquivo: false,
});

export function DocumentoFormDialog({
  open,
  onOpenChange,
  documentoId,
  opcoes,
  instalacoes,
  onSaved,
}: Props) {
  const [form, setForm] = useState<DocFormState>(estadoInicial);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoAtual, setArquivoAtual] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setArquivo(null);
    setArquivoAtual(null);

    if (documentoId == null) {
      setForm(estadoInicial());
      setCarregando(false);
      return;
    }

    setCarregando(true);
    consultaOperacionalService
      .obterDocumento(documentoId)
      .then(({ data }) => {
        if (!ativo) return;
        setArquivoAtual(
          data.tem_arquivo
            ? data.arquivo_nome_original ?? "Arquivo PDF cadastrado"
            : null,
        );
        setForm({
          codigo: data.codigo ?? "",
          titulo: data.titulo ?? "",
          categoria: data.categoria ?? "PROCEDIMENTO_REDE_ONS",
          orgao_emissor: data.orgao_emissor ?? "",
          revisao: data.revisao ?? "",
          data_publicacao: data.data_publicacao?.slice(0, 10) ?? "",
          vigencia_inicio: data.vigencia_inicio?.slice(0, 10) ?? "",
          vigencia_fim: data.vigencia_fim?.slice(0, 10) ?? "",
          situacao: data.situacao ?? "VIGENTE",
          status: data.status ?? "RASCUNHO",
          tema: data.tema ?? "",
          descricao: data.descricao ?? "",
          palavras_chave: (data.palavras_chave ?? []).join(", "),
          url_externa: data.url_externa ?? "",
          conteudo_rag: data.conteudo_rag ?? "",
          permite_rag: data.permite_rag !== false,
          instalacoes_ids: (data.instalacoes ?? []).map(
            (instalacao) => instalacao.id_subestacao,
          ),
          remover_arquivo: false,
        });
      })
      .catch((error) => {
        toast.error(
          getApiErrorMessage(error, "Não foi possível carregar o documento."),
        );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [open, documentoId]);

  function atualizar<K extends keyof DocFormState>(
    campo: K,
    valor: DocFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  function alternarInstalacao(id: number) {
    setForm((prev) => ({
      ...prev,
      instalacoes_ids: prev.instalacoes_ids.includes(id)
        ? prev.instalacoes_ids.filter((item) => item !== id)
        : [...prev.instalacoes_ids, id],
    }));
  }

  function selecionarArquivo(file: File | null) {
    if (!file) {
      setArquivo(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Envie um arquivo PDF.");
      return;
    }
    if (file.size > 60 * 1024 * 1024) {
      toast.error("O arquivo deve ter no máximo 60 MB.");
      return;
    }
    setArquivo(file);
    setForm((prev) => ({ ...prev, remover_arquivo: false }));
  }

  async function salvar(event: FormEvent) {
    event.preventDefault();
    if (!form.codigo.trim() || !form.titulo.trim() || !form.categoria) {
      toast.error("Preencha código, título e categoria.");
      return;
    }
    if (
      form.vigencia_inicio &&
      form.vigencia_fim &&
      form.vigencia_fim < form.vigencia_inicio
    ) {
      toast.error("A vigência final não pode ser anterior à inicial.");
      return;
    }

    setSalvando(true);
    try {
      const fd = new FormData();
      fd.append("codigo", form.codigo.trim());
      fd.append("titulo", form.titulo.trim());
      fd.append("categoria", form.categoria);
      fd.append("orgao_emissor", form.orgao_emissor.trim());
      fd.append("revisao", form.revisao.trim());
      fd.append("data_publicacao", form.data_publicacao);
      fd.append("vigencia_inicio", form.vigencia_inicio);
      fd.append("vigencia_fim", form.vigencia_fim);
      fd.append("situacao", form.situacao);
      fd.append("status", form.status);
      fd.append("tema", form.tema);
      fd.append("descricao", form.descricao.trim());
      fd.append("palavras_chave", form.palavras_chave);
      fd.append("url_externa", form.url_externa.trim());
      fd.append("conteudo_rag", form.conteudo_rag);
      fd.append("permite_rag", form.permite_rag ? "true" : "false");
      fd.append("instalacoes_ids", JSON.stringify(form.instalacoes_ids));
      if (documentoId != null) {
        fd.append("remover_arquivo", form.remover_arquivo ? "true" : "false");
      }
      if (arquivo) {
        fd.append("arquivo", arquivo);
      }

      if (documentoId == null) {
        await consultaOperacionalService.criarDocumento(fd);
        toast.success("Documento cadastrado com sucesso.");
      } else {
        await consultaOperacionalService.atualizarDocumento(documentoId, fd);
        toast.success("Documento atualizado com sucesso.");
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível salvar o documento."),
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {documentoId == null ? "Novo documento" : "Editar documento"}
          </DialogTitle>
          <DialogDescription>
            Biblioteca documental da Central de Consulta Operacional. O
            histórico de revisões é preservado automaticamente a cada
            alteração.
          </DialogDescription>
        </DialogHeader>

        {carregando ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="animate-spin" size={18} /> Carregando
            documento...
          </div>
        ) : (
          <form onSubmit={salvar} className="space-y-5">
            <section className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="doc-codigo">
                  Código documental *
                </label>
                <input
                  id="doc-codigo"
                  className={inputClass}
                  value={form.codigo}
                  onChange={(e) => atualizar("codigo", e.target.value)}
                  placeholder="Ex.: RO-EP.BR.01"
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-revisao">
                  Revisão
                </label>
                <input
                  id="doc-revisao"
                  className={inputClass}
                  value={form.revisao}
                  onChange={(e) => atualizar("revisao", e.target.value)}
                  placeholder="Ex.: 51"
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass} htmlFor="doc-titulo">
                  Título *
                </label>
                <input
                  id="doc-titulo"
                  className={inputClass}
                  value={form.titulo}
                  onChange={(e) => atualizar("titulo", e.target.value)}
                  placeholder="Título do documento"
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-categoria">
                  Categoria documental *
                </label>
                <select
                  id="doc-categoria"
                  className={inputClass}
                  value={form.categoria}
                  onChange={(e) => atualizar("categoria", e.target.value)}
                >
                  {(opcoes?.categorias ?? []).map((categoria) => (
                    <option key={categoria.key} value={categoria.key}>
                      {categoria.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-tema">
                  Tema operacional (acesso rápido)
                </label>
                <select
                  id="doc-tema"
                  className={inputClass}
                  value={form.tema}
                  onChange={(e) => atualizar("tema", e.target.value)}
                >
                  <option value="">Sem tema específico</option>
                  {(opcoes?.temas ?? []).map((tema) => (
                    <option key={tema.key} value={tema.key}>
                      {tema.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-orgao">
                  Órgão emissor
                </label>
                <input
                  id="doc-orgao"
                  className={inputClass}
                  value={form.orgao_emissor}
                  onChange={(e) => atualizar("orgao_emissor", e.target.value)}
                  placeholder="Ex.: ONS"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-situacao">
                  Situação documental
                </label>
                <select
                  id="doc-situacao"
                  className={inputClass}
                  value={form.situacao}
                  onChange={(e) => atualizar("situacao", e.target.value)}
                >
                  {(opcoes?.situacoes ?? []).map((situacao) => (
                    <option key={situacao.key} value={situacao.key}>
                      {situacao.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-status">
                  Status de publicação
                </label>
                <select
                  id="doc-status"
                  className={inputClass}
                  value={form.status}
                  onChange={(e) => atualizar("status", e.target.value)}
                >
                  {(opcoes?.status_documento ?? []).map((status) => (
                    <option key={status.key} value={status.key}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Apenas documentos publicados ficam visíveis para operadores.
                </p>
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="doc-publicacao">
                  Data de publicação
                </label>
                <input
                  id="doc-publicacao"
                  type="date"
                  className={inputClass}
                  value={form.data_publicacao}
                  onChange={(e) =>
                    atualizar("data_publicacao", e.target.value)
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-vig-inicio">
                  Vigência inicial
                </label>
                <input
                  id="doc-vig-inicio"
                  type="date"
                  className={inputClass}
                  value={form.vigencia_inicio}
                  onChange={(e) =>
                    atualizar("vigencia_inicio", e.target.value)
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="doc-vig-fim">
                  Vigência final
                </label>
                <input
                  id="doc-vig-fim"
                  type="date"
                  className={inputClass}
                  value={form.vigencia_fim}
                  onChange={(e) => atualizar("vigencia_fim", e.target.value)}
                />
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="doc-descricao">
                  Descrição
                </label>
                <textarea
                  id="doc-descricao"
                  className={`${textareaClass} min-h-20`}
                  value={form.descricao}
                  onChange={(e) => atualizar("descricao", e.target.value)}
                  placeholder="Resumo objetivo do conteúdo do documento"
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="doc-palavras">
                    Palavras-chave
                  </label>
                  <input
                    id="doc-palavras"
                    className={inputClass}
                    value={form.palavras_chave}
                    onChange={(e) =>
                      atualizar("palavras_chave", e.target.value)
                    }
                    placeholder="Separadas por vírgula"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="doc-url">
                    URL externa do documento
                  </label>
                  <input
                    id="doc-url"
                    className={inputClass}
                    value={form.url_externa}
                    onChange={(e) => atualizar("url_externa", e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </section>

            <section>
              <span className={labelClass}>Instalações relacionadas</span>
              {instalacoes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma instalação ativa cadastrada.
                </p>
              ) : (
                <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 md:grid-cols-3">
                  {instalacoes.map((instalacao) => (
                    <label
                      key={instalacao.id_subestacao}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-sm text-slate-700 hover:bg-white"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-blue-600"
                        checked={form.instalacoes_ids.includes(
                          instalacao.id_subestacao,
                        )}
                        onChange={() =>
                          alternarInstalacao(instalacao.id_subestacao)
                        }
                      />
                      <span className="truncate" title={instalacao.nome}>
                        {instalacao.nome}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Paperclip size={15} /> Arquivo PDF
              </div>
              {arquivoAtual && !form.remover_arquivo && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                  <span>
                    Arquivo atual: <strong>{arquivoAtual}</strong>
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-rose-600">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-rose-600"
                      checked={form.remover_arquivo}
                      onChange={(e) =>
                        atualizar("remover_arquivo", e.target.checked)
                      }
                    />
                    Remover arquivo atual
                  </label>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => selecionarArquivo(e.target.files?.[0] ?? null)}
                  className="block w-full max-w-md text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-blue-700"
                />
                {arquivo && (
                  <span className="text-xs text-slate-500">
                    {arquivo.name} ({formatarTamanho(arquivo.size)})
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Somente PDF, até 60 MB. O arquivo também pode ser substituído
                mantendo-se a URL externa.
              </p>
            </section>

            <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-blue-600"
                  checked={form.permite_rag}
                  onChange={(e) => atualizar("permite_rag", e.target.checked)}
                />
                Permitir uso do conteúdo na busca inteligente (RAG)
              </label>
              <div className="mt-3">
                <label className={labelClass} htmlFor="doc-rag">
                  Conteúdo textual para busca e RAG (opcional)
                </label>
                <textarea
                  id="doc-rag"
                  className={`${textareaClass} min-h-28 font-mono text-xs`}
                  value={form.conteudo_rag}
                  onChange={(e) => atualizar("conteudo_rag", e.target.value)}
                  placeholder="Texto extraído do PDF ou trechos autorizados do documento. Se vazio, será usada a descrição."
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  A IA está em fase de preparação e não substitui instruções
                  oficiais nem autoriza manobras.
                </p>
              </div>
            </section>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={salvando}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 text-white hover:bg-blue-700"
                disabled={salvando}
              >
                {salvando ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Save size={16} />
                )}
                {documentoId == null ? "Cadastrar documento" : "Salvar alterações"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
