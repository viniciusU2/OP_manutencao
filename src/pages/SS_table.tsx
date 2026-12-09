import { useEffect, useMemo, useState } from "react";
import type { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import api from "../api/api";
import { DataTable } from "../components/ui/data-table";
import { columns } from "../components/ss/columns";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import type { SS } from "../types/SS";
import type { AdvancedFilter } from "../components/AdvancedDocumentFilters";

interface Props {
  search: string;
  status: string;
  subestacao: string;
  prazo: string;
  tipoEquipamento: string;
  advancedFilters: AdvancedFilter[];
  refreshToken?: number;
}

export function SSPage1({
  search,
  status,
  subestacao,
  prazo,
  tipoEquipamento,
  advancedFilters,
  refreshToken = 0,
}: Props) {
  const [data, setData] = useState<SS[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const pageSize = 25;

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [copiando, setCopiando] = useState(false);

  async function deletarSS(ss: SS) {
    if (!confirm(`Deseja excluir a SS ${ss.numero_ss}?`)) return;

    try {
      await api.delete(`/ss/${ss.id_ss}`);
      setRefreshKey((value) => value + 1);
      toast.success("SS excluida com sucesso");
    } catch {
      toast.error("Erro ao excluir SS");
    }
  }

  async function baixarSS(ss: SS) {
    try {
      const resposta = await api.get(`/ss/${ss.id_ss}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(resposta.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${ss.numero_ss || "SS"}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Erro ao baixar a planilha da SS");
    }
  }
  async function atenderSS(ss: SS) {
    if (!confirm(`Deseja atender a SS ${ss.numero_ss} e criar uma OS?`)) return;

    try {
      const { data: resposta } = await api.post(`/ss/${ss.id_ss}/atender`);
      setData((prev) =>
        prev.map((item) =>
          item.id_ss === ss.id_ss
            ? {
                ...item,
                status: resposta.ss?.status ?? "PROGRAMADA",
                numero_os: resposta.ss?.numero_os ?? resposta.os?.numero_os ?? item.numero_os,
              }
            : item
        )
      );
      toast.success(`OS ${resposta.os?.numero_os ?? ""} criada para a SS`);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Erro ao atender SS");
    }
  }

  const idsSelecionados = useMemo(
    () =>
      data
        .filter((ss) => ss.id_ss != null && rowSelection[String(ss.id_ss)])
        .map((ss) => Number(ss.id_ss)),
    [data, rowSelection]
  );

  async function copiarSelecionadas() {
    if (idsSelecionados.length === 0) return;
    if (!confirm(`Deseja criar uma cópia de ${idsSelecionados.length} SS?`)) return;

    setCopiando(true);
    try {
      const { data: resposta } = await api.post("/ss/copiar-lote", {
        ids_ss: idsSelecionados,
      });

      if (resposta.total_criadas > 0) {
        toast.success(`${resposta.total_criadas} SS copiada(s) com sucesso.`);
      }
      if (resposta.total_com_erro > 0) {
        toast.warning(`${resposta.total_com_erro} SS não foram copiadas.`);
      }

      setRowSelection({});
      setRefreshKey((value) => value + 1);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Erro ao copiar as SS.");
    } finally {
      setCopiando(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [search, status, subestacao, prazo, tipoEquipamento, advancedFilters]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get("/ss/paginado", {
          params: {
            page,
            page_size: pageSize,
            search: search.trim() || undefined,
            status: status === "all" ? undefined : status,
            id_subestacao: subestacao === "all" ? undefined : Number(subestacao),
            prazo: prazo === "all" ? undefined : prazo,
            id_tipo_ativo: tipoEquipamento === "all" ? undefined : Number(tipoEquipamento),
            ordenar_por: "mais_recentes",
            filter_field: advancedFilters.filter(f=>f.value.trim()).map(f=>f.field),
            filter_value: advancedFilters.filter(f=>f.value.trim()).map(f=>f.value),
          },
          signal: controller.signal,
        });
        setData(Array.isArray(res.data?.items) ? res.data.items : []);
        setTotal(Number(res.data?.total ?? 0));
        setTotalPages(Number(res.data?.total_pages ?? 1));
      } catch (error: any) {
        if (error?.code !== "ERR_CANCELED") toast.error("Erro ao carregar SS");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, status, subestacao, prazo, tipoEquipamento, advancedFilters, refreshKey, refreshToken]);

  const colunas: ColumnDef<SS>[] = [
    {
      id: "selecionar",
      enableSorting: false,
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Selecionar todas as SS desta página"
          className="h-4 w-4 cursor-pointer accent-blue-600"
          checked={table.getIsAllPageRowsSelected()}
          ref={(elemento) => {
            if (elemento) {
              elemento.indeterminate =
                table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected();
            }
          }}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label={`Selecionar SS ${row.original.numero_ss}`}
          className="h-4 w-4 cursor-pointer accent-blue-600"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    },
    ...columns(deletarSS, atenderSS, baixarSS),
  ];

  if (loading) return <div className="p-6 text-gray-500">Carregando SS...</div>;

  return (
    <div className="container mx-auto py-6">
      {idsSelecionados.length > 0 && (
        <div className="sticky bottom-4 z-10 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 shadow-md">
          <span className="text-sm font-semibold text-blue-900">
            {idsSelecionados.length} SS selecionada(s)
          </span>
          <div className="flex gap-2">
            <Button size="sm" onClick={copiarSelecionadas} disabled={copiando}>
              {copiando ? "Copiando..." : "Criar uma cópia"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRowSelection({})}>
              Limpar seleção
            </Button>
          </div>
        </div>
      )}

      <DataTable
        columns={colunas}
        data={data}
        enableRowSelection
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        getRowId={(ss) => String(ss.id_ss)}
        pagination={{ page, pageSize, total, totalPages, onPageChange: setPage }}
      />
    </div>
  );
}
