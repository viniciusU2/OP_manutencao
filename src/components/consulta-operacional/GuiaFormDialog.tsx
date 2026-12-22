import { useEffect, useState, type FormEvent } from "react";
import { BookOpenCheck, Loader2, Save } from "lucide-react";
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
  ConsultaDocumento,
  GuiaPayload,
  InstalacaoResumo,
  OpcoesConsultaOperacional,
} from "../../types/consultaOperacional";
import { inputClass, labelClass, textareaClass } from "./helpers";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guiaId: number | null;
  opcoes: OpcoesConsultaOperacional | null;
  instalacoes: InstalacaoResumo[];
  onSaved: () => void;
}

interface GuiaFormState {
  titulo: string;
  tema: string;
  descricao: string;
  situacao_operacional: string;
  informacoes_principais: string;
  referencias_paginas: string;
  restricoes_observacoes: string;
  link_documento_oficial: string;
  palavras_chave: string;
  status: string;
  instalacoes_ids: number[];
  documentos_ids: number[];
}

const estadoInicial = (): GuiaFormState => ({
  titulo: "",
  tema: "",
  descricao: "",
  situacao_operacional: "",
  informacoes_principais: "",
  referencias_paginas: "",
  restricoes_observacoes: "",
  link_documento_oficial: "",
  palavras_chave: "",
  status: "RASCUNHO",
  instalacoes_ids: [],
  documentos_ids: [],
});

export function GuiaFormDialog({
  open,
  onOpenChange,
  guiaId,
  opcoes,
  instalacoes,
  onSaved,
}: Props) {
  const [form, setForm] = useState<GuiaFormState>(estadoInicial);
  const [documentos, setDocumentos] = useState<ConsultaDocumento[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setCarregando(true);

    const carregarDocumentos = consultaOperacionalService.listarDocumentos();
    const carregarGuia =
      guiaId == null
        ? Promise.resolve(null)
        : consultaOperacionalService.obterGuia(guiaId);

    Promise.all([carregarDocumentos, carregarGuia])
      .then(([respDocumentos, respGuia]) => {
        if (!ativo) return;
        setDocumentos(respDocumentos.data ?? []);
        const guia = respGuia?.data;
        if (!guia) {
          setForm(estadoInicial());
          return;
        }
        setForm({
          titulo: guia.titulo ?? "",
          tema: guia.tema ?? "",
          descricao: guia.descricao ?? "",
          situacao_operacional: guia.situacao_operacional ?? "",
          informacoes_principais: guia.informacoes_principais ?? "",
          referencias_paginas: guia.referencias_paginas ?? "",
          restricoes_observacoes: guia.restricoes_observacoes ?? "",
          link_documento_oficial: guia.link_documento_oficial ?? "",
          palavras_chave: (guia.palavras_chave ?? []).join(", "),
          status: guia.status ?? "RASCUNHO",
          instalacoes_ids: (guia.instalacoes ?? []).map(
            (instalacao) => instalacao.id_subestacao,
          ),
          documentos_ids: (guia.documentos_referencia ?? []).map(
            (documento) => documento.id_documento,
          ),
        });
      })
      .catch((error) => {
        toast.error(
          getApiErrorMessage(error, "Não foi possível carregar o guia."),
        );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [open, guiaId]);

  function atualizar<K extends keyof GuiaFormState>(
    campo: K,
    valor: GuiaFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  function alternarLista(campo: "instalacoes_ids" | "documentos_ids", id: number) {
    setForm((prev) => ({
      ...prev,
      [campo]: prev[campo].includes(id)
        ? prev[campo].filter((item) => item !== id)
        : [...prev[campo], id],
    }));
  }

  async function salvar(event: FormEvent) {
    event.preventDefault();
    if (!form.titulo.trim() || !form.descricao.trim()) {
      toast.error("Preencha o título e a descrição do procedimento.");
      return;
    }

    const payload: GuiaPayload = {
      titulo: form.titulo.trim(),
      tema: form.tema || null,
      descricao: form.descricao.trim(),
      situacao_operacional: form.situacao_operacional.trim() || null,
      informacoes_principais: form.informacoes_principais.trim() || null,
      referencias_paginas: form.referencias_paginas.trim() || null,
      restricoes_observacoes: form.restricoes_observacoes.trim() || null,
      link_documento_oficial: form.link_documento_oficial.trim() || null,
      palavras_chave: form.palavras_chave
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
      instalacoes_ids: form.instalacoes_ids,
      documentos_ids: form.documentos_ids,
      status: form.status,
    };

    setSalvando(true);
    try {
      if (guiaId == null) {
        await consultaOperacionalService.criarGuia(payload);
        toast.success("Guia cadastrado com sucesso.");
      } else {
        await consultaOperacionalService.atualizarGuia(guiaId, payload);
        toast.success("Guia atualizado com sucesso.");
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Não foi possível salvar o guia."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {guiaId == null
              ? "Novo guia de consulta operacional"
              : "Editar guia de consulta operacional"}
          </DialogTitle>
          <DialogDescription>
            Resumo fundamentado em documentos oficiais vigentes. Não invente
            sequências de manobras ou instruções: cite as referências exatas.
          </DialogDescription>
        </DialogHeader>

        {carregando ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="animate-spin" size={18} /> Carregando guia...
          </div>
        ) : (
          <form onSubmit={salvar} className="space-y-5">
            <section className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass} htmlFor="guia-titulo">
                  Título do guia *
                </label>
                <input
                  id="guia-titulo"
                  className={inputClass}
                  value={form.titulo}
                  onChange={(e) => atualizar("titulo", e.target.value)}
                  placeholder="Ex.: Recomposição de linha de transmissão"
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="guia-tema">
                  Tema operacional
                </label>
                <select
                  id="guia-tema"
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
                <label className={labelClass} htmlFor="guia-status">
                  Status de aprovação
                </label>
                <select
                  id="guia-status"
                  className={inputClass}
                  value={form.status}
                  onChange={(e) => atualizar("status", e.target.value)}
                >
                  {(opcoes?.status_guia ?? []).map((status) => (
                    <option key={status.key} value={status.key}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Apenas guias aprovados ficam visíveis para operadores.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="guia-descricao">
                  Descrição do procedimento *
                </label>
                <textarea
                  id="guia-descricao"
                  className={`${textareaClass} min-h-24`}
                  value={form.descricao}
                  onChange={(e) => atualizar("descricao", e.target.value)}
                  placeholder="O que o procedimento estabelece, com base no documento oficial"
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="guia-situacao">
                  Situação operacional a que se aplica
                </label>
                <textarea
                  id="guia-situacao"
                  className={`${textareaClass} min-h-20`}
                  value={form.situacao_operacional}
                  onChange={(e) =>
                    atualizar("situacao_operacional", e.target.value)
                  }
                  placeholder="Ex.: desligamento intempestivo, perturbação, condição operativa especial"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="guia-info">
                  Principais informações que o operador deve consultar
                </label>
                <textarea
                  id="guia-info"
                  className={`${textareaClass} min-h-24`}
                  value={form.informacoes_principais}
                  onChange={(e) =>
                    atualizar("informacoes_principais", e.target.value)
                  }
                  placeholder="Pontos de atenção objetivos, sem substituir o documento oficial"
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="guia-referencias">
                    Referências de páginas e itens
                  </label>
                  <textarea
                    id="guia-referencias"
                    className={`${textareaClass} min-h-20`}
                    value={form.referencias_paginas}
                    onChange={(e) =>
                      atualizar("referencias_paginas", e.target.value)
                    }
                    placeholder="Ex.: item 5.3.2, pág. 12"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="guia-restricoes">
                    Restrições e observações
                  </label>
                  <textarea
                    id="guia-restricoes"
                    className={`${textareaClass} min-h-20`}
                    value={form.restricoes_observacoes}
                    onChange={(e) =>
                      atualizar("restricoes_observacoes", e.target.value)
                    }
                    placeholder="Condições, impedimentos e observações do documento"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="guia-link">
                    Link do documento oficial
                  </label>
                  <input
                    id="guia-link"
                    className={inputClass}
                    value={form.link_documento_oficial}
                    onChange={(e) =>
                      atualizar("link_documento_oficial", e.target.value)
                    }
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="guia-palavras">
                    Palavras-chave
                  </label>
                  <input
                    id="guia-palavras"
                    className={inputClass}
                    value={form.palavras_chave}
                    onChange={(e) =>
                      atualizar("palavras_chave", e.target.value)
                    }
                    placeholder="Separadas por vírgula"
                  />
                </div>
              </div>
            </section>

            <section>
              <span className={labelClass}>Instalações envolvidas</span>
              {instalacoes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma instalação ativa cadastrada.
                </p>
              ) : (
                <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 md:grid-cols-3">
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
                          alternarLista(
                            "instalacoes_ids",
                            instalacao.id_subestacao,
                          )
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

            <section>
              <span className={labelClass}>Documentos de referência</span>
              {documentos.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhum documento cadastrado na biblioteca.
                </p>
              ) : (
                <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  {documentos.map((documento) => (
                    <label
                      key={documento.id_documento}
                      className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-sm text-slate-700 hover:bg-white"
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-blue-600"
                        checked={form.documentos_ids.includes(
                          documento.id_documento,
                        )}
                        onChange={() =>
                          alternarLista(
                            "documentos_ids",
                            documento.id_documento,
                          )
                        }
                      />
                      <span className="min-w-0">
                        <strong className="font-semibold">
                          {documento.codigo}
                        </strong>{" "}
                        — {documento.titulo}
                        <span className="ml-2 text-[11px] text-slate-400">
                          {documento.categoria_label} · {documento.status_label}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </section>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <BookOpenCheck size={16} className="mt-0.5 shrink-0" />
              <span>
                O guia é um apoio de consulta. Prevalecem sempre as instruções
                oficiais vigentes; a aprovação deve ser feita por usuário
                autorizado após conferência nas referências documentais.
              </span>
            </div>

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
                {guiaId == null ? "Cadastrar guia" : "Salvar alterações"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
