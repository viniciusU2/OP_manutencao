import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import api from "../../api/api";
import type {
  OrdemServicoEdicaoLoteItem,
  OrdemServicoEdicaoLotePayload,
  OrdemServicoEdicaoLoteResponse,
} from "../../types/OrdemServico";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";

type Campo =
  | "status"
  | "data_inicio_programado"
  | "data_fim_programado"
  | "data_inicio_execucao"
  | "data_fim_execucao";

const CAMPOS: Array<{ chave: Campo; rotulo: string; dica?: string }> = [
  { chave: "status", rotulo: "Status" },
  { chave: "data_inicio_programado", rotulo: "Início programado" },
  { chave: "data_fim_programado", rotulo: "Fim programado" },
  {
    chave: "data_inicio_execucao",
    rotulo: "Início da execução",
    dica: "Obrigatório ao encerrar a OS (ou já cadastrado na OS).",
  },
  {
    chave: "data_fim_execucao",
    rotulo: "Fim da execução",
    dica: "Obrigatório ao encerrar a OS (ou já cadastrado na OS).",
  },
];

const STATUS_OPCOES = [
  { valor: "ABERTA", rotulo: "Aberta" },
  { valor: "PROGRAMADA", rotulo: "Programada" },
  { valor: "EM_EXECUCAO", rotulo: "Em execução" },
  { valor: "ENCERRADA", rotulo: "Encerrada" },
];

type Habilitados = Record<Campo, boolean>;
type Valores = Record<Campo, string>;

function estadoInicial(): { habilitado: Habilitados; valor: Valores } {
  return {
    habilitado: {
      status: false,
      data_inicio_programado: false,
      data_fim_programado: false,
      data_inicio_execucao: false,
      data_fim_execucao: false,
    },
    valor: {
      status: "",
      data_inicio_programado: "",
      data_fim_programado: "",
      data_inicio_execucao: "",
      data_fim_execucao: "",
    },
  };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ids: number[];
  /** Recebe `true` quando todas as OS foram atualizadas (sem erros). */
  onSaved: (limparSelecao: boolean) => void;
}

export function EdicaoLoteOsDialog({ open, onOpenChange, ids, onSaved }: Props) {
  const [idsFixos, setIdsFixos] = useState<number[]>([]);
  const [habilitado, setHabilitado] = useState<Habilitados>(estadoInicial().habilitado);
  const [valor, setValor] = useState<Valores>(estadoInicial().valor);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<OrdemServicoEdicaoLoteItem[]>([]);

  useEffect(() => {
    if (!open) return;
    const inicial = estadoInicial();
    setIdsFixos(ids);
    setHabilitado(inicial.habilitado);
    setValor(inicial.valor);
    setErros([]);
    // Snapshot da seleção no momento em que o diálogo abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const quantidade = idsFixos.length;
  const algumCampo = useMemo(() => Object.values(habilitado).some(Boolean), [habilitado]);

  function alternar(campo: Campo) {
    setHabilitado((atual) => ({ ...atual, [campo]: !atual[campo] }));
  }

  function alterarValor(campo: Campo, novo: string) {
    setValor((atual) => ({ ...atual, [campo]: novo }));
  }

  function montarPayload(): OrdemServicoEdicaoLotePayload | null {
    if (!algumCampo) {
      toast.error("Marque ao menos um campo para alterar.");
      return null;
    }

    if (habilitado.status && !valor.status) {
      toast.error("Selecione o status que será aplicado.");
      return null;
    }

    if (
      habilitado.data_inicio_programado &&
      habilitado.data_fim_programado &&
      valor.data_inicio_programado &&
      valor.data_fim_programado &&
      valor.data_fim_programado < valor.data_inicio_programado
    ) {
      toast.error("O fim programado deve ser posterior ao início programado.");
      return null;
    }

    if (
      habilitado.data_inicio_execucao &&
      habilitado.data_fim_execucao &&
      valor.data_inicio_execucao &&
      valor.data_fim_execucao &&
      valor.data_fim_execucao < valor.data_inicio_execucao
    ) {
      toast.error("O fim da execução deve ser posterior ao início da execução.");
      return null;
    }

    const payload: OrdemServicoEdicaoLotePayload = { ids_os: idsFixos };

    if (habilitado.status) payload.status = valor.status;
    if (habilitado.data_inicio_programado)
      payload.data_inicio_programado = valor.data_inicio_programado || null;
    if (habilitado.data_fim_programado)
      payload.data_fim_programado = valor.data_fim_programado || null;
    if (habilitado.data_inicio_execucao)
      payload.data_inicio_execucao = valor.data_inicio_execucao || null;
    if (habilitado.data_fim_execucao)
      payload.data_fim_execucao = valor.data_fim_execucao || null;

    return payload;
  }

  async function salvar() {
    const payload = montarPayload();
    if (!payload) return;

    setSalvando(true);
    try {
      const { data } = await api.post<OrdemServicoEdicaoLoteResponse>(
        "/os/lote-edicao",
        payload
      );

      setErros(data.erros ?? []);

      if (data.total_atualizado > 0) {
        toast.success(
          `${data.total_atualizado} de ${data.total_solicitado} OS atualizada(s).`
        );
        onSaved(data.total_com_erro === 0);
      }

      if (data.total_com_erro > 0) {
        toast.warning(`${data.total_com_erro} OS não foram alteradas.`);
      } else {
        onOpenChange(false);
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail || "Erro ao editar as OS em lote."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Editar {quantidade} OS em lote</DialogTitle>
          <DialogDescription>
            Marque apenas os campos que devem ser alterados. Os campos não marcados
            são preservados em cada OS.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
          {CAMPOS.map(({ chave, rotulo, dica }) => (
            <div key={chave} className="rounded-md border p-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer accent-blue-600"
                  checked={habilitado[chave]}
                  onChange={() => alternar(chave)}
                />
                {rotulo}
              </label>

              <div className="mt-2">
                {chave === "status" ? (
                  <select
                    value={valor.status}
                    disabled={!habilitado.status}
                    onChange={(e) => alterarValor("status", e.target.value)}
                    className="h-9 w-full rounded-md border bg-white px-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">Selecione</option>
                    {STATUS_OPCOES.map((opcao) => (
                      <option key={opcao.valor} value={opcao.valor}>
                        {opcao.rotulo}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type="datetime-local"
                    value={valor[chave]}
                    disabled={!habilitado[chave]}
                    onChange={(e) => alterarValor(chave, e.target.value)}
                  />
                )}
                {dica && <p className="mt-1 text-xs text-slate-500">{dica}</p>}
              </div>
            </div>
          ))}

          {erros.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
              <p className="font-medium text-amber-900">
                {erros.length} OS não foram alteradas:
              </p>
              <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto text-amber-800">
                {erros.map((erro) => (
                  <li key={erro.id_os}>
                    <span className="font-medium">{erro.numero_os}</span>: {erro.erro}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando || quantidade === 0}>
            {salvando ? "Salvando..." : `Aplicar em ${quantidade} OS`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
