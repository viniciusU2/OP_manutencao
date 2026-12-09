import { useEffect, useMemo, useState } from "react";
import type { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "../api/api";
import type { OrdemServico } from "../types/OrdemServico";
import { DataTable } from "../components/ui/data-table";
import { columns } from "../components/os/columns";
import { Button } from "../components/ui/button";
import { DeleteModal } from "../components/DeleteModal";
import type { AdvancedFilter } from "../components/AdvancedDocumentFilters";

interface Props {
  search: string;
  status: string;
  subestacao: string;
  esquema_servicos:string;
  tipoEquipamento: string;
  advancedFilters: AdvancedFilter[];
}

export function OsPage1({ search, status, subestacao, esquema_servicos, tipoEquipamento, advancedFilters }: Props) {

  const navigate = useNavigate();

  const [data, setData] = useState<OrdemServico[]>([]);
  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const pageSize = 25;

  const [openDelete, setOpenDelete] = useState(false);
  const [osSelecionada, setOsSelecionada] = useState<number | null>(null);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [primeiraCargaConcluida, setPrimeiraCargaConcluida] = useState(false);
  const [copiando, setCopiando] = useState(false);



  // remove "SE " do início
function nomeSeguro(texto: string) {
  return texto.replace(/[^a-zA-Z0-9_.-]/g, "_");
}

/*
function getAnoOS(os: OrdemServico) {
  const data =
    os.data_inicio_programado ||
    os.data_fim_programado;

  if (!data) return new Date().getFullYear(); // fallback

  return new Date(data).getFullYear();
}


function nomeSeguro(texto: string) {
  return texto.replace(/[^a-zA-Z0-9_-]/g, "_");
}
*/

  /* ===============================
     ABRIR MODAL
  =============================== */

  function abrirModalDelete(id: number) {
    setOsSelecionada(id);
    setOpenDelete(true);
  }

async function baixarOS(os: OrdemServico) {
  try {
    const response = await api.get(`/os/${os.id_os}/download`, {
      responseType: "blob",
    });

    const blob = new Blob([response.data], {
      type: "application/vnd.ms-excel.sheet.macroEnabled.12",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    const nomeArquivo = `${os.numero_os}.xlsm`;

    link.href = url;
    link.setAttribute("download", nomeSeguro(nomeArquivo));

    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error("Erro ao baixar OS:", error);
  }
}

 async function baixarAPR(os: OrdemServico) {
  try {
    const response = await api.get(`/os/${os.id_os}/apr/download`, {
      responseType: "blob",
    });

    const blob = new Blob([response.data], {
      type: "application/vnd.ms-excel.sheet.macroEnabled.12",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    const nomeArquivo = `${os.numero_apr || `APR_${os.numero_os}`}.xlsm`;

    link.href = url;
    link.setAttribute("download", nomeSeguro(nomeArquivo));

    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error("Erro ao baixar APR:", error);
  }
}

  /* ===============================
     DELETAR OS
  =============================== */

  async function deletarOS() {
    if (!osSelecionada) return;

    try {

      await api.delete(`/os/${osSelecionada}`);

      setData((prev) =>
        prev.filter((os) => os.id_os !== osSelecionada)
      );
      setRefreshKey((value) => value + 1);

    } catch (error) {
      console.error("Erro ao excluir OS:", error);
    } finally {
      setOpenDelete(false);
    }
  }

  /* ===============================
     BUSCAR OS
  =============================== */

  useEffect(() => {
    setPage(1);
  }, [search, status, subestacao, esquema_servicos, tipoEquipamento, advancedFilters]);

  useEffect(() => {
    setRowSelection({});
  }, [page, search, status, subestacao, esquema_servicos, tipoEquipamento, advancedFilters]);

  const idsSelecionados = useMemo(
    () =>
      data
        .filter((os) => os.id_os != null && rowSelection[String(os.id_os)])
        .map((os) => Number(os.id_os)),
    [data, rowSelection]
  );

  async function copiarSelecionadas() {
    if (idsSelecionados.length === 0) return;
    if (!confirm(`Deseja criar uma cópia de ${idsSelecionados.length} OS?`)) return;

    setCopiando(true);
    try {
      const { data: resposta } = await api.post("/os/copiar-lote", {
        ids_os: idsSelecionados,
      });

      if (resposta.total_criadas > 0) {
        toast.success(`${resposta.total_criadas} OS copiada(s) com sucesso.`);
      }
      if (resposta.total_com_erro > 0) {
        toast.warning(`${resposta.total_com_erro} OS não foram copiadas.`);
      }

      setRowSelection({});
      setRefreshKey((value) => value + 1);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Erro ao copiar as OS.");
    } finally {
      setCopiando(false);
    }
  }

  const colunas: ColumnDef<OrdemServico>[] = [
    {
      id: "selecionar",
      enableSorting: false,
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Selecionar todas as OS desta página"
          className="h-4 w-4 cursor-pointer accent-blue-600"
          checked={table.getIsAllPageRowsSelected()}
          ref={(elemento) => {
            if (elemento) {
              elemento.indeterminate =
                table.getIsSomePageRowsSelected() &&
                !table.getIsAllPageRowsSelected();
            }
          }}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label={`Selecionar OS ${row.original.numero_os}`}
          className="h-4 w-4 cursor-pointer accent-blue-600"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    },
    ...columns(abrirModalDelete, baixarOS, baixarAPR),
  ];

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get("/os/paginado", {
          params: {
            page,
            page_size: pageSize,
            search: search.trim() || undefined,
            status: status === "all" ? undefined : status,
            id_subestacao: subestacao === "all" ? undefined : Number(subestacao),
            esquema_servicos: esquema_servicos === "all" ? undefined : esquema_servicos,
            id_tipo_ativo: tipoEquipamento === "all" ? undefined : Number(tipoEquipamento),
            filter_field: advancedFilters.filter(f=>f.value.trim()).map(f=>f.field),
            filter_value: advancedFilters.filter(f=>f.value.trim()).map(f=>f.value),
          },
          signal: controller.signal,
        });
        setData(Array.isArray(res.data?.items) ? res.data.items : []);
        setTotal(Number(res.data?.total ?? 0));
        setTotalPages(Number(res.data?.total_pages ?? 1));
        setErroCarregamento("");
      } catch (error: any) {
        if (error?.code === "ERR_CANCELED") return;
        console.error("Erro ao buscar OS:", error);
        setErroCarregamento(error?.response?.data?.detail || error?.message || "Erro ao carregar ordens de servico.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setPrimeiraCargaConcluida(true);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, status, subestacao, esquema_servicos, tipoEquipamento, advancedFilters, refreshKey]);

  /* ===============================
     FILTROS
  =============================== */

  /* ===============================
     LOADING
  =============================== */

  if (loading && !primeiraCargaConcluida) {
    return (
      <div className="p-6">
        <p className="text-gray-500">
          Carregando ordens de serviço...
        </p>
      </div>
    );
  }

  /* ===============================
     PAGE
  =============================== */

  return (

    <div className="container mx-auto py-6">
      {erroCarregamento && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Erro ao carregar OS: {erroCarregamento}
        </div>
      )}

      {idsSelecionados.length > 0 && (
        <div className="sticky bottom-4 z-10 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 shadow-md">
          <span className="text-sm font-semibold text-blue-900">
            {idsSelecionados.length} OS selecionada(s)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() =>
                navigate(`/os/lote-edicao?ids=${idsSelecionados.join(",")}`)
              }
            >
              Editar em lote
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={copiarSelecionadas}
              disabled={copiando}
            >
              {copiando ? "Copiando..." : "Criar uma cópia"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRowSelection({})}
            >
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
        getRowId={(os) => String(os.id_os)}
        pagination={{ page, pageSize, total, totalPages, onPageChange: setPage }}
      />

      <DeleteModal
        open={openDelete}
        onClose={() => setOpenDelete(false)}
        onConfirm={deletarOS}
      />

    </div>

  );
}
