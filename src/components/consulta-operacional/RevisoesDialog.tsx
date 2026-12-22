import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  consultaOperacionalService,
  getApiErrorMessage,
} from "../../services/consultaOperacionalService";
import type { DocumentoRevisao } from "../../types/consultaOperacional";
import {
  formatarDataHora,
  Pill,
  situacaoBadgeClass,
  statusBadgeClass,
} from "./helpers";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documento: { id: number; codigo: string; titulo: string } | null;
}

const acaoLabel: Record<string, string> = {
  CRIACAO: "Criação",
  EDICAO: "Edição",
  APROVACAO: "Aprovação",
  STATUS: "Alteração de status",
};

export function RevisoesDialog({ open, onOpenChange, documento }: Props) {
  const [revisoes, setRevisoes] = useState<DocumentoRevisao[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!open || !documento) return;
    let ativo = true;
    setCarregando(true);
    consultaOperacionalService
      .revisoesDocumento(documento.id)
      .then(({ data }) => {
        if (ativo) setRevisoes(data ?? []);
      })
      .catch((error) => {
        toast.error(
          getApiErrorMessage(
            error,
            "Não foi possível carregar o histórico de revisões.",
          ),
        );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [open, documento]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Histórico de revisões</DialogTitle>
          <DialogDescription>
            {documento
              ? `${documento.codigo} — ${documento.titulo}`
              : "Histórico documental"}
          </DialogDescription>
        </DialogHeader>

        {carregando ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
            <Loader2 className="animate-spin" size={18} /> Carregando
            histórico...
          </div>
        ) : revisoes.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Nenhuma revisão registrada.
          </p>
        ) : (
          <div className="space-y-3">
            {revisoes.map((revisao) => (
              <article
                key={revisao.id_revisao}
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {acaoLabel[revisao.acao] ?? revisao.acao}
                    </span>
                    {revisao.revisao && (
                      <Pill className="border-blue-200 bg-blue-50 text-blue-700">
                        Rev. {revisao.revisao}
                      </Pill>
                    )}
                    {revisao.status && (
                      <Pill className={statusBadgeClass(revisao.status)}>
                        {revisao.status}
                      </Pill>
                    )}
                    {revisao.situacao && (
                      <Pill className={situacaoBadgeClass(revisao.situacao)}>
                        {revisao.situacao}
                      </Pill>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatarDataHora(revisao.criado_em)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  {revisao.titulo || "—"}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>
                    Responsável:{" "}
                    {revisao.alterado_por_nome || "Usuário não identificado"}
                  </span>
                  {revisao.observacao && <span>{revisao.observacao}</span>}
                </div>
                {Object.keys(revisao.snapshot ?? {}).length > 0 && (
                  <details className="mt-2 rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <summary className="cursor-pointer font-medium text-slate-600">
                      Dados preservados nesta revisão
                    </summary>
                    <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed">
                      {JSON.stringify(revisao.snapshot, null, 2)}
                    </pre>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
