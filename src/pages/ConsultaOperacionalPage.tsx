import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  Building2,
  Cable,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  FolderOpen,
  History,
  Info,
  Layers,
  Loader2,
  Megaphone,
  Network,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCcw,
  Search,
  Settings2,
  Siren,
  Sparkles,
  Trash2,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import Container from "../components/Container";
import { useAuth } from "../context/AuthContext";
import {
  canDelete,
  canManageConsultaOperacional,
} from "../lib/permissions";
import {
  consultaOperacionalService,
  getApiErrorMessage,
} from "../services/consultaOperacionalService";
import type {
  BuscaConsultaResponse,
  ConsultaDocumento,
  ConsultaGuia,
  InstalacaoDetalhe,
  InstalacaoResumo,
  OpcoesConsultaOperacional,
} from "../types/consultaOperacional";
import { DocumentoFormDialog } from "../components/consulta-operacional/DocumentoFormDialog";
import { GuiaFormDialog } from "../components/consulta-operacional/GuiaFormDialog";
import { PesquisaInteligente } from "../components/consulta-operacional/PesquisaInteligente";
import { RevisoesDialog } from "../components/consulta-operacional/RevisoesDialog";
import {
  formatarData,
  formatarDataHora,
  formatarTamanho,
  InfoLinha,
  inputClass,
  Pill,
  situacaoBadgeClass,
  statusBadgeClass,
} from "../components/consulta-operacional/helpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";

const BUSCA_VAZIA: BuscaConsultaResponse = {
  termo: null,
  total_documentos: 0,
  total_guias: 0,
  documentos: [],
  guias: [],
};

const EXEMPLOS_BUSCA = [
  "RO-EP.BR.01.",
  "Recomposição BJD–JAÍBA",
  "Desligamento total SE GOR",
  "IO.PM da SE BJD",
  "Energização de reator",
];

const ICONE_CATEGORIA: Record<string, LucideIcon> = {
  PROCEDIMENTO_REDE_ONS: Layers,
  ROTINA_OPERACIONAL: ClipboardList,
  INSTRUCAO_OPERACAO: BookOpen,
  PROCEDIMENTO_INTERNO: FolderOpen,
  PROCEDIMENTO_EMERGENCIA: Siren,
  GUIA_CONSULTA_RAPIDA: BookOpenCheck,
};

const ESTILO_CATEGORIA: Record<string, string> = {
  PROCEDIMENTO_REDE_ONS: "border-sky-200 bg-sky-50 text-sky-700",
  ROTINA_OPERACIONAL: "border-indigo-200 bg-indigo-50 text-indigo-700",
  INSTRUCAO_OPERACAO: "border-blue-200 bg-blue-50 text-blue-700",
  PROCEDIMENTO_INTERNO: "border-slate-200 bg-slate-100 text-slate-700",
  PROCEDIMENTO_EMERGENCIA: "border-rose-200 bg-rose-50 text-rose-700",
  GUIA_CONSULTA_RAPIDA: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const ICONE_TEMA: Record<string, LucideIcon> = {
  recomposicao_linhas: Cable,
  recomposicao_subestacoes: Building2,
  desligamento_linhas: PowerOff,
  desligamento_total: Power,
  energizacao_equipamentos: Zap,
  intervencoes: Wrench,
  perturbacoes: Activity,
  comunicacao_operacional: Megaphone,
};

const ESTILO_TEMA: Record<string, string> = {
  recomposicao_linhas: "border-cyan-200 bg-cyan-50 text-cyan-700",
  recomposicao_subestacoes: "border-sky-200 bg-sky-50 text-sky-700",
  desligamento_linhas: "border-orange-200 bg-orange-50 text-orange-700",
  desligamento_total: "border-rose-200 bg-rose-50 text-rose-700",
  energizacao_equipamentos: "border-amber-200 bg-amber-50 text-amber-700",
  intervencoes: "border-violet-200 bg-violet-50 text-violet-700",
  perturbacoes: "border-red-200 bg-red-50 text-red-700",
  comunicacao_operacional: "border-teal-200 bg-teal-50 text-teal-700",
};

interface DocCardProps {
  documento: ConsultaDocumento;
  onOpen: (documento: ConsultaDocumento) => void;
  onAbrirPdf?: (id: number) => void;
  abrindoPdfId?: number | null;
  compacto?: boolean;
}

function DocumentoCard({
  documento,
  onOpen,
  onAbrirPdf,
  abrindoPdfId,
  compacto = false,
}: DocCardProps) {
  const abrindo = abrindoPdfId === documento.id_documento;
  if (compacto) {
    return (
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        <button
          type="button"
          onClick={() => onOpen(documento)}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {documento.codigo}
            </span>
            {documento.revisao && (
              <span className="text-[11px] text-slate-500">
                Rev. {documento.revisao}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm font-medium text-slate-800 hover:text-blue-700">
            {documento.titulo}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {documento.categoria_label}
            {documento.instalacoes.length > 0
              ? ` · ${documento.instalacoes.map((i) => i.nome).join(", ")}`
              : ""}
          </p>
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          {documento.tem_arquivo && onAbrirPdf && (
            <button
              type="button"
              onClick={() => onAbrirPdf(documento.id_documento)}
              disabled={abrindo}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              {abrindo ? (
                <Loader2 className="animate-spin" size={13} />
              ) : (
                <Eye size={13} />
              )}
              PDF
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <article
      onClick={() => onOpen(documento)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(documento);
        }
      }}
      role="button"
      tabIndex={0}
      className="group flex h-full cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white">
            {documento.codigo}
          </span>
          {documento.revisao && (
            <Pill className="border-slate-200 bg-slate-50 text-slate-600">
              Rev. {documento.revisao}
            </Pill>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Pill className={situacaoBadgeClass(documento.situacao)}>
            {documento.situacao_label}
          </Pill>
          {documento.status !== "PUBLICADO" && (
            <Pill className={statusBadgeClass(documento.status)}>
              {documento.status_label}
            </Pill>
          )}
        </div>
      </div>

      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
        {documento.titulo}
      </h3>

      <p className="mt-1 text-xs font-medium text-blue-700">
        {documento.categoria_label}
        {documento.tema_label ? ` · ${documento.tema_label}` : ""}
      </p>

      {documento.descricao && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {documento.descricao}
        </p>
      )}

      {documento.instalacoes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {documento.instalacoes.slice(0, 4).map((instalacao) => (
            <span
              key={instalacao.id_subestacao}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {instalacao.nome}
            </span>
          ))}
          {documento.instalacoes.length > 4 && (
            <span className="text-[11px] text-slate-400">
              +{documento.instalacoes.length - 4}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          {documento.orgao_emissor && <span>{documento.orgao_emissor}</span>}
          {documento.vigencia_inicio && (
            <span>Vigência: {formatarData(documento.vigencia_inicio)}</span>
          )}
          {documento.arquivo_tamanho ? (
            <span>PDF {formatarTamanho(documento.arquivo_tamanho)}</span>
          ) : null}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white">
            <Eye size={13} /> Detalhes
          </span>
          {documento.tem_arquivo && onAbrirPdf && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onAbrirPdf(documento.id_documento);
              }}
              disabled={abrindo}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              {abrindo ? (
                <Loader2 className="animate-spin" size={13} />
              ) : (
                <FileText size={13} />
              )}
              Abrir PDF
            </button>
          )}
          {documento.tem_url && documento.url_externa && (
            <a
              href={documento.url_externa}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <ExternalLink size={13} /> Link
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function GuiaCard({
  guia,
  onOpen,
}: {
  guia: ConsultaGuia;
  onOpen: (guia: ConsultaGuia) => void;
}) {
  return (
    <article
      onClick={() => onOpen(guia)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(guia);
        }
      }}
      role="button"
      tabIndex={0}
      className="group flex cursor-pointer flex-col rounded-xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/50 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          <BookOpenCheck size={13} />
          Guia de consulta
        </span>
        {guia.tema_label && (
          <Pill className="border-emerald-200 bg-emerald-50 text-emerald-700">
            {guia.tema_label}
          </Pill>
        )}
      </div>
      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-emerald-700">
        {guia.titulo}
      </h3>
      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
        {guia.descricao}
      </p>
      {guia.instalacoes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {guia.instalacoes.slice(0, 4).map((instalacao) => (
            <span
              key={instalacao.id_subestacao}
              className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200"
            >
              {instalacao.nome}
            </span>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px] text-slate-500">
        <span>
          {guia.documentos_referencia.length} documento
          {guia.documentos_referencia.length === 1 ? "" : "s"} de referência
        </span>
        <span className="font-semibold text-emerald-700">Abrir guia →</span>
      </div>
    </article>
  );
}

function SecaoHome({
  icone: Icone,
  titulo,
  descricao,
  children,
}: {
  icone: LucideIcon;
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700 shadow-xs">
          <Icone size={16} />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
          {descricao && (
            <p className="text-xs text-slate-500">{descricao}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

function DocumentoDetalheDialog({
  documento,
  onClose,
  onAbrirPdf,
  abrindoPdfId,
}: {
  documento: ConsultaDocumento | null;
  onClose: () => void;
  onAbrirPdf: (id: number) => void;
  abrindoPdfId: number | null;
}) {
  if (!documento) return null;
  const abrindo = abrindoPdfId === documento.id_documento;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
              {documento.codigo}
            </span>
            {documento.revisao && (
              <Pill className="border-slate-200 bg-slate-50 text-slate-600">
                Revisão {documento.revisao}
              </Pill>
            )}
            <Pill className={situacaoBadgeClass(documento.situacao)}>
              {documento.situacao_label}
            </Pill>
            <Pill className={statusBadgeClass(documento.status)}>
              {documento.status_label}
            </Pill>
          </div>
          <DialogTitle className="mt-2 text-lg leading-snug">
            {documento.titulo}
          </DialogTitle>
          <DialogDescription>
            {documento.categoria_label}
            {documento.tema_label ? ` · ${documento.tema_label}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-4">
            <InfoLinha rotulo="Órgão emissor">
              {documento.orgao_emissor || "—"}
            </InfoLinha>
            <InfoLinha rotulo="Data de publicação">
              {formatarData(documento.data_publicacao)}
            </InfoLinha>
            <InfoLinha rotulo="Vigência inicial">
              {formatarData(documento.vigencia_inicio)}
            </InfoLinha>
            <InfoLinha rotulo="Vigência final">
              {formatarData(documento.vigencia_fim)}
            </InfoLinha>
            <InfoLinha rotulo="Aprovado por">
              {documento.aprovado_por_nome || "—"}
            </InfoLinha>
            <InfoLinha rotulo="Aprovado em">
              {formatarDataHora(documento.aprovado_em)}
            </InfoLinha>
            <InfoLinha rotulo="Atualizado em">
              {formatarDataHora(documento.atualizado_em)}
            </InfoLinha>
            <InfoLinha rotulo="Arquivo">
              {documento.tem_arquivo
                ? `${documento.arquivo_nome_original || "PDF"}${documento.arquivo_tamanho ? ` (${formatarTamanho(documento.arquivo_tamanho)})` : ""}`
                : "Sem arquivo anexado"}
            </InfoLinha>
          </dl>

          {documento.instalacoes.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Instalações relacionadas
              </h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {documento.instalacoes.map((instalacao) => (
                  <span
                    key={instalacao.id_subestacao}
                    className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {instalacao.nome}
                    {instalacao.tensao_kv
                      ? ` · ${instalacao.tensao_kv} kV`
                      : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          {documento.descricao && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Descrição
              </h3>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {documento.descricao}
              </p>
            </div>
          )}

          {documento.palavras_chave.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Palavras-chave
              </h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {documento.palavras_chave.map((palavra) => (
                  <span
                    key={palavra}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                  >
                    {palavra}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {documento.tem_arquivo && (
              <button
                type="button"
                onClick={() => onAbrirPdf(documento.id_documento)}
                disabled={abrindo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {abrindo ? (
                  <Loader2 className="animate-spin" size={15} />
                ) : (
                  <FileText size={15} />
                )}
                Abrir documento PDF
              </button>
            )}
            {documento.tem_url && documento.url_externa && (
              <a
                href={documento.url_externa}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink size={15} /> Abrir link oficial
              </a>
            )}
            {!documento.tem_arquivo && !documento.tem_url && (
              <p className="text-sm text-slate-500">
                Este documento não possui arquivo PDF nem URL cadastrados.
              </p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              Documento oficial de referência. Em caso de divergência, prevalece
              a versão oficial vigente publicada pelo órgão emissor.
              {documento.tem_conteudo_rag && documento.permite_rag
                ? " O conteúdo textual está indexado para a pesquisa inteligente (RAG)."
                : ""}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GuiaDetalheDialog({
  guia,
  onClose,
  onAbrirPdf,
  abrindoPdfId,
}: {
  guia: ConsultaGuia | null;
  onClose: () => void;
  onAbrirPdf: (id: number) => void;
  abrindoPdfId: number | null;
}) {
  if (!guia) return null;
  const blocos: { rotulo: string; texto?: string | null }[] = [
    { rotulo: "Descrição do procedimento", texto: guia.descricao },
    { rotulo: "Situação operacional", texto: guia.situacao_operacional },
    {
      rotulo: "Principais informações para consulta",
      texto: guia.informacoes_principais,
    },
    {
      rotulo: "Referências de páginas e itens",
      texto: guia.referencias_paginas,
    },
    {
      rotulo: "Restrições e observações",
      texto: guia.restricoes_observacoes,
    },
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <Pill className="border-emerald-200 bg-emerald-50 text-emerald-700">
              <BookOpenCheck size={12} /> Guia de consulta operacional
            </Pill>
            <Pill className={statusBadgeClass(guia.status)}>
              {guia.status_label}
            </Pill>
            {guia.tema_label && (
              <Pill className="border-slate-200 bg-slate-50 text-slate-600">
                {guia.tema_label}
              </Pill>
            )}
          </div>
          <DialogTitle className="mt-2 text-lg leading-snug">
            {guia.titulo}
          </DialogTitle>
          <DialogDescription>
            Aprovado por {guia.aprovado_por_nome || "—"}
            {guia.aprovado_em
              ? ` em ${formatarDataHora(guia.aprovado_em)}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {blocos.map((bloco) =>
            bloco.texto ? (
              <div key={bloco.rotulo}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {bloco.rotulo}
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {bloco.texto}
                </p>
              </div>
            ) : null,
          )}

          {guia.instalacoes.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Instalações envolvidas
              </h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {guia.instalacoes.map((instalacao) => (
                  <span
                    key={instalacao.id_subestacao}
                    className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {instalacao.nome}
                  </span>
                ))}
              </div>
            </div>
          )}

          {guia.documentos_referencia.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Documentos de referência
              </h3>
              <div className="mt-1.5 space-y-1.5">
                {guia.documentos_referencia.map((documento) => (
                  <div
                    key={documento.id_documento}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {documento.codigo}
                      </span>
                      <span className="ml-2 text-sm font-medium text-slate-800">
                        {documento.titulo}
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {documento.categoria_label}
                        {documento.revisao
                          ? ` · Rev. ${documento.revisao}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      {documento.tem_arquivo && (
                        <button
                          type="button"
                          onClick={() => onAbrirPdf(documento.id_documento)}
                          disabled={abrindoPdfId === documento.id_documento}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                        >
                          {abrindoPdfId === documento.id_documento ? (
                            <Loader2 className="animate-spin" size={12} />
                          ) : (
                            <FileText size={12} />
                          )}
                          PDF
                        </button>
                      )}
                      {documento.url_externa && (
                        <a
                          href={documento.url_externa}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <ExternalLink size={12} /> Link
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {guia.link_documento_oficial && (
            <a
              href={guia.link_documento_oficial}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <ExternalLink size={15} /> Abrir documento oficial
            </a>
          )}

          {guia.palavras_chave.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Palavras-chave
              </h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {guia.palavras_chave.map((palavra) => (
                  <span
                    key={palavra}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                  >
                    {palavra}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>
              Este guia é um resumo de apoio à consulta. Prevalecem as
              instruções oficiais vigentes. O conteúdo não substitui a leitura
              do documento de referência nem autoriza manobras.
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface PdfPreview {
  id: number;
  codigo?: string;
  titulo?: string;
  nome?: string | null;
  url: string;
  paginaInicial?: number | null;
}

function PdfPreviewDialog({
  preview,
  onClose,
}: {
  preview: PdfPreview | null;
  onClose: () => void;
}) {
  if (!preview) return null;
  const urlExibicao =
    preview.paginaInicial && preview.paginaInicial > 0
      ? `${preview.url}#page=${preview.paginaInicial}`
      : preview.url;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[94vh] max-h-[94vh] flex-col sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="pr-8 text-base leading-snug">
            {preview.codigo ? `${preview.codigo} — ` : ""}
            {preview.titulo || preview.nome || "Visualização do documento"}
          </DialogTitle>
          <DialogDescription>
            {preview.nome
              ? `Arquivo PDF: ${preview.nome}`
              : "Arquivo PDF cadastrado na biblioteca"}
            {preview.paginaInicial && preview.paginaInicial > 0
              ? ` · Página ${preview.paginaInicial}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <a
            href={urlExibicao}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
          >
            <ExternalLink size={14} /> Abrir em nova aba
          </a>
          <span className="text-[11px] text-slate-500">
            Se o PDF não carregar nesta janela, use “Abrir em nova aba”.
          </span>
        </div>
        <iframe
          src={urlExibicao}
          title={`PDF ${preview.codigo || preview.nome || ""}`}
          className="min-h-0 w-full flex-1 rounded-lg border border-slate-200 bg-slate-100"
        />
      </DialogContent>
    </Dialog>
  );
}

function InstalacaoDialog({
  instalacao,
  onClose,
  onOpenDocumento,
  onOpenGuia,
  onAbrirPdf,
  onFiltrar,
  abrindoPdfId,
}: {
  instalacao: InstalacaoDetalhe;
  onClose: () => void;
  onOpenDocumento: (documento: ConsultaDocumento) => void;
  onOpenGuia: (guia: ConsultaGuia) => void;
  onAbrirPdf: (id: number) => void;
  onFiltrar: (id: number) => void;
  abrindoPdfId: number | null;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <Pill className="border-blue-200 bg-blue-50 text-blue-700">
              <Building2 size={12} />
              {instalacao.tipo_instalacao === "LINHA_TRANSMISSAO"
                ? "Linha de transmissão"
                : "Subestação"}
            </Pill>
            {instalacao.tensao_kv && (
              <Pill className="border-slate-200 bg-slate-50 text-slate-600">
                {instalacao.tensao_kv} kV
              </Pill>
            )}
          </div>
          <DialogTitle className="mt-2 text-lg">{instalacao.nome}</DialogTitle>
          <DialogDescription>
            {[instalacao.localizacao, instalacao.concessionaria]
              .filter(Boolean)
              .join(" · ") || "Instalação cadastrada no ENGVI"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-semibold text-slate-900">
                {instalacao.total_documentos}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Documentos
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-semibold text-slate-900">
                {instalacao.total_guias}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Guias
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-xl font-semibold text-slate-900">
                {instalacao.total_ativos}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Equipamentos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/subestacoes/${instalacao.id_subestacao}/unifilar`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Network size={15} /> Abrir unifilar
            </Link>
            <button
              type="button"
              onClick={() => onFiltrar(instalacao.id_subestacao)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
            >
              <Filter size={15} /> Filtrar documentos e guias
            </button>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Documentos da instalação
            </h3>
            {instalacao.documentos.length === 0 ? (
              <p className="mt-1.5 rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-slate-500">
                Nenhum documento publicado relacionado a esta instalação.
              </p>
            ) : (
              <div className="mt-1.5 space-y-1.5">
                {instalacao.documentos.map((documento) => (
                  <DocumentoCard
                    key={documento.id_documento}
                    documento={documento}
                    onOpen={onOpenDocumento}
                    onAbrirPdf={onAbrirPdf}
                    abrindoPdfId={abrindoPdfId}
                    compacto
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Guias de consulta da instalação
            </h3>
            {instalacao.guias.length === 0 ? (
              <p className="mt-1.5 rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-slate-500">
                Nenhum guia aprovado relacionado a esta instalação.
              </p>
            ) : (
              <div className="mt-1.5 space-y-1.5">
                {instalacao.guias.map((guia) => (
                  <button
                    key={guia.id_guia}
                    type="button"
                    onClick={() => onOpenGuia(guia)}
                    className="flex w-full items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2.5 text-left hover:bg-emerald-50"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-800">
                        {guia.titulo}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {guia.tema_label || "Guia de consulta operacional"}
                      </span>
                    </span>
                    <BookOpenCheck
                      size={15}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ConsultaOperacionalPage() {
  const { usuario } = useAuth();
  const podeGerenciar = canManageConsultaOperacional(usuario?.role);
  const podeExcluir = canDelete(usuario?.role);

  const [modo, setModo] = useState<"consulta" | "gerenciar">("consulta");
  const [vistaConsulta, setVistaConsulta] = useState<
    "biblioteca" | "inteligente"
  >("biblioteca");
  const [opcoes, setOpcoes] = useState<OpcoesConsultaOperacional | null>(null);
  const [instalacoes, setInstalacoes] = useState<InstalacaoResumo[]>([]);
  const [versao, setVersao] = useState(0);

  // Consulta
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tema, setTema] = useState("");
  const [instalacaoFiltro, setInstalacaoFiltro] = useState("");
  const [base, setBase] = useState<BuscaConsultaResponse>(BUSCA_VAZIA);
  const [busca, setBusca] = useState<BuscaConsultaResponse>(BUSCA_VAZIA);
  const [carregandoBusca, setCarregandoBusca] = useState(true);

  // Gerenciamento
  const [abaGestao, setAbaGestao] = useState<"documentos" | "guias">(
    "documentos",
  );
  const [buscaGestaoInput, setBuscaGestaoInput] = useState("");
  const [buscaGestao, setBuscaGestao] = useState("");
  const [filtroStatusDoc, setFiltroStatusDoc] = useState("");
  const [filtroStatusGuia, setFiltroStatusGuia] = useState("");
  const [docsGestao, setDocsGestao] = useState<ConsultaDocumento[]>([]);
  const [guiasGestao, setGuiasGestao] = useState<ConsultaGuia[]>([]);
  const [carregandoGestao, setCarregandoGestao] = useState(false);
  const [processandoId, setProcessandoId] = useState<string | null>(null);

  // Modais
  const [docSelecionado, setDocSelecionado] = useState<ConsultaDocumento | null>(
    null,
  );
  const [guiaSelecionada, setGuiaSelecionada] = useState<ConsultaGuia | null>(
    null,
  );
  const [instalacaoSelecionada, setInstalacaoSelecionada] =
    useState<InstalacaoDetalhe | null>(null);
  const [carregandoInstalacaoId, setCarregandoInstalacaoId] = useState<
    number | null
  >(null);
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [docFormId, setDocFormId] = useState<number | null>(null);
  const [guiaFormOpen, setGuiaFormOpen] = useState(false);
  const [guiaFormId, setGuiaFormId] = useState<number | null>(null);
  const [revisoesDocumento, setRevisoesDocumento] = useState<{
    id: number;
    codigo: string;
    titulo: string;
  } | null>(null);
  const [abrindoPdfId, setAbrindoPdfId] = useState<number | null>(null);
  const [abrindoOrigem, setAbrindoOrigem] = useState<string | null>(null);
  const [pdfPreview, setPdfPreview] = useState<PdfPreview | null>(null);

  useEffect(() => {
    if (!pdfPreview) return;
    const url = pdfPreview.url;
    return () => URL.revokeObjectURL(url);
  }, [pdfPreview]);

  const carregarBase = useCallback(async () => {
    try {
      const [respOpcoes, respInstalacoes, respBusca] = await Promise.all([
        consultaOperacionalService.opcoes(),
        consultaOperacionalService.instalacoes(),
        consultaOperacionalService.buscar({}),
      ]);
      setOpcoes(respOpcoes.data);
      setInstalacoes(respInstalacoes.data ?? []);
      setBase(respBusca.data ?? BUSCA_VAZIA);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Não foi possível carregar a Central de Consulta Operacional.",
        ),
      );
    }
  }, []);

  useEffect(() => {
    carregarBase();
  }, [carregarBase, versao]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQDebounced(q.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (modo !== "consulta" || vistaConsulta !== "biblioteca") return;
    let ativo = true;
    setCarregandoBusca(true);
    const params: {
      q?: string;
      categoria?: string;
      tema?: string;
      id_subestacao?: number;
    } = {};
    if (qDebounced) params.q = qDebounced;
    if (categoria) params.categoria = categoria;
    if (tema) params.tema = tema;
    if (instalacaoFiltro) params.id_subestacao = Number(instalacaoFiltro);

    consultaOperacionalService
      .buscar(params)
      .then(({ data }) => {
        if (ativo) setBusca(data ?? BUSCA_VAZIA);
      })
      .catch((error) => {
        if (ativo) {
          toast.error(
            getApiErrorMessage(error, "Não foi possível realizar a busca."),
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregandoBusca(false);
      });

    return () => {
      ativo = false;
    };
  }, [modo, vistaConsulta, qDebounced, categoria, tema, instalacaoFiltro, versao]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBuscaGestao(buscaGestaoInput.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [buscaGestaoInput]);

  const carregarGestao = useCallback(async () => {
    if (!podeGerenciar) return;
    setCarregandoGestao(true);
    try {
      const [respDocs, respGuias] = await Promise.all([
        consultaOperacionalService.listarDocumentos({
          busca: buscaGestao || undefined,
          status: filtroStatusDoc || undefined,
        }),
        consultaOperacionalService.listarGuias({
          busca: buscaGestao || undefined,
          status: filtroStatusGuia || undefined,
        }),
      ]);
      setDocsGestao(respDocs.data ?? []);
      setGuiasGestao(respGuias.data ?? []);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível carregar a gestão."),
      );
    } finally {
      setCarregandoGestao(false);
    }
  }, [
    podeGerenciar,
    buscaGestao,
    filtroStatusDoc,
    filtroStatusGuia,
  ]);

  useEffect(() => {
    if (modo === "gerenciar") {
      carregarGestao();
    }
  }, [modo, carregarGestao, versao]);

  const temFiltro = useMemo(
    () =>
      Boolean(qDebounced) ||
      Boolean(categoria) ||
      Boolean(tema) ||
      Boolean(instalacaoFiltro),
    [qDebounced, categoria, tema, instalacaoFiltro],
  );

  const contagemCategorias = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const cat of opcoes?.categorias ?? []) {
      contagem[cat.key] = base.documentos.filter(
        (doc) => doc.categoria === cat.key,
      ).length;
    }
    if ("GUIA_CONSULTA_RAPIDA" in contagem) {
      contagem.GUIA_CONSULTA_RAPIDA += base.guias.length;
    }
    return contagem;
  }, [base, opcoes]);

  const contagemTemas = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const item of opcoes?.temas ?? []) {
      const docs = base.documentos.filter((doc) => doc.tema === item.key).length;
      const guias = base.guias.filter((guia) => guia.tema === item.key).length;
      contagem[item.key] = docs + guias;
    }
    return contagem;
  }, [base, opcoes]);

  function limparFiltros() {
    setQ("");
    setQDebounced("");
    setCategoria("");
    setTema("");
    setInstalacaoFiltro("");
  }

  function submeterBusca(event: FormEvent) {
    event.preventDefault();
    setQDebounced(q.trim());
  }

  function localizarDocumento(id: number): ConsultaDocumento | undefined {
    const candidatos = [
      ...base.documentos,
      ...busca.documentos,
      ...docsGestao,
      ...(instalacaoSelecionada?.documentos ?? []),
    ];
    return candidatos.find((doc) => doc.id_documento === id);
  }

  async function abrirPdf(id: number, paginaInicial?: number | null) {
    setAbrindoPdfId(id);
    try {
      const { data } = await consultaOperacionalService.baixarArquivoDocumento(
        id,
      );
      const url = URL.createObjectURL(
        new Blob([data], { type: "application/pdf" }),
      );
      const doc = localizarDocumento(id);
      setPdfPreview({
        id,
        codigo: doc?.codigo,
        titulo: doc?.titulo,
        nome: doc?.arquivo_nome_original,
        url,
        paginaInicial:
          paginaInicial && paginaInicial > 0 ? paginaInicial : null,
      });
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível abrir o arquivo PDF."),
      );
    } finally {
      setAbrindoPdfId(null);
    }
  }

  async function abrirDocumentoPorId(id: number) {
    setAbrindoOrigem(`DOCUMENTO-${id}`);
    try {
      const { data } = await consultaOperacionalService.obterDocumento(id);
      setDocSelecionado(data);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível abrir o documento."),
      );
    } finally {
      setAbrindoOrigem(null);
    }
  }

  async function abrirGuiaPorId(id: number) {
    setAbrindoOrigem(`GUIA-${id}`);
    try {
      const { data } = await consultaOperacionalService.obterGuia(id);
      setGuiaSelecionada(data);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Não foi possível abrir o guia."));
    } finally {
      setAbrindoOrigem(null);
    }
  }

  async function abrirInstalacao(id: number) {
    setCarregandoInstalacaoId(id);
    try {
      const { data } = await consultaOperacionalService.instalacao(id);
      setInstalacaoSelecionada(data);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível carregar a instalação."),
      );
    } finally {
      setCarregandoInstalacaoId(null);
    }
  }

  function filtrarPorInstalacao(id: number) {
    setInstalacaoSelecionada(null);
    setInstalacaoFiltro(String(id));
    setCategoria("");
    setTema("");
    setQ("");
    setQDebounced("");
  }

  async function aprovarDocumento(documento: ConsultaDocumento) {
    const chave = `aprovar-doc-${documento.id_documento}`;
    setProcessandoId(chave);
    try {
      await consultaOperacionalService.aprovarDocumento(documento.id_documento);
      toast.success("Documento aprovado e publicado.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível aprovar o documento."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function alterarStatusDocumento(
    documento: ConsultaDocumento,
    novoStatus: string,
  ) {
    const chave = `status-doc-${documento.id_documento}`;
    setProcessandoId(chave);
    try {
      await consultaOperacionalService.alterarStatusDocumento(
        documento.id_documento,
        novoStatus,
      );
      toast.success("Status do documento atualizado.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível alterar o status."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function excluirDocumento(documento: ConsultaDocumento) {
    if (
      !window.confirm(
        `Excluir definitivamente o documento ${documento.codigo} — ${documento.titulo}? O histórico de revisões e o arquivo também serão removidos.`,
      )
    ) {
      return;
    }
    setProcessandoId(`excluir-doc-${documento.id_documento}`);
    try {
      await consultaOperacionalService.excluirDocumento(
        documento.id_documento,
      );
      toast.success("Documento excluído.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível excluir o documento."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function aprovarGuia(guia: ConsultaGuia) {
    setProcessandoId(`aprovar-guia-${guia.id_guia}`);
    try {
      await consultaOperacionalService.aprovarGuia(guia.id_guia);
      toast.success("Guia aprovado e disponibilizado aos operadores.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível aprovar o guia."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function alterarStatusGuia(guia: ConsultaGuia, novoStatus: string) {
    setProcessandoId(`status-guia-${guia.id_guia}`);
    try {
      await consultaOperacionalService.alterarStatusGuia(
        guia.id_guia,
        novoStatus,
      );
      toast.success("Status do guia atualizado.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível alterar o status."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function excluirGuia(guia: ConsultaGuia) {
    if (!window.confirm(`Excluir definitivamente o guia "${guia.titulo}"?`)) {
      return;
    }
    setProcessandoId(`excluir-guia-${guia.id_guia}`);
    try {
      await consultaOperacionalService.excluirGuia(guia.id_guia);
      toast.success("Guia excluído.");
      setVersao((v) => v + 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Não foi possível excluir o guia."),
      );
    } finally {
      setProcessandoId(null);
    }
  }

  const rotuloCategoriaAtiva =
    opcoes?.categorias.find((item) => item.key === categoria)?.label ?? "";
  const rotuloTemaAtivo =
    opcoes?.temas.find((item) => item.key === tema)?.label ?? "";
  const rotuloInstalacaoAtiva =
    instalacoes.find(
      (item) => String(item.id_subestacao) === instalacaoFiltro,
    )?.nome ?? "";

  const documentosExibidos = temFiltro ? busca.documentos : base.documentos;
  const guiasExibidas = temFiltro ? busca.guias : base.guias;
  const carregandoExibicao = temFiltro ? carregandoBusca : false;

  const modoRag = opcoes?.rag?.modo ?? "preparacao";
  const pesquisaDisponivel = Boolean(opcoes?.rag?.habilitado);
  const rotuloModoRag =
    modoRag === "hibrido_lexical_semantico"
      ? "Busca híbrida (lexical + semântica)"
      : modoRag === "lexical"
        ? "Busca lexical"
        : "Pesquisa inteligente em preparação";
  const estiloModoRag =
    modoRag === "hibrido_lexical_semantico"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : modoRag === "lexical"
        ? "border-sky-200 bg-sky-50 text-sky-700"
        : "border-amber-200 bg-amber-50 text-amber-700";

  const exibirLimparFiltros =
    vistaConsulta === "inteligente"
      ? Boolean(categoria || tema || instalacaoFiltro)
      : temFiltro;

  const filtrosSection = (
    <section className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
      <span className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Filter size={14} /> Filtros
      </span>
      <select
        aria-label="Filtrar por categoria"
        className={`${inputClass} w-auto min-w-44 flex-1 sm:flex-none`}
        value={categoria}
        onChange={(event) => setCategoria(event.target.value)}
      >
        <option value="">Todas as categorias</option>
        {(opcoes?.categorias ?? []).map((item) => (
          <option key={item.key} value={item.key}>
            {item.label}
          </option>
        ))}
      </select>
      <select
        aria-label="Filtrar por tema operacional"
        className={`${inputClass} w-auto min-w-44 flex-1 sm:flex-none`}
        value={tema}
        onChange={(event) => setTema(event.target.value)}
      >
        <option value="">Todos os temas</option>
        {(opcoes?.temas ?? []).map((item) => (
          <option key={item.key} value={item.key}>
            {item.label}
          </option>
        ))}
      </select>
      <select
        aria-label="Filtrar por instalação"
        className={`${inputClass} w-auto min-w-40 flex-1 sm:flex-none`}
        value={instalacaoFiltro}
        onChange={(event) => setInstalacaoFiltro(event.target.value)}
      >
        <option value="">Todas as instalações</option>
        {instalacoes.map((item) => (
          <option key={item.id_subestacao} value={item.id_subestacao}>
            {item.nome}
          </option>
        ))}
      </select>
      {exibirLimparFiltros && (
        <button
          type="button"
          onClick={limparFiltros}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
        >
          <X size={14} /> Limpar filtros
        </button>
      )}
      <span className="ml-auto hidden text-[11px] text-slate-400 md:inline">
        {vistaConsulta === "inteligente" ? (
          "Filtros aplicados à pesquisa inteligente"
        ) : (
          <>
            {base.documentos.length} documentos publicados ·{" "}
            {base.guias.length} guias aprovados
          </>
        )}
      </span>
    </section>
  );

  const abasConsulta = (
    <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => setVistaConsulta("biblioteca")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            vistaConsulta === "biblioteca"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <BookOpen size={15} /> Biblioteca
        </button>
        <button
          type="button"
          onClick={() => setVistaConsulta("inteligente")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            vistaConsulta === "inteligente"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Sparkles size={15} /> Pesquisa inteligente
        </button>
      </div>
      <Pill className={estiloModoRag} title={opcoes?.rag?.descricao}>
        <Sparkles size={12} /> {rotuloModoRag}
      </Pill>
    </section>
  );

  return (
    <Container>
      <div className="space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <BookOpen size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-semibold leading-tight text-slate-900">
                Central de Consulta Operacional
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Biblioteca operacional digital — documentos normativos,
                instruções de operação e guias de consulta.
              </p>
            </div>
          </div>

          {podeGerenciar && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setModo("consulta")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  modo === "consulta"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Search size={15} /> Consultar
              </button>
              <button
                type="button"
                onClick={() => setModo("gerenciar")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  modo === "gerenciar"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Settings2 size={15} /> Gerenciar
              </button>
            </div>
          )}
        </header>

        {modo === "consulta" ? (
          <>
            {abasConsulta}
            {vistaConsulta === "biblioteca" ? (
              <>
                <section className="rounded-2xl border border-blue-900/20 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 p-5 text-white shadow-sm md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">
                    O que você precisa consultar?
                  </h2>
                  <p className="text-xs text-blue-100/80">
                    Pesquise por código documental, instalação, equipamento,
                    assunto ou ocorrência.
                  </p>
                </div>
                {pesquisaDisponivel ? (
                  <button
                    type="button"
                    onClick={() => setVistaConsulta("inteligente")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-blue-50 transition hover:bg-white/20"
                  >
                    <Sparkles size={12} />
                    {modoRag === "hibrido_lexical_semantico"
                      ? "Pesquisa inteligente disponível (híbrida)"
                      : "Pesquisa inteligente disponível"}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-blue-50">
                    <Sparkles size={12} /> Pesquisa inteligente em preparação
                  </span>
                )}
              </div>

              <form onSubmit={submeterBusca} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    placeholder="Ex.: RO-EP.BR.01., Recomposição BJD–JAÍBA, Desligamento total SE GOR..."
                    aria-label="Pesquisa global na Central de Consulta Operacional"
                    className="h-12 w-full rounded-xl border border-white/20 bg-white pl-11 pr-10 text-sm text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-blue-300"
                  />
                  {q && (
                    <button
                      type="button"
                      onClick={() => {
                        setQ("");
                        setQDebounced("");
                      }}
                      aria-label="Limpar pesquisa"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-400"
                >
                  <Search size={17} /> Pesquisar
                </button>
              </form>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-blue-100/70">
                  Exemplos:
                </span>
                {EXEMPLOS_BUSCA.map((exemplo) => (
                  <button
                    key={exemplo}
                    type="button"
                    onClick={() => {
                      setQ(exemplo);
                      setQDebounced(exemplo);
                      setCategoria("");
                      setTema("");
                      setInstalacaoFiltro("");
                    }}
                    className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] text-blue-50 transition hover:bg-white/20"
                  >
                    {exemplo}
                  </button>
                ))}
              </div>
            </section>

            {filtrosSection}

            {temFiltro ? (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Resultados da consulta
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>
                        {busca.total_documentos} documento
                        {busca.total_documentos === 1 ? "" : "s"} e{" "}
                        {busca.total_guias} guia
                        {busca.total_guias === 1 ? "" : "s"}
                      </span>
                      {qDebounced && (
                        <Pill className="border-blue-200 bg-blue-50 text-blue-700">
                          Busca: “{qDebounced}”
                          <button
                            type="button"
                            aria-label="Remover filtro de busca"
                            onClick={() => {
                              setQ("");
                              setQDebounced("");
                            }}
                            className="ml-0.5 rounded-full hover:bg-blue-100"
                          >
                            <X size={11} />
                          </button>
                        </Pill>
                      )}
                      {rotuloCategoriaAtiva && (
                        <Pill className="border-sky-200 bg-sky-50 text-sky-700">
                          {rotuloCategoriaAtiva}
                          <button
                            type="button"
                            aria-label="Remover filtro de categoria"
                            onClick={() => setCategoria("")}
                            className="ml-0.5 rounded-full hover:bg-sky-100"
                          >
                            <X size={11} />
                          </button>
                        </Pill>
                      )}
                      {rotuloTemaAtivo && (
                        <Pill className="border-violet-200 bg-violet-50 text-violet-700">
                          {rotuloTemaAtivo}
                          <button
                            type="button"
                            aria-label="Remover filtro de tema"
                            onClick={() => setTema("")}
                            className="ml-0.5 rounded-full hover:bg-violet-100"
                          >
                            <X size={11} />
                          </button>
                        </Pill>
                      )}
                      {rotuloInstalacaoAtiva && (
                        <Pill className="border-emerald-200 bg-emerald-50 text-emerald-700">
                          {rotuloInstalacaoAtiva}
                          <button
                            type="button"
                            aria-label="Remover filtro de instalação"
                            onClick={() => setInstalacaoFiltro("")}
                            className="ml-0.5 rounded-full hover:bg-emerald-100"
                          >
                            <X size={11} />
                          </button>
                        </Pill>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={limparFiltros}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Voltar ao início
                  </button>
                </div>

                {carregandoExibicao ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
                    <Loader2 className="animate-spin" size={18} /> Buscando
                    documentos...
                  </div>
                ) : documentosExibidos.length === 0 &&
                  guiasExibidas.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
                    <Search
                      size={28}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      Nenhum documento ou guia encontrado.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Tente outro código, palavra-chave, instalação ou remova
                      os filtros aplicados.
                    </p>
                    <button
                      type="button"
                      onClick={limparFiltros}
                      className="mt-4 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      Limpar filtros
                    </button>
                  </div>
                ) : (
                  <>
                    {guiasExibidas.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                          <BookOpenCheck
                            size={15}
                            className="text-emerald-600"
                          />
                          Guias de consulta operacional
                        </h3>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {guiasExibidas.map((guia) => (
                            <GuiaCard
                              key={guia.id_guia}
                              guia={guia}
                              onOpen={setGuiaSelecionada}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {documentosExibidos.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                          <FileText size={15} className="text-blue-600" />
                          Documentos
                        </h3>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {documentosExibidos.map((documento) => (
                            <DocumentoCard
                              key={documento.id_documento}
                              documento={documento}
                              onOpen={setDocSelecionado}
                              onAbrirPdf={abrirPdf}
                              abrindoPdfId={abrindoPdfId}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            ) : (
              <div className="space-y-7">
                <SecaoHome
                  icone={Layers}
                  titulo="Categorias documentais"
                  descricao="Escolha uma categoria para filtrar a biblioteca."
                >
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {(opcoes?.categorias ?? []).map((item) => {
                      const Icone = ICONE_CATEGORIA[item.key] ?? FileText;
                      const estilo =
                        ESTILO_CATEGORIA[item.key] ??
                        "border-slate-200 bg-slate-50 text-slate-700";
                      const total = contagemCategorias[item.key] ?? 0;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setCategoria(item.key);
                            setTema("");
                            setInstalacaoFiltro("");
                            setQ("");
                            setQDebounced("");
                          }}
                          className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${estilo}`}
                          >
                            <Icone size={19} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold leading-snug text-slate-800 group-hover:text-blue-700">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {total} {total === 1 ? "item" : "itens"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </SecaoHome>

                <SecaoHome
                  icone={Zap}
                  titulo="Acesso rápido"
                  descricao="Atalhos para as ocorrências mais frequentes da rotina operacional."
                >
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {(opcoes?.temas ?? []).map((item) => {
                      const Icone = ICONE_TEMA[item.key] ?? FileText;
                      const estilo =
                        ESTILO_TEMA[item.key] ??
                        "border-slate-200 bg-slate-50 text-slate-700";
                      const total = contagemTemas[item.key] ?? 0;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          title={item.descricao}
                          onClick={() => {
                            setTema(item.key);
                            setCategoria("");
                            setInstalacaoFiltro("");
                            setQ("");
                            setQDebounced("");
                          }}
                          className="group flex flex-col rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${estilo}`}
                          >
                            <Icone size={18} />
                          </span>
                          <span className="mt-2.5 text-sm font-semibold leading-snug text-slate-800 group-hover:text-blue-700">
                            {item.label}
                          </span>
                          <span className="mt-1 text-[11px] text-slate-500">
                            {total} {total === 1 ? "referência" : "referências"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </SecaoHome>

                {guiasExibidas.length > 0 && (
                  <SecaoHome
                    icone={BookOpenCheck}
                    titulo="Guias de consulta operacional"
                    descricao="Resumos aprovados de procedimentos, com referências aos documentos oficiais."
                  >
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {guiasExibidas.map((guia) => (
                        <GuiaCard
                          key={guia.id_guia}
                          guia={guia}
                          onOpen={setGuiaSelecionada}
                        />
                      ))}
                    </div>
                  </SecaoHome>
                )}

                <SecaoHome
                  icone={Building2}
                  titulo="Instalações"
                  descricao="Acesse instruções, documentos e procedimentos específicos de cada instalação cadastrada no ENGVI."
                >
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {instalacoes.length === 0 ? (
                      <p className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
                        Nenhuma instalação ativa cadastrada no ENGVI.
                      </p>
                    ) : (
                      instalacoes.map((instalacao) => {
                        const carregando =
                          carregandoInstalacaoId === instalacao.id_subestacao;
                        return (
                          <button
                            key={instalacao.id_subestacao}
                            type="button"
                            onClick={() =>
                              abrirInstalacao(instalacao.id_subestacao)
                            }
                            disabled={carregando}
                            className="group flex flex-col rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md disabled:opacity-60"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                                {carregando ? (
                                  <Loader2
                                    className="animate-spin"
                                    size={17}
                                  />
                                ) : instalacao.tipo_instalacao ===
                                  "LINHA_TRANSMISSAO" ? (
                                  <Cable size={17} />
                                ) : (
                                  <Building2 size={17} />
                                )}
                              </span>
                              {instalacao.tensao_kv && (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {instalacao.tensao_kv} kV
                                </span>
                              )}
                            </div>
                            <span className="mt-2.5 text-sm font-semibold leading-snug text-slate-800 group-hover:text-blue-700">
                              {instalacao.nome}
                            </span>
                            <span className="mt-0.5 text-[11px] text-slate-500">
                              {instalacao.tipo_instalacao ===
                              "LINHA_TRANSMISSAO"
                                ? "Linha de transmissão"
                                : "Subestação"}
                            </span>
                            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                              <span>
                                <strong className="text-slate-700">
                                  {instalacao.total_documentos}
                                </strong>{" "}
                                docs
                              </span>
                              <span>
                                <strong className="text-slate-700">
                                  {instalacao.total_guias}
                                </strong>{" "}
                                guias
                              </span>
                              <span>
                                <strong className="text-slate-700">
                                  {instalacao.total_ativos}
                                </strong>{" "}
                                ativos
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </SecaoHome>

                <SecaoHome
                  icone={FileText}
                  titulo="Documentos publicados"
                  descricao={`${base.documentos.length} documento${base.documentos.length === 1 ? "" : "s"} disponíve${base.documentos.length === 1 ? "l" : "is"} para consulta.`}
                >
                  {carregandoBusca ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
                      <Loader2 className="animate-spin" size={18} />{" "}
                      Carregando documentos...
                    </div>
                  ) : base.documentos.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
                      <FileText
                        size={26}
                        className="mx-auto text-slate-300"
                      />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        Nenhum documento publicado ainda.
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {podeGerenciar
                          ? "Use a aba Gerenciar para cadastrar e publicar os primeiros documentos."
                          : "Aguarde a publicação de documentos pela equipe responsável."}
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {base.documentos.map((documento) => (
                        <DocumentoCard
                          key={documento.id_documento}
                          documento={documento}
                          onOpen={setDocSelecionado}
                          onAbrirPdf={abrirPdf}
                          abrindoPdfId={abrindoPdfId}
                        />
                      ))}
                    </div>
                  )}
                </SecaoHome>
              </div>
            )}
              </>
            ) : (
              <>
                {filtrosSection}
                <PesquisaInteligente
                  rag={opcoes?.rag}
                  categoria={categoria}
                  tema={tema}
                  idSubestacao={instalacaoFiltro}
                  onAbrirPdf={abrirPdf}
                  abrindoPdfId={abrindoPdfId}
                  onAbrirDocumento={abrirDocumentoPorId}
                  onAbrirGuia={abrirGuiaPorId}
                  abrindoOrigem={abrindoOrigem}
                  versao={versao}
                />
              </>
            )}
          </>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Gerenciamento da biblioteca
                </h2>
                <p className="text-xs text-slate-500">
                  Cadastro, aprovação, status e histórico de documentos e guias.
                  Documentos publicados e guias aprovados ficam disponíveis aos
                  operadores.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setVersao((v) => v + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCcw size={15} /> Atualizar
                </button>
                {abaGestao === "documentos" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDocFormId(null);
                      setDocFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <Plus size={16} /> Novo documento
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setGuiaFormId(null);
                      setGuiaFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <Plus size={16} /> Novo guia
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setAbaGestao("documentos")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
                    abaGestao === "documentos"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <FileText size={15} /> Documentos ({docsGestao.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAbaGestao("guias")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
                    abaGestao === "guias"
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <BookOpenCheck size={15} /> Guias ({guiasGestao.length})
                </button>
              </div>

              <div className="relative min-w-56 flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={buscaGestaoInput}
                  onChange={(event) => setBuscaGestaoInput(event.target.value)}
                  placeholder="Buscar por código, título, instalação..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              {abaGestao === "documentos" ? (
                <select
                  aria-label="Filtrar por status do documento"
                  className={`${inputClass} w-auto`}
                  value={filtroStatusDoc}
                  onChange={(event) => setFiltroStatusDoc(event.target.value)}
                >
                  <option value="">Todos os status</option>
                  {(opcoes?.status_documento ?? []).map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label="Filtrar por status do guia"
                  className={`${inputClass} w-auto`}
                  value={filtroStatusGuia}
                  onChange={(event) => setFiltroStatusGuia(event.target.value)}
                >
                  <option value="">Todos os status</option>
                  {(opcoes?.status_guia ?? []).map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              {carregandoGestao ? (
                <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
                  <Loader2 className="animate-spin" size={18} /> Carregando
                  registros...
                </div>
              ) : abaGestao === "documentos" ? (
                docsGestao.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Nenhum documento encontrado para os filtros informados.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Documento</th>
                          <th className="px-4 py-3">Revisão / Vigência</th>
                          <th className="px-4 py-3">Situação</th>
                          <th className="px-4 py-3">Publicação</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {docsGestao.map((documento) => {
                          const processandoStatus =
                            processandoId ===
                            `status-doc-${documento.id_documento}`;
                          const processandoAprovar =
                            processandoId ===
                            `aprovar-doc-${documento.id_documento}`;
                          const processandoExcluir =
                            processandoId ===
                            `excluir-doc-${documento.id_documento}`;
                          return (
                            <tr
                              key={documento.id_documento}
                              className="border-t border-slate-100 align-top hover:bg-slate-50/40"
                            >
                              <td className="max-w-md px-4 py-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                                    {documento.codigo}
                                  </span>
                                  {documento.tema_label && (
                                    <Pill className="border-slate-200 bg-slate-50 text-slate-500">
                                      {documento.tema_label}
                                    </Pill>
                                  )}
                                </div>
                                <p className="mt-1 font-medium text-slate-800">
                                  {documento.titulo}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {documento.categoria_label}
                                  {documento.instalacoes.length > 0
                                    ? ` · ${documento.instalacoes.map((i) => i.nome).join(", ")}`
                                    : ""}
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                                <div>
                                  Rev. {documento.revisao || "—"}
                                </div>
                                <div className="text-slate-400">
                                  {formatarData(documento.vigencia_inicio)}
                                </div>
                                <div className="mt-1 text-[11px] text-slate-400">
                                  {documento.tem_arquivo
                                    ? "PDF anexado"
                                    : documento.tem_url
                                      ? "URL externa"
                                      : "Sem arquivo"}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <Pill
                                  className={situacaoBadgeClass(
                                    documento.situacao,
                                  )}
                                >
                                  {documento.situacao_label}
                                </Pill>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  aria-label={`Status do documento ${documento.codigo}`}
                                  className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700"
                                  value={documento.status}
                                  disabled={Boolean(processandoStatus)}
                                  onChange={(event) =>
                                    alterarStatusDocumento(
                                      documento,
                                      event.target.value,
                                    )
                                  }
                                >
                                  {(opcoes?.status_documento ?? []).map(
                                    (item) => (
                                      <option key={item.key} value={item.key}>
                                        {item.label}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {documento.status !== "PUBLICADO" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        aprovarDocumento(documento)
                                      }
                                      disabled={
                                        processandoAprovar ||
                                        Boolean(processandoStatus)
                                      }
                                      title="Aprovar e publicar"
                                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                    >
                                      {processandoAprovar ? (
                                        <Loader2
                                          className="animate-spin"
                                          size={12}
                                        />
                                      ) : (
                                        <CheckCircle2 size={12} />
                                      )}
                                      Aprovar
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDocFormId(documento.id_documento);
                                      setDocFormOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                  >
                                    <Pencil size={12} /> Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevisoesDocumento({
                                        id: documento.id_documento,
                                        codigo: documento.codigo,
                                        titulo: documento.titulo,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                  >
                                    <History size={12} /> Revisões
                                  </button>
                                  {podeExcluir && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        excluirDocumento(documento)
                                      }
                                      disabled={processandoExcluir}
                                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                    >
                                      {processandoExcluir ? (
                                        <Loader2
                                          className="animate-spin"
                                          size={12}
                                        />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                      Excluir
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : guiasGestao.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Nenhum guia encontrado para os filtros informados.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Guia de consulta</th>
                        <th className="px-4 py-3">Instalações</th>
                        <th className="px-4 py-3">Publicação</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {guiasGestao.map((guia) => {
                        const processandoStatus =
                          processandoId === `status-guia-${guia.id_guia}`;
                        const processandoAprovar =
                          processandoId === `aprovar-guia-${guia.id_guia}`;
                        const processandoExcluir =
                          processandoId === `excluir-guia-${guia.id_guia}`;
                        return (
                          <tr
                            key={guia.id_guia}
                            className="border-t border-slate-100 align-top hover:bg-slate-50/40"
                          >
                            <td className="max-w-md px-4 py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Guia
                                </span>
                                {guia.tema_label && (
                                  <Pill className="border-slate-200 bg-slate-50 text-slate-500">
                                    {guia.tema_label}
                                  </Pill>
                                )}
                              </div>
                              <p className="mt-1 font-medium text-slate-800">
                                {guia.titulo}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                {guia.descricao}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {guia.instalacoes.length > 0
                                ? guia.instalacoes
                                    .map((i) => i.nome)
                                    .join(", ")
                                : "—"}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                aria-label={`Status do guia ${guia.titulo}`}
                                className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700"
                                value={guia.status}
                                disabled={Boolean(processandoStatus)}
                                onChange={(event) =>
                                  alterarStatusGuia(guia, event.target.value)
                                }
                              >
                                {(opcoes?.status_guia ?? []).map((item) => (
                                  <option key={item.key} value={item.key}>
                                    {item.label}
                                  </option>
                                ))}
                              </select>
                              <div className="mt-1 text-[11px] text-slate-400">
                                {guia.aprovado_em
                                  ? `Aprovado em ${formatarDataHora(guia.aprovado_em)}`
                                  : "Não aprovado"}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {guia.status !== "APROVADO" && (
                                  <button
                                    type="button"
                                    onClick={() => aprovarGuia(guia)}
                                    disabled={
                                      processandoAprovar ||
                                      Boolean(processandoStatus)
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                  >
                                    {processandoAprovar ? (
                                      <Loader2
                                        className="animate-spin"
                                        size={12}
                                      />
                                    ) : (
                                      <CheckCircle2 size={12} />
                                    )}
                                    Aprovar
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGuiaFormId(guia.id_guia);
                                    setGuiaFormOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  <Pencil size={12} /> Editar
                                </button>
                                {podeExcluir && (
                                  <button
                                    type="button"
                                    onClick={() => excluirGuia(guia)}
                                    disabled={processandoExcluir}
                                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    {processandoExcluir ? (
                                      <Loader2
                                        className="animate-spin"
                                        size={12}
                                      />
                                    ) : (
                                      <Trash2 size={12} />
                                    )}
                                    Excluir
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        <footer className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white/70 px-4 py-3 text-xs text-slate-500">
          <Info size={15} className="mt-0.5 shrink-0 text-blue-600" />
          <span>
            Central de Consulta Operacional — ferramenta de apoio à rotina
            operacional. Prevalecem as instruções oficiais vigentes. A pesquisa
            inteligente localiza trechos em documentos publicados e guias
            aprovados com busca híbrida (lexical e semântica), sem geração de
            texto por IA; o conteúdo não substitui os documentos oficiais nem
            autoriza manobras.
          </span>
        </footer>
      </div>

      <DocumentoDetalheDialog
        documento={docSelecionado}
        onClose={() => setDocSelecionado(null)}
        onAbrirPdf={abrirPdf}
        abrindoPdfId={abrindoPdfId}
      />

      <PdfPreviewDialog
        preview={pdfPreview}
        onClose={() => setPdfPreview(null)}
      />

      <GuiaDetalheDialog
        guia={guiaSelecionada}
        onClose={() => setGuiaSelecionada(null)}
        onAbrirPdf={abrirPdf}
        abrindoPdfId={abrindoPdfId}
      />

      {instalacaoSelecionada && (
        <InstalacaoDialog
          instalacao={instalacaoSelecionada}
          onClose={() => setInstalacaoSelecionada(null)}
          onOpenDocumento={setDocSelecionado}
          onOpenGuia={setGuiaSelecionada}
          onAbrirPdf={abrirPdf}
          onFiltrar={filtrarPorInstalacao}
          abrindoPdfId={abrindoPdfId}
        />
      )}

      {podeGerenciar && (
        <>
          <DocumentoFormDialog
            open={docFormOpen}
            onOpenChange={setDocFormOpen}
            documentoId={docFormId}
            opcoes={opcoes}
            instalacoes={instalacoes}
            onSaved={() => setVersao((v) => v + 1)}
          />
          <GuiaFormDialog
            open={guiaFormOpen}
            onOpenChange={setGuiaFormOpen}
            guiaId={guiaFormId}
            opcoes={opcoes}
            instalacoes={instalacoes}
            onSaved={() => setVersao((v) => v + 1)}
          />
          <RevisoesDialog
            open={revisoesDocumento !== null}
            onOpenChange={(open) => {
              if (!open) setRevisoesDocumento(null);
            }}
            documento={revisoesDocumento}
          />
        </>
      )}
    </Container>
  );
}
