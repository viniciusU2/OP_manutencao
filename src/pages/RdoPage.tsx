import { useEffect, useMemo, useState, Fragment, type ReactNode } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  History,
  ListChecks,
  Pencil,
  Plus,
  RefreshCcw,
  Save,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import api from "../api/api";
import Container from "../components/Container";
import type { Subestacao } from "../types/Subestacao";
import { useAuth } from "../context/AuthContext";
import { OnlyAdmin } from "../components/onlyAdmin";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Textarea } from "../components/ui/textarea";
import { canAccessRdo, canDelete } from "../lib/permissions";
import type { Rdo, RdoConfiguracaoSistema, RdoEvento, RdoHistorico } from "../types/Rdo";

type RdoForm = {
  data_rdo: string;
  titulo: string;
  codigo_procedimento: string;
  revisao: string;
  sistema: string;
  emissor: string;
  turno: string;
  operador: string;
  arquivo_pdf: string;
  status: string;
};

const turnosOperador = [
  "00h00min às 07h00min",
  "07h00min às 15h00min",
  "15h00min às 23h00min",
  "23h00min às 23h59min",
];

const operadores = [
  "Romes Eduardo",
  "Gilberto Mendes",
  "Francisco José",
  "Sueli Sampaio",
];

const operadorPorTurno: Record<string, string> = {
  "00h00min às 07h00min": "Romes Eduardo",
  "07h00min às 15h00min": "Gilberto Mendes",
  "15h00min às 23h00min": "Francisco José",
  "23h00min às 23h59min": "Sueli Sampaio",
};

const rdoInicial: RdoForm = {
  data_rdo: new Date().toISOString().slice(0, 10),
  titulo: "RDO - RELATORIO DIARIO DA OPERACAO",
  codigo_procedimento: "PR-OP.COS.002",
  revisao: "00",
  sistema: "RIALMA V",
  emissor: "",
  turno: "",
  operador: "",
  arquivo_pdf: "",
  status: "RASCUNHO",
};

const configuracaoInicial: RdoConfiguracaoSistema = {
  periodo_inicio: "00:00",
  periodo_fim: "07:00",
  subestacao: "",
  equipamento: "",
  estado: "Ligada",
  ordem: 0,
};

const periodosConfiguracao = [
  { label: "00h00min às 07h00min", inicio: "00:00", fim: "07:00" },
  { label: "07h00min às 15h00min", inicio: "07:00", fim: "15:00" },
  { label: "15h00min às 23h59min", inicio: "15:00", fim: "23:59" },
];

const equipamentosConfiguracao = [
  { label: "LT 500kV 05C2", equipamento: "LT 500kV 05C2", subestacao: "", ordem: 1 },
  { label: "LT 500kV 05C4", equipamento: "LT 500kV 05C4", subestacao: "", ordem: 2 },
  { label: "SE GOR: Reator 05E6", equipamento: "SE GOR: Reator 05E6", subestacao: "GOR", ordem: 3 },
  { label: "SE GOR: Reator 05E7", equipamento: "SE GOR: Reator 05E7", subestacao: "GOR", ordem: 4 },
  { label: "SE GOR: Reator 05E8", equipamento: "SE GOR: Reator 05E8", subestacao: "GOR", ordem: 5 },
  { label: "SE GOR: Reator 05E9", equipamento: "SE GOR: Reator 05E9", subestacao: "GOR", ordem: 6 },
  { label: "SE BJD: Reator 05E8", equipamento: "SE BJD: Reator 05E8", subestacao: "BJD", ordem: 7 },
  { label: "SE BJD: Reator 05E9", equipamento: "SE BJD: Reator 05E9", subestacao: "BJD", ordem: 8 },
  { label: "SE BJD: Reator 05E10", equipamento: "SE BJD: Reator 05E10", subestacao: "BJD", ordem: 9 },
  { label: "SE BJD: Reator 05E11", equipamento: "SE BJD: Reator 05E11", subestacao: "BJD", ordem: 10 },
  { label: "SE BJD: Reator 05E12", equipamento: "SE BJD: Reator 05E12", subestacao: "BJD", ordem: 11 },
  { label: "SE BJD: Reator 05E13", equipamento: "SE BJD: Reator 05E13", subestacao: "BJD", ordem: 12 },
  { label: "SE JAB: Reator 9138", equipamento: "SE JAB: Reator 9138", subestacao: "JAB", ordem: 13 },
  { label: "SE JAB: Reator 9168", equipamento: "SE JAB: Reator 9168", subestacao: "JAB", ordem: 14 },
];

const estadosConfiguracao = ["Ligada", "Ligado", "Desligada", "Desligado"];

const tabelasRdo = [
  "Desligamento Automático",
  "Alarmes",
  "Intervenções",
  "Manobras para Conveniência Operativa",
  "Eventos em Sistemas de Comunicação de Voz e Dados",
  "Eventos no Centro de Operação",
  "Eventos para Atendimento a Terceiros",
  "Outros Temas",
  "Documentos Operativos Recebidos ou Alterados",
  "Ocorrências",
];

const eventoInicial: RdoEvento = {
  categoria: "Desligamento Automático",
  sistema: "RIALMA V",
  subestacao: "",
  hora_inicio: "",
  hora_fim: "",
  titulo: "",
  descricao: "",
  status_evento: "INFORMATIVO",
  ordem: 0,
};

const secoesRdo = [
  { id: "rdo-identificacao", numero: 1, label: "Identificação", icon: FileText },
  { id: "rdo-turno", numero: 2, label: "Turno e operador", icon: CalendarDays },
  { id: "rdo-configuracao", numero: 3, label: "Configuração do Sistema", icon: Settings2 },
  { id: "rdo-tabelas", numero: 4, label: "Tabelas do RDO", icon: ListChecks },
] as const;

const selectClass =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60";
const labelClass = "grid gap-1 text-xs font-medium text-slate-600";

function normalizarHora(valor?: string | null) {
  return valor ? valor.slice(0, 5) : "";
}

function formatarData(valor?: string | null) {
  if (!valor) return "-";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(`${valor}T00:00:00`));
}

function formatarDataHora(valor?: string | null) {
  if (!valor) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(valor));
}

function badgeVariant(status: string) {
  if (status === "VALIDADO") return "default";
  if (status === "CANCELADO") return "destructive";
  return "secondary";
}

function labelPeriodo(inicio?: string | null, fim?: string | null) {
  const inicioNorm = normalizarHora(inicio);
  const fimNorm = normalizarHora(fim);
  const periodo = periodosConfiguracao.find(
    (item) => item.inicio === inicioNorm && item.fim === fimNorm
  );
  return periodo?.label ?? `${inicioNorm || "--:--"} às ${fimNorm || "--:--"}`;
}

function rdoParaForm(data: Rdo): RdoForm {
  return {
    data_rdo: data.data_rdo,
    titulo: data.titulo,
    codigo_procedimento: data.codigo_procedimento,
    revisao: data.revisao,
    sistema: data.sistema,
    emissor: data.emissor,
    turno: data.turno ?? "",
    operador: data.operador ?? "",
    arquivo_pdf: data.arquivo_pdf ?? "",
    status: data.status,
  };
}

export default function RdoPage() {
  const { usuario } = useAuth();
  const podeAlterar = canAccessRdo(usuario?.role);
  const podeExcluir = canDelete(usuario?.role);
  const [rdos, setRdos] = useState<Rdo[]>([]);
  const [selecionado, setSelecionado] = useState<Rdo | null>(null);
  const [historico, setHistorico] = useState<RdoHistorico[]>([]);
  const [form, setForm] = useState<RdoForm>(rdoInicial);
  const [formOriginal, setFormOriginal] = useState<RdoForm>(rdoInicial);
  const [configForm, setConfigForm] = useState<RdoConfiguracaoSistema>(configuracaoInicial);
  const [eventoForm, setEventoForm] = useState<RdoEvento>(eventoInicial);
  const [configEdit, setConfigEdit] = useState<RdoConfiguracaoSistema | null>(null);
  const [eventoEdit, setEventoEdit] = useState<RdoEvento | null>(null);
  const [filtros, setFiltros] = useState({ data: "", sistema: "all", status: "all", busca: "" });
  const [subestacoes, setSubestacoes] = useState<Subestacao[]>([]);
  const [modo, setModo] = useState<"lista" | "editor">("lista");
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modalHistorico, setModalHistorico] = useState(false);

  const sistemas = useMemo(() => {
    const valores = new Set(rdos.map((rdo) => rdo.sistema).filter(Boolean));
    return Array.from(valores);
  }, [rdos]);

  const totaisSelecionado = useMemo(() => {
    const eventos = selecionado?.eventos ?? [];
    return {
      configuracoes: selecionado?.configuracoes?.length ?? 0,
      eventos: eventos.length,
      tabelas: new Set(eventos.map((evento) => evento.categoria)).size,
    };
  }, [selecionado]);

  const formSujo = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(formOriginal),
    [form, formOriginal]
  );

  useEffect(() => {
    void carregarRdos();
  }, []);

  useEffect(() => {
    api
      .get<Subestacao[]>("/subestacao/ativas")
      .then(({ data }) => setSubestacoes(Array.isArray(data) ? data : []))
      .catch(() => setSubestacoes([]));
  }, []);

  async function carregarRdos() {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filtros.data) params.data = filtros.data;
      if (filtros.sistema !== "all") params.sistema = filtros.sistema;
      if (filtros.status !== "all") params.status = filtros.status;
      if (filtros.busca.trim()) params.busca = filtros.busca.trim();

      const { data } = await api.get<Rdo[]>("/rdo/", { params });
      setRdos(data);
    } catch {
      toast.error("Erro ao carregar RDOs");
    } finally {
      setLoading(false);
    }
  }

  function irParaSecao(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function carregarDetalhe(id: number) {
    try {
      const { data } = await api.get<Rdo>(`/rdo/${id}`);
      setSelecionado(data);
      setModo("editor");
      const base = rdoParaForm(data);
      setForm(base);
      setFormOriginal(base);
      setConfigEdit(null);
      setEventoEdit(null);
      setConfigForm(configuracaoInicial);
      setEventoForm(eventoInicial);
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao abrir RDO");
    }
  }

  async function recarregarSelecionado(id: number) {
    try {
      const { data } = await api.get<Rdo>(`/rdo/${id}`);
      setSelecionado(data);
    } catch {
      toast.error("Erro ao atualizar o RDO");
    }
  }

  async function carregarHistorico(id: number) {
    try {
      const { data } = await api.get<RdoHistorico[]>(`/rdo/${id}/historico`);
      setHistorico(data);
      setModalHistorico(true);
    } catch {
      toast.error("Erro ao carregar historico");
    }
  }

  async function salvarRdo() {
    if (!podeAlterar) return;
    if (!form.data_rdo || !form.emissor.trim()) {
      toast.error("Informe a data e o emissor do RDO");
      return;
    }

    setSalvando(true);
    const payload = {
      ...form,
      arquivo_pdf: form.arquivo_pdf.trim() || null,
    };

    try {
      if (selecionado) {
        const { data } = await api.put<Rdo>(`/rdo/${selecionado.id_rdo}`, payload);
        setSelecionado(data);
        const base = rdoParaForm(data);
        setForm(base);
        setFormOriginal(base);
        toast.success("RDO atualizado");
      } else {
        const { data } = await api.post<Rdo>("/rdo/", {
          ...payload,
          configuracoes: [],
          eventos: [],
        });
        setSelecionado(data);
        const base = rdoParaForm(data);
        setForm(base);
        setFormOriginal(base);
        toast.success("RDO criado. Continue preenchendo a configuração e os registros.");
      }

      await carregarRdos();
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao salvar RDO");
    } finally {
      setSalvando(false);
    }
  }

  async function validarRdo() {
    if (!podeAlterar) return;
    if (!selecionado) return;

    try {
      const { data } = await api.post<Rdo>(`/rdo/${selecionado.id_rdo}/validar`);
      setSelecionado(data);
      setForm((prev) => ({ ...prev, status: data.status }));
      setFormOriginal((prev) => ({ ...prev, status: data.status }));
      await carregarRdos();
      toast.success("RDO validado");
    } catch {
      toast.error("Erro ao validar RDO");
    }
  }

  async function exportarPdf() {
    if (!selecionado) return;

    try {
      const response = await api.get(`/rdo/${selecionado.id_rdo}/pdf`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `RDO_COS_${selecionado.sistema}_${selecionado.data_rdo}.pdf`.replace(
        /[^A-Za-z0-9_.-]+/g,
        "_"
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao exportar PDF do RDO");
    }
  }

  async function excluirRdo() {
    if (!podeExcluir) return;
    if (!selecionado) return;

    const confirmar = window.confirm(
      `Deseja apagar o RDO #${selecionado.id_rdo}? Esta ação não pode ser desfeita.`
    );
    if (!confirmar) return;

    try {
      await api.delete(`/rdo/${selecionado.id_rdo}`);
      toast.success("RDO apagado");
      setSelecionado(null);
      setHistorico([]);
      setForm(rdoInicial);
      setFormOriginal(rdoInicial);
      setConfigForm(configuracaoInicial);
      setEventoForm(eventoInicial);
      setConfigEdit(null);
      setEventoEdit(null);
      setModo("lista");
      await carregarRdos();
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao apagar RDO");
    }
  }

  async function duplicarRdo() {
    if (!podeAlterar) return;
    if (!selecionado) return;

    const novaData = window.prompt(
      "Data do novo RDO (YYYY-MM-DD):",
      new Date().toISOString().slice(0, 10)
    );
    if (!novaData) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(novaData)) {
      toast.error("Data invalida. Use o formato YYYY-MM-DD.");
      return;
    }

    try {
      const { data } = await api.post<Rdo>(`/rdo/${selecionado.id_rdo}/duplicar`, {
        data_rdo: novaData,
      });
      setSelecionado(data);
      const base = rdoParaForm(data);
      setForm(base);
      setFormOriginal(base);
      setConfigEdit(null);
      setEventoEdit(null);
      setConfigForm(configuracaoInicial);
      setEventoForm(eventoInicial);
      await carregarRdos();
      toast.success("RDO duplicado com sucesso");
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao duplicar RDO");
    }
  }

  async function adicionarConfiguracao() {
    if (!podeAlterar) return;
    if (!selecionado || !configForm.equipamento.trim() || !configForm.estado.trim()) {
      toast.error("Selecione equipamento e estado");
      return;
    }

    try {
      await api.post(`/rdo/${selecionado.id_rdo}/configuracoes`, {
        ...configForm,
        subestacao: configForm.subestacao?.trim() || null,
        ordem: Number(configForm.ordem ?? 0),
      });
      setConfigForm((prev) => ({
        ...configuracaoInicial,
        periodo_inicio: prev.periodo_inicio,
        periodo_fim: prev.periodo_fim,
      }));
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Configuracao adicionada");
    } catch {
      toast.error("Erro ao adicionar configuracao");
    }
  }

  function iniciarEdicaoConfig(item: RdoConfiguracaoSistema) {
    if (!podeAlterar) return;
    setConfigEdit({ ...item });
  }

  async function salvarEdicaoConfig() {
    if (!podeAlterar) return;
    if (!selecionado || !configEdit?.id_configuracao) return;
    if (!configEdit.equipamento.trim() || !configEdit.estado.trim()) {
      toast.error("Selecione equipamento e estado");
      return;
    }

    try {
      await api.put(`/rdo/configuracoes/${configEdit.id_configuracao}`, {
        periodo_inicio: configEdit.periodo_inicio,
        periodo_fim: configEdit.periodo_fim,
        subestacao: configEdit.subestacao?.trim() || null,
        equipamento: configEdit.equipamento,
        estado: configEdit.estado,
        ordem: Number(configEdit.ordem ?? 0),
      });
      setConfigEdit(null);
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Configuracao atualizada");
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao atualizar configuracao");
    }
  }

  async function removerConfiguracao(id: number) {
    if (!podeAlterar) return;
    if (!selecionado) return;

    try {
      await api.delete(`/rdo/configuracoes/${id}`);
      if (configEdit?.id_configuracao === id) setConfigEdit(null);
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Configuracao removida");
    } catch {
      toast.error("Erro ao remover configuracao");
    }
  }

  async function adicionarEvento() {
    if (!podeAlterar) return;
    if (!selecionado || !eventoForm.descricao.trim()) {
      toast.error("Informe a descricao do evento");
      return;
    }

    try {
      await api.post(`/rdo/${selecionado.id_rdo}/eventos`, {
        ...eventoForm,
        sistema: eventoForm.sistema?.trim() || null,
        subestacao: eventoForm.subestacao?.trim() || null,
        hora_inicio: eventoForm.hora_inicio || null,
        hora_fim: eventoForm.hora_fim || null,
        titulo: eventoForm.titulo?.trim() || null,
        ordem: Number(eventoForm.ordem ?? 0),
      });
      setEventoForm((prev) => ({
        ...eventoInicial,
        categoria: prev.categoria,
        sistema: prev.sistema || eventoInicial.sistema,
      }));
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Evento adicionado");
    } catch {
      toast.error("Erro ao adicionar evento");
    }
  }

  function iniciarEdicaoEvento(item: RdoEvento) {
    if (!podeAlterar) return;
    setEventoEdit({ ...item });
  }

  async function salvarEdicaoEvento() {
    if (!podeAlterar) return;
    if (!selecionado || !eventoEdit?.id_evento) return;
    if (!eventoEdit.descricao.trim()) {
      toast.error("Informe a descricao do evento");
      return;
    }

    try {
      await api.put(`/rdo/eventos/${eventoEdit.id_evento}`, {
        categoria: eventoEdit.categoria,
        sistema: eventoEdit.sistema?.trim() || null,
        subestacao: eventoEdit.subestacao?.trim() || null,
        hora_inicio: eventoEdit.hora_inicio || null,
        hora_fim: eventoEdit.hora_fim || null,
        titulo: eventoEdit.titulo?.trim() || null,
        descricao: eventoEdit.descricao.trim(),
        status_evento: eventoEdit.status_evento,
        ordem: Number(eventoEdit.ordem ?? 0),
      });
      setEventoEdit(null);
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Registro atualizado");
    } catch (err: any) {
      toast.error(err.response?.data?.detail ?? "Erro ao atualizar registro");
    }
  }

  async function removerEvento(id: number) {
    if (!podeAlterar) return;
    if (!selecionado) return;

    try {
      await api.delete(`/rdo/eventos/${id}`);
      if (eventoEdit?.id_evento === id) setEventoEdit(null);
      await recarregarSelecionado(selecionado.id_rdo);
      toast.success("Evento removido");
    } catch {
      toast.error("Erro ao remover evento");
    }
  }

  function novoRdo() {
    if (!podeAlterar) return;
    setSelecionado(null);
    setHistorico([]);
    setForm(rdoInicial);
    setFormOriginal(rdoInicial);
    setConfigForm(configuracaoInicial);
    setEventoForm(eventoInicial);
    setConfigEdit(null);
    setEventoEdit(null);
    setModo("editor");
  }

  function voltarLista() {
    if (formSujo) {
      const confirmar = window.confirm("Há alterações não salvas no RDO. Deseja sair sem salvar?");
      if (!confirmar) return;
    }
    setModo("lista");
    void carregarRdos();
  }

  if (modo === "lista") {
    return (
      <Container>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="m-0 text-2xl font-semibold text-slate-900">RDO</h2>
            <p className="mt-1 text-sm text-slate-500">
              Relatórios Diários da Operação — abra um relatório para editar ou crie um novo.
            </p>
          </div>
          {podeAlterar && (
            <Button type="button" onClick={novoRdo}>
              <Plus size={16} />
              Novo RDO
            </Button>
          )}
        </div>

        <div className="space-y-4">
          <Card className="rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle>Consulta</CardTitle>
              <CardDescription>Filtre e abra relatórios anteriores.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Data
                  <Input
                    type="date"
                    value={filtros.data}
                    onChange={(event) => setFiltros((prev) => ({ ...prev, data: event.target.value }))}
                  />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={filtros.status}
                    onChange={(event) => setFiltros((prev) => ({ ...prev, status: event.target.value }))}
                    className={selectClass}
                  >
                    <option value="all">Todos</option>
                    <option value="RASCUNHO">Em elaboração</option>
                    <option value="IMPORTADO">Importado</option>
                    <option value="VALIDADO">Validado</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Sistema
                  <select
                    value={filtros.sistema}
                    onChange={(event) => setFiltros((prev) => ({ ...prev, sistema: event.target.value }))}
                    className={selectClass}
                  >
                    <option value="all">Todos</option>
                    {sistemas.map((sistema) => (
                      <option key={sistema} value={sistema}>
                        {sistema}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Busca
                  <Input
                    value={filtros.busca}
                    onChange={(event) => setFiltros((prev) => ({ ...prev, busca: event.target.value }))}
                    placeholder="Emissor, titulo ou procedimento"
                  />
                </label>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFiltros({ data: "", sistema: "all", status: "all", busca: "" })}
                >
                  Limpar
                </Button>
                <Button type="button" variant="outline" onClick={carregarRdos} disabled={loading}>
                  <RefreshCcw size={16} />
                  {loading ? "Carregando..." : "Filtrar"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle>Relatórios</CardTitle>
              <CardDescription>
                {rdos.length} registro{rdos.length === 1 ? "" : "s"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Sistema</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Emissor</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rdos.map((rdo) => (
                      <TableRow
                        key={rdo.id_rdo}
                        className={selecionado?.id_rdo === rdo.id_rdo ? "bg-blue-50" : ""}
                      >
                        <TableCell>
                          <div className="font-medium">{formatarData(rdo.data_rdo)}</div>
                          <div className="text-xs text-slate-500">#{rdo.id_rdo}</div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{rdo.sistema}</div>
                          <div className="max-w-[180px] truncate text-xs text-slate-500">{rdo.titulo}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={badgeVariant(rdo.status)}>{rdo.status}</Badge>
                        </TableCell>
                        <TableCell>{rdo.emissor}</TableCell>
                        <TableCell className="text-right">
                          <Button type="button" size="sm" variant="outline" onClick={() => carregarDetalhe(rdo.id_rdo)}>
                            <Eye size={15} />
                            Abrir
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!rdos.length && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-sm text-slate-500">
                          Nenhum RDO encontrado.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    );
  }

  return (
    <Container>
      <div className="sticky top-[72px] z-20 mb-4 rounded-xl border border-slate-200 bg-white/95 shadow-sm backdrop-blur md:top-2">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <Button type="button" size="sm" variant="outline" onClick={voltarLista}>
            <ArrowLeft size={16} />
            RDOs
          </Button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-lg font-semibold text-slate-900">
                {selecionado ? `RDO #${selecionado.id_rdo}` : "Novo RDO"}
              </h2>
              <Badge variant={badgeVariant(form.status)}>{form.status}</Badge>
              {formSujo && (
                <Badge variant="secondary" className="border border-amber-200 bg-amber-50 text-amber-700">
                  Alterações não salvas
                </Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {formatarData(form.data_rdo)} · {form.sistema || "Sem sistema"}
              {form.turno ? ` · ${form.turno}` : ""}
              {selecionado?.editado_por_nome && (
                <span className="ml-2 text-slate-400">
                  Editado por {selecionado.editado_por_nome}
                  {selecionado.atualizado_em ? ` em ${formatarDataHora(selecionado.atualizado_em)}` : ""}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selecionado && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => carregarHistorico(selecionado.id_rdo)}
                >
                  <History size={16} />
                  Histórico
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={exportarPdf}>
                  <Download size={16} />
                  Exportar PDF
                </Button>
                {podeAlterar && (
                  <Button type="button" size="sm" variant="outline" onClick={duplicarRdo}>
                    <Copy size={16} />
                    Duplicar
                  </Button>
                )}
                {podeAlterar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={validarRdo}
                    disabled={form.status === "VALIDADO"}
                  >
                    <CheckCircle2 size={16} />
                    Validar
                  </Button>
                )}
                <OnlyAdmin>
                  <Button type="button" size="sm" variant="destructive" onClick={excluirRdo}>
                    <Trash2 size={16} />
                    Apagar
                  </Button>
                </OnlyAdmin>
              </>
            )}
            {podeAlterar && (
              <Button type="button" size="sm" onClick={salvarRdo} disabled={salvando}>
                <Save size={16} />
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2">
          {secoesRdo.map((secao) => {
            const Icon = secao.icon;
            const bloqueada = !selecionado && secao.numero > 2;
            return (
              <button
                key={secao.id}
                type="button"
                disabled={bloqueada}
                onClick={() => irParaSecao(secao.id)}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon size={13} />
                <span className="text-slate-400">{secao.numero}</span>
                {secao.label}
                {secao.numero === 3 && selecionado && (
                  <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-500">
                    {totaisSelecionado.configuracoes}
                  </span>
                )}
                {secao.numero === 4 && selecionado && (
                  <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-500">
                    {totaisSelecionado.eventos}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <SecaoRdo
          numero={1}
          id="rdo-identificacao"
          titulo="Identificação"
          descricao="Dados do relatório diário da operação. Edite diretamente nos campos."
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className={labelClass}>
              Data
              <Input
                disabled={!podeAlterar}
                type="date"
                value={form.data_rdo}
                onChange={(event) => setForm((prev) => ({ ...prev, data_rdo: event.target.value }))}
              />
            </label>
            <label className={labelClass}>
              Sistema
              <Input
                disabled={!podeAlterar}
                value={form.sistema}
                onChange={(event) => setForm((prev) => ({ ...prev, sistema: event.target.value }))}
              />
            </label>
            <label className={labelClass}>
              Procedimento
              <Input
                disabled={!podeAlterar}
                value={form.codigo_procedimento}
                onChange={(event) => setForm((prev) => ({ ...prev, codigo_procedimento: event.target.value }))}
              />
            </label>
            <label className={labelClass}>
              Revisão
              <Input
                disabled={!podeAlterar}
                value={form.revisao}
                onChange={(event) => setForm((prev) => ({ ...prev, revisao: event.target.value }))}
              />
            </label>
            <label className={`${labelClass} md:col-span-2`}>
              Título
              <Input
                disabled={!podeAlterar}
                value={form.titulo}
                onChange={(event) => setForm((prev) => ({ ...prev, titulo: event.target.value }))}
              />
            </label>
            <label className={labelClass}>
              Emissor
              <Input
                disabled={!podeAlterar}
                value={form.emissor}
                onChange={(event) => setForm((prev) => ({ ...prev, emissor: event.target.value }))}
              />
            </label>
            <label className={labelClass}>
              Status
              <select
                disabled={!podeAlterar}
                value={form.status}
                onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
                className={selectClass}
              >
                <option value="RASCUNHO">Em elaboração</option>
                <option value="IMPORTADO">Importado</option>
                <option value="VALIDADO">Validado</option>
                <option value="CANCELADO">Cancelado</option>
              </select>
            </label>
            <label className={`${labelClass} md:col-span-2 xl:col-span-4`}>
              Arquivo PDF
              <Input
                disabled={!podeAlterar}
                value={form.arquivo_pdf}
                onChange={(event) => setForm((prev) => ({ ...prev, arquivo_pdf: event.target.value }))}
                placeholder="Nome ou caminho do PDF importado"
              />
            </label>
          </div>
        </SecaoRdo>

        <SecaoRdo
          numero={2}
          id="rdo-turno"
          titulo="Turno e operador"
          descricao="Selecione o turno (o operador padrão é preenchido automaticamente e pode ser alterado)."
        >
          <div className="grid gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <div className="grid content-start gap-3">
              <label className={labelClass}>
                Turno
                <select
                  disabled={!podeAlterar}
                  value={form.turno}
                  onChange={(event) => {
                    const turno = event.target.value;
                    setForm((prev) => ({
                      ...prev,
                      turno,
                      operador: operadorPorTurno[turno] ?? prev.operador,
                    }));
                  }}
                  className={selectClass}
                >
                  <option value="">Selecione o turno</option>
                  {turnosOperador.map((turno) => (
                    <option key={turno} value={turno}>
                      {turno}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Operador
                <select
                  disabled={!podeAlterar}
                  value={form.operador}
                  onChange={(event) => setForm((prev) => ({ ...prev, operador: event.target.value }))}
                  className={selectClass}
                >
                  <option value="">Selecione o operador</option>
                  {operadores.map((operador) => (
                    <option key={operador} value={operador}>
                      {operador}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-slate-500">
                A data do RDO aparece apenas no turno selecionado, igual à tabela do PDF.
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <div className="grid grid-cols-[1.3fr_1fr_0.8fr] bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <div className="px-3 py-2">Turno</div>
                <div className="px-3 py-2">Operador</div>
                <div className="px-3 py-2">Data</div>
              </div>
              {turnosOperador.map((turno) => {
                const sel = form.turno === turno;
                const operadorLinha = sel && form.operador ? form.operador : operadorPorTurno[turno];
                return (
                  <button
                    key={turno}
                    type="button"
                    disabled={!podeAlterar}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        turno,
                        operador: operadorPorTurno[turno] ?? prev.operador,
                      }))
                    }
                    className={`grid w-full grid-cols-[1.3fr_1fr_0.8fr] border-t text-left text-sm transition disabled:cursor-default ${
                      sel ? "bg-blue-50/60" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className={`px-3 py-2 ${sel ? "font-medium text-blue-800" : "text-slate-700"}`}>
                      {turno}
                    </div>
                    <div className="px-3 py-2 text-slate-600">{operadorLinha}</div>
                    <div className="px-3 py-2 text-slate-600">{sel ? formatarData(form.data_rdo) : ""}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </SecaoRdo>

        <SecaoRdo
          numero={3}
          id="rdo-configuracao"
          titulo="Configuração do Sistema"
          descricao="Equipamentos e estados operacionais por período. Cada período é a avaliação do operador ao assumir o turno."
        >
          {selecionado ? (
            <div className="space-y-4">
              <TabelaConfiguracoes
                configuracoes={selecionado.configuracoes ?? []}
                canEdit={podeAlterar}
                editando={configEdit}
                onEditar={iniciarEdicaoConfig}
                onAlterarEdicao={setConfigEdit}
                onSalvarEdicao={salvarEdicaoConfig}
                onCancelarEdicao={() => setConfigEdit(null)}
                onRemove={removerConfiguracao}
              />

              {podeAlterar && (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Adicionar configuração
                  </div>
                  <div className="grid gap-3 md:grid-cols-6">
                    <label className={`${labelClass} md:col-span-2`}>
                      Período
                      <select
                        value={`${configForm.periodo_inicio}-${configForm.periodo_fim}`}
                        onChange={(event) => {
                          const periodo = periodosConfiguracao.find(
                            (item) => `${item.inicio}-${item.fim}` === event.target.value
                          );
                          if (!periodo) return;
                          setConfigForm((prev) => ({
                            ...prev,
                            periodo_inicio: periodo.inicio,
                            periodo_fim: periodo.fim,
                          }));
                        }}
                        className={selectClass}
                      >
                        {periodosConfiguracao.map((periodo) => (
                          <option key={periodo.label} value={`${periodo.inicio}-${periodo.fim}`}>
                            {periodo.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelClass} md:col-span-2`}>
                      Equipamento
                      <select
                        value={configForm.equipamento}
                        onChange={(event) => {
                          const equipamento = equipamentosConfiguracao.find(
                            (item) => item.equipamento === event.target.value
                          );
                          setConfigForm((prev) => ({
                            ...prev,
                            equipamento: event.target.value,
                            subestacao: equipamento?.subestacao ?? "",
                            ordem: equipamento?.ordem ?? prev.ordem,
                          }));
                        }}
                        className={selectClass}
                      >
                        <option value="">Selecione</option>
                        {equipamentosConfiguracao.map((item) => (
                          <option key={item.equipamento} value={item.equipamento}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={labelClass}>
                      Estado
                      <select
                        value={configForm.estado}
                        onChange={(event) => setConfigForm((prev) => ({ ...prev, estado: event.target.value }))}
                        className={selectClass}
                      >
                        {estadosConfiguracao.map((estado) => (
                          <option key={estado} value={estado}>
                            {estado}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={labelClass}>
                      Ordem
                      <Input
                        type="number"
                        value={configForm.ordem ?? 0}
                        onChange={(event) =>
                          setConfigForm((prev) => ({ ...prev, ordem: Number(event.target.value) }))
                        }
                      />
                    </label>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button type="button" size="sm" variant="outline" onClick={adicionarConfiguracao}>
                      <Plus size={15} />
                      Adicionar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <AvisoSalvarPrimeiro />
          )}
        </SecaoRdo>

        <SecaoRdo
          numero={4}
          id="rdo-tabelas"
          titulo="Tabelas do RDO"
          descricao="Registros operacionais organizados por tabela do relatório."
        >
          {selecionado ? (
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {tabelasRdo.map((tabela) => {
                  const total =
                    selecionado.eventos?.filter((evento) => evento.categoria === tabela).length ?? 0;
                  const active = eventoForm.categoria === tabela;
                  return (
                    <button
                      key={tabela}
                      type="button"
                      onClick={() => setEventoForm((prev) => ({ ...prev, categoria: tabela }))}
                      className={`shrink-0 rounded-md border px-3 py-2 text-left text-xs font-medium transition ${
                        active
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"
                      }`}
                    >
                      <span className="block max-w-[210px] truncate">{tabela}</span>
                      <span className="text-[11px] text-slate-500">
                        {total} registro{total === 1 ? "" : "s"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {podeAlterar && (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Adicionar registro — {eventoForm.categoria}
                  </div>
                  <CamposEvento
                    valor={eventoForm}
                    onChange={(patch) => setEventoForm((prev) => ({ ...prev, ...patch }))}
                    subestacoes={subestacoes}
                    disabled={!podeAlterar}
                  />
                  <div className="mt-3 flex justify-end">
                    <Button type="button" size="sm" variant="outline" onClick={adicionarEvento}>
                      <Plus size={15} />
                      Adicionar registro
                    </Button>
                  </div>
                </div>
              )}

              <TabelaEventos
                eventos={selecionado.eventos ?? []}
                subestacoes={subestacoes}
                canEdit={podeAlterar}
                eventoEdit={eventoEdit}
                onEditar={iniciarEdicaoEvento}
                onAlterarEdicao={setEventoEdit}
                onSalvarEdicao={salvarEdicaoEvento}
                onCancelarEdicao={() => setEventoEdit(null)}
                onRemove={removerEvento}
              />
            </div>
          ) : (
            <AvisoSalvarPrimeiro />
          )}
        </SecaoRdo>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 md:px-8">
          <div className="text-xs text-slate-500">
            {formSujo ? (
              <span className="font-medium text-amber-700">Existem alterações não salvas nos dados de identificação.</span>
            ) : (
              "Dados de identificação salvos."
            )}
          </div>
          {podeAlterar && (
            <Button type="button" onClick={salvarRdo} disabled={salvando}>
              <Save size={16} />
              {salvando ? "Salvando..." : formSujo ? "Salvar alterações" : "Salvar"}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={modalHistorico} onOpenChange={setModalHistorico}>
        <DialogContent className="max-h-[86vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Historico do RDO</DialogTitle>
          </DialogHeader>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Acao</TableHead>
                  <TableHead>Campo</TableHead>
                  <TableHead>Observacao</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historico.map((item) => (
                  <TableRow key={item.id_historico}>
                    <TableCell>{formatarDataHora(item.criado_em)}</TableCell>
                    <TableCell>{item.usuario_nome ?? "-"}</TableCell>
                    <TableCell>{item.acao}</TableCell>
                    <TableCell>{item.campo_alterado ?? "-"}</TableCell>
                    <TableCell>{item.observacao ?? item.valor_novo ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </Container>
  );
}

function SecaoRdo({
  numero,
  id,
  titulo,
  descricao,
  children,
}: {
  numero: number;
  id: string;
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-44 border-t border-slate-200 px-5 py-5 first:border-t-0 md:px-8 md:py-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
          {numero}
        </div>
        <div className="min-w-0">
          <h3 className="m-0 text-base font-semibold text-slate-900">{titulo}</h3>
          {descricao && <p className="mt-0.5 text-xs text-slate-500">{descricao}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function AvisoSalvarPrimeiro() {
  return (
    <div className="rounded-lg border border-dashed bg-slate-50 p-6 text-center text-sm text-slate-500">
      Salve a identificação do RDO (seção 1) para liberar a configuração do sistema e as tabelas do RDO.
    </div>
  );
}

function CamposEvento({
  valor,
  onChange,
  subestacoes,
  disabled,
}: {
  valor: RdoEvento;
  onChange: (patch: Partial<RdoEvento>) => void;
  subestacoes: Subestacao[];
  disabled?: boolean;
}) {
  const subestacaoLegada =
    valor.subestacao && !subestacoes.some((item) => item.nome === valor.subestacao)
      ? valor.subestacao
      : null;

  return (
    <div className="grid gap-3 md:grid-cols-4">
      <label className={`${labelClass} md:col-span-2`}>
        Tabela
        <select
          disabled={disabled}
          value={valor.categoria}
          onChange={(event) => onChange({ categoria: event.target.value })}
          className={selectClass}
        >
          {tabelasRdo.map((tabela) => (
            <option key={tabela} value={tabela}>
              {tabela}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Sistema
        <Input
          disabled={disabled}
          value={valor.sistema ?? ""}
          onChange={(event) => onChange({ sistema: event.target.value })}
          placeholder="Sistema"
        />
      </label>
      <label className={labelClass}>
        Instalação
        <select
          disabled={disabled}
          value={valor.subestacao ?? ""}
          onChange={(event) => onChange({ subestacao: event.target.value })}
          className={selectClass}
        >
          <option value="">Instalação</option>
          {subestacaoLegada && <option value={subestacaoLegada}>{subestacaoLegada}</option>}
          {subestacoes.map((subestacao) => (
            <option key={subestacao.id_subestacao ?? subestacao.nome} value={subestacao.nome}>
              {subestacao.nome}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Status
        <Input
          disabled={disabled}
          value={valor.status_evento ?? ""}
          onChange={(event) => onChange({ status_evento: event.target.value })}
          placeholder="Status"
        />
      </label>
      <label className={labelClass}>
        Hora início
        <Input
          disabled={disabled}
          type="time"
          value={valor.hora_inicio ?? ""}
          onChange={(event) => onChange({ hora_inicio: event.target.value })}
        />
      </label>
      <label className={labelClass}>
        Hora fim
        <Input
          disabled={disabled}
          type="time"
          value={valor.hora_fim ?? ""}
          onChange={(event) => onChange({ hora_fim: event.target.value })}
        />
      </label>
      <label className={`${labelClass} md:col-span-2`}>
        Título
        <Input
          disabled={disabled}
          value={valor.titulo ?? ""}
          onChange={(event) => onChange({ titulo: event.target.value })}
          placeholder="Título"
        />
      </label>
      <label className={`${labelClass} md:col-span-4`}>
        Descrição
        <Textarea
          disabled={disabled}
          rows={2}
          value={valor.descricao}
          onChange={(event) => onChange({ descricao: event.target.value })}
          placeholder="Descrição do evento"
        />
      </label>
    </div>
  );
}

function TabelaConfiguracoes({
  configuracoes,
  canEdit = true,
  editando,
  onEditar,
  onAlterarEdicao,
  onSalvarEdicao,
  onCancelarEdicao,
  onRemove,
}: {
  configuracoes: RdoConfiguracaoSistema[];
  canEdit?: boolean;
  editando: RdoConfiguracaoSistema | null;
  onEditar: (item: RdoConfiguracaoSistema) => void;
  onAlterarEdicao: (item: RdoConfiguracaoSistema) => void;
  onSalvarEdicao: () => void;
  onCancelarEdicao: () => void;
  onRemove: (id: number) => void;
}) {
  const ordenadas = [...configuracoes].sort(
    (a, b) =>
      a.periodo_inicio.localeCompare(b.periodo_inicio) ||
      (a.ordem ?? 0) - (b.ordem ?? 0) ||
      (a.id_configuracao ?? 0) - (b.id_configuracao ?? 0)
  );

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[220px]">Período</TableHead>
            <TableHead>Equipamento</TableHead>
            <TableHead className="w-[140px]">Estado</TableHead>
            <TableHead className="w-[104px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {ordenadas.map((item) => {
            const emEdicao = !!editando && editando.id_configuracao === item.id_configuracao;

            if (emEdicao && editando) {
              const periodoAtual = `${normalizarHora(editando.periodo_inicio)}-${normalizarHora(
                editando.periodo_fim
              )}`;
              const periodoConhecido = periodosConfiguracao.some(
                (periodo) => `${periodo.inicio}-${periodo.fim}` === periodoAtual
              );
              const equipamentoConhecido = equipamentosConfiguracao.some(
                (equipamento) => equipamento.equipamento === editando.equipamento
              );
              const estadoConhecido = estadosConfiguracao.includes(editando.estado);

              return (
                <TableRow key={item.id_configuracao} className="bg-blue-50/60 hover:bg-blue-50/60">
                  <TableCell>
                    <select
                      value={periodoAtual}
                      onChange={(event) => {
                        const periodo = periodosConfiguracao.find(
                          (p) => `${p.inicio}-${p.fim}` === event.target.value
                        );
                        if (!periodo) return;
                        onAlterarEdicao({
                          ...editando,
                          periodo_inicio: periodo.inicio,
                          periodo_fim: periodo.fim,
                        });
                      }}
                      className={selectClass}
                    >
                      {!periodoConhecido && (
                        <option value={periodoAtual}>
                          {labelPeriodo(editando.periodo_inicio, editando.periodo_fim)}
                        </option>
                      )}
                      {periodosConfiguracao.map((periodo) => (
                        <option key={periodo.label} value={`${periodo.inicio}-${periodo.fim}`}>
                          {periodo.label}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      value={editando.equipamento}
                      onChange={(event) => {
                        const equipamento = equipamentosConfiguracao.find(
                          (ref) => ref.equipamento === event.target.value
                        );
                        onAlterarEdicao({
                          ...editando,
                          equipamento: event.target.value,
                          subestacao: equipamento?.subestacao ?? editando.subestacao ?? "",
                          ordem: equipamento?.ordem ?? editando.ordem,
                        });
                      }}
                      className={selectClass}
                    >
                      {!equipamentoConhecido && editando.equipamento && (
                        <option value={editando.equipamento}>{editando.equipamento}</option>
                      )}
                      {equipamentosConfiguracao.map((equipamento) => (
                        <option key={equipamento.equipamento} value={equipamento.equipamento}>
                          {equipamento.label}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <select
                      value={editando.estado}
                      onChange={(event) => onAlterarEdicao({ ...editando, estado: event.target.value })}
                      className={selectClass}
                    >
                      {!estadoConhecido && <option value={editando.estado}>{editando.estado}</option>}
                      {estadosConfiguracao.map((estado) => (
                        <option key={estado} value={estado}>
                          {estado}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button type="button" size="sm" onClick={onSalvarEdicao} title="Salvar">
                        <Check size={15} />
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={onCancelarEdicao} title="Cancelar">
                        <X size={15} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            }

            return (
              <TableRow key={item.id_configuracao}>
                <TableCell className="text-slate-600">
                  {labelPeriodo(item.periodo_inicio, item.periodo_fim)}
                </TableCell>
                <TableCell>
                  <div className="font-medium">{item.equipamento}</div>
                  {item.subestacao && <div className="text-xs text-slate-500">{item.subestacao}</div>}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      item.estado.toLowerCase().includes("deslig")
                        ? "bg-slate-100 text-slate-600"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {item.estado}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {canEdit && item.id_configuracao && (
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onEditar(item)}
                        title="Editar"
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onRemove(item.id_configuracao!)}
                        title="Remover"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
          {!configuracoes.length && (
            <TableRow>
              <TableCell colSpan={4} className="py-6 text-center text-sm text-slate-500">
                Nenhuma configuracao adicionada.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function TabelaEventos({
  eventos,
  subestacoes,
  canEdit = true,
  eventoEdit,
  onEditar,
  onAlterarEdicao,
  onSalvarEdicao,
  onCancelarEdicao,
  onRemove,
}: {
  eventos: RdoEvento[];
  subestacoes: Subestacao[];
  canEdit?: boolean;
  eventoEdit: RdoEvento | null;
  onEditar: (item: RdoEvento) => void;
  onAlterarEdicao: (item: RdoEvento) => void;
  onSalvarEdicao: () => void;
  onCancelarEdicao: () => void;
  onRemove: (id: number) => void;
}) {
  const eventosPorTabela = tabelasRdo
    .map((tabela) => ({
      tabela,
      eventos: eventos.filter((evento) => evento.categoria === tabela),
    }))
    .filter((grupo) => grupo.eventos.length > 0);

  return (
    <div className="space-y-3">
      {!eventos.length && (
        <div className="rounded-md border border-dashed p-6 text-center text-sm text-slate-500">
          Nenhum registro adicionado.
        </div>
      )}

      {eventosPorTabela.map((grupo) => (
        <div key={grupo.tabela} className="overflow-x-auto rounded-lg border bg-white">
          <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3">
            <div className="font-medium text-slate-900">{grupo.tabela}</div>
            <Badge variant="secondary">
              {grupo.eventos.length} registro{grupo.eventos.length === 1 ? "" : "s"}
            </Badge>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[130px]">Horario</TableHead>
                <TableHead>Descricao</TableHead>
                <TableHead className="w-[120px]">Status</TableHead>
                <TableHead className="w-[104px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {grupo.eventos.map((item) => {
                const emEdicao = !!eventoEdit && eventoEdit.id_evento === item.id_evento;
                return (
                  <Fragment key={item.id_evento}>
                    <TableRow className={emEdicao ? "bg-blue-50/60 hover:bg-blue-50/60" : ""}>
                      <TableCell>
                        <div className="font-medium">{normalizarHora(item.hora_inicio) || "-"}</div>
                        {item.hora_fim && (
                          <div className="text-xs text-slate-500">até {normalizarHora(item.hora_fim)}</div>
                        )}
                        <div className="mt-1 text-xs text-slate-500">
                          {[item.sistema, item.subestacao].filter(Boolean).join(" / ") || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[420px] whitespace-normal">
                        <div className="font-medium">{item.titulo ?? "-"}</div>
                        <div className="mt-1 text-sm text-slate-500">{item.descricao}</div>
                      </TableCell>
                      <TableCell>{item.status_evento ?? "-"}</TableCell>
                      <TableCell className="text-right">
                        {canEdit && item.id_evento && (
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onEditar(item)}
                              title="Editar"
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onRemove(item.id_evento!)}
                              title="Remover"
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                    {emEdicao && eventoEdit && (
                      <TableRow className="bg-blue-50/40 hover:bg-blue-50/40">
                        <TableCell colSpan={4} className="p-4">
                          <div className="space-y-3">
                            <CamposEvento
                              valor={eventoEdit}
                              onChange={(patch) => onAlterarEdicao({ ...eventoEdit, ...patch })}
                              subestacoes={subestacoes}
                              disabled={!canEdit}
                            />
                            <div className="flex justify-end gap-2">
                              <Button type="button" size="sm" variant="outline" onClick={onCancelarEdicao}>
                                <X size={15} />
                                Cancelar
                              </Button>
                              <Button type="button" size="sm" onClick={onSalvarEdicao}>
                                <Check size={15} />
                                Salvar registro
                              </Button>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  );
}
