import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import api from "../api/api";
import Container from "../components/Container";
import { DocumentBackButton } from "../components/DocumentBackButton";
import UsuarioSelect from "../components/UsuarioSelect";
import {
  PRIORIDADES_OPERACAO,
} from "../lib/documentosOperacao";
import type {
  OrdemServico,
  OrdemServicoEdicaoLoteItem,
  OrdemServicoEdicaoLotePayload,
  OrdemServicoEdicaoLoteResponse,
} from "../types/OrdemServico";

/* ================= STYLES ================= */

const PageTitle = styled.div`
  margin-bottom: 24px;
  h2 { margin: 0; font-weight: 600; }
  p { color: #6b7280; margin-top: 6px; }
`;

const Card = styled.div`
  background: #ffffff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
`;

const SectionTitle = styled.h3`
  margin: 32px 0 16px;
  font-size: 16px;

  &:first-of-type {
    margin-top: 0;
  }
`;

const FormGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 20px;
`;

const FormGroup = styled.div<{ $invalid?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 13px;
    font-weight: 500;
  }

  input, textarea, select {
    padding: 10px;
    border-radius: 6px;
    border: 1px solid ${({ $invalid }) => ($invalid ? "#ef4444" : "#d1d5db")};
    font-size: 14px;
    background: #ffffff;

    &:disabled {
      background: #f1f5f9;
      color: #94a3b8;
      cursor: not-allowed;
    }

    &:focus {
      outline: none;
      border-color: #2563eb;
    }
  }
`;

const CampoCheckbox = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;

  input {
    width: 16px;
    height: 16px;
    cursor: pointer;
    accent-color: #2563eb;
  }
`;

const ErrorText = styled.span`
  color: #dc2626;
  font-size: 12px;
`;

const Aviso = styled.div`
  border: 1px solid #fcd34d;
  background: #fffbeb;
  color: #92400e;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
  font-size: 14px;

  ul {
    margin: 8px 0 0;
    padding-left: 18px;
    max-height: 180px;
    overflow-y: auto;
  }
`;

const Tabela = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  th, td {
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
  }

  th {
    color: #475569;
    font-weight: 600;
    background: #f8fafc;
  }
`;

const TabelaWrapper = styled.div`
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
`;

const Actions = styled.div`
  margin-top: 32px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;

const Button = styled.button`
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 12px 28px;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    background: #1e40af;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }
`;

const ButtonSecundario = styled(Button)`
  background: #ffffff;
  color: #334155;
  border: 1px solid #d1d5db;

  &:hover {
    background: #f8fafc;
  }
`;

/* ================= TIPOS ================= */

type Campo =
  | "data_abertura_ss"
  | "data_inicio_programado"
  | "data_fim_programado"
  | "prioridade"
  | "responsavel"
  | "substituto"
  | "centro_custos"
  | "status"
  | "data_inicio_execucao"
  | "responsavel_manutencao"
  | "data_fim_execucao"
  | "responsavel_operacao";

type Habilitados = Record<Campo, boolean>;
type Valores = Record<Campo, string>;

const STATUS_OPCOES = [
  { valor: "ABERTA", rotulo: "Aberta" },
  { valor: "PROGRAMADA", rotulo: "Programada" },
  { valor: "EM_EXECUCAO", rotulo: "Em Execução" },
  { valor: "ENCERRADA", rotulo: "Encerrada" },
];

function estadoInicial(): { habilitado: Habilitados; valor: Valores } {
  return {
    habilitado: {
      data_abertura_ss: false,
      data_inicio_programado: false,
      data_fim_programado: false,
      prioridade: false,
      responsavel: false,
      substituto: false,
      centro_custos: false,
      status: false,
      data_inicio_execucao: false,
      responsavel_manutencao: false,
      data_fim_execucao: false,
      responsavel_operacao: false,
    },
    valor: {
      data_abertura_ss: "",
      data_inicio_programado: "",
      data_fim_programado: "",
      prioridade: "",
      responsavel: "",
      substituto: "",
      centro_custos: "",
      status: "",
      data_inicio_execucao: "",
      responsavel_manutencao: "",
      data_fim_execucao: "",
      responsavel_operacao: "",
    },
  };
}

/* ================= COMPONENT ================= */

export function EdicaoLoteOsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const ids = useMemo(() => {
    const bruto = searchParams.get("ids") ?? "";
    return Array.from(
      new Set(
        bruto
          .split(",")
          .map((parte) => Number(parte.trim()))
          .filter((valor) => Number.isInteger(valor) && valor > 0)
      )
    );
  }, [searchParams]);

  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<OrdemServicoEdicaoLoteItem[]>([]);
  const [habilitado, setHabilitado] = useState<Habilitados>(estadoInicial().habilitado);
  const [valor, setValor] = useState<Valores>(estadoInicial().valor);
  const [errosCampos, setErrosCampos] = useState<
    Partial<Record<Campo | "periodos", string>>
  >({});

  const quantidade = ids.length;

  /* ---------- carregar OS selecionadas ---------- */
  useEffect(() => {
    if (ids.length === 0) {
      setCarregando(false);
      setOrdens([]);
      return;
    }

    let vivo = true;
    setCarregando(true);

    api
      .get<OrdemServico[]>("/os/lote", { params: { ids: ids.join(",") } })
      .then(({ data }) => {
        if (vivo) setOrdens(data);
      })
      .catch((error) => {
        if (!vivo) return;
        toast.error(
          error?.response?.data?.detail ||
            "Não foi possível carregar as OS selecionadas."
        );
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });

    return () => {
      vivo = false;
    };
  }, [ids]);

  /* ---------- campos ---------- */
  function alternar(campo: Campo) {
    setHabilitado((atual) => ({ ...atual, [campo]: !atual[campo] }));
    setErrosCampos((atual) => ({ ...atual, [campo]: undefined, periodos: undefined }));
  }

  function alterarValor(campo: Campo, novo: string) {
    setValor((atual) => ({ ...atual, [campo]: novo }));
    setErrosCampos((atual) => ({ ...atual, [campo]: undefined, periodos: undefined }));
  }

  const algumCampo = useMemo(
    () => Object.values(habilitado).some(Boolean),
    [habilitado]
  );

  function montarPayload(): OrdemServicoEdicaoLotePayload | null {
    const nextErrors: Partial<Record<Campo | "periodos", string>> = {};

    if (!algumCampo) {
      toast.error("Marque ao menos um campo para alterar.");
      return null;
    }

    if (habilitado.status && !valor.status) {
      nextErrors.status = "Selecione o status que será aplicado.";
    }

    if (habilitado.prioridade && !valor.prioridade) {
      nextErrors.prioridade = "Selecione a prioridade.";
    }

    if (
      valor.data_inicio_programado &&
      valor.data_fim_programado &&
      valor.data_fim_programado < valor.data_inicio_programado
    ) {
      nextErrors.periodos = "O fim programado deve ser posterior ao início programado.";
    }

    if (
      valor.data_inicio_execucao &&
      valor.data_fim_execucao &&
      valor.data_fim_execucao < valor.data_inicio_execucao
    ) {
      nextErrors.periodos = "O fim da execução deve ser posterior ao início da execução.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrosCampos(nextErrors);
      toast.error("Revise os campos marcados.");
      return null;
    }

    const payload: OrdemServicoEdicaoLotePayload = { ids_os: ids };

    const stringOuNull = (campo: Campo) => (valor[campo].trim() ? valor[campo] : null);

    if (habilitado.status) payload.status = valor.status;
    if (habilitado.data_abertura_ss)
      payload.data_abertura_ss = stringOuNull("data_abertura_ss");
    if (habilitado.data_inicio_programado)
      payload.data_inicio_programado = stringOuNull("data_inicio_programado");
    if (habilitado.data_fim_programado)
      payload.data_fim_programado = stringOuNull("data_fim_programado");
    if (habilitado.data_inicio_execucao)
      payload.data_inicio_execucao = stringOuNull("data_inicio_execucao");
    if (habilitado.data_fim_execucao)
      payload.data_fim_execucao = stringOuNull("data_fim_execucao");
    if (habilitado.prioridade) payload.prioridade = valor.prioridade;
    if (habilitado.responsavel) payload.responsavel = stringOuNull("responsavel");
    if (habilitado.substituto) payload.substituto = stringOuNull("substituto");
    if (habilitado.centro_custos) payload.centro_custos = stringOuNull("centro_custos");
    if (habilitado.responsavel_manutencao)
      payload.responsavel_manutencao = stringOuNull("responsavel_manutencao");
    if (habilitado.responsavel_operacao)
      payload.responsavel_operacao = stringOuNull("responsavel_operacao");

    return payload;
  }

  async function aplicar() {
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
      }

      if (data.total_com_erro > 0) {
        toast.warning(`${data.total_com_erro} OS não foram alteradas.`);
        const { data: atualizadas } = await api.get<OrdemServico[]>("/os/lote", {
          params: { ids: ids.join(",") },
        });
        setOrdens(atualizadas);
      } else {
        navigate("/controle", { replace: true });
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail || "Erro ao editar as OS em lote."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (quantidade === 0) {
    return (
      <Container>
        <DocumentBackButton to="/controle" label="Voltar para Ordens de Serviço" />
        <PageTitle>
          <h2>Nenhuma OS selecionada</h2>
          <p>Volte para a lista e selecione as OS que deseja editar.</p>
        </PageTitle>
      </Container>
    );
  }

  return (
    <Container>
      <DocumentBackButton to="/controle" label="Voltar para Ordens de Serviço" />

      <PageTitle>
        <h2>Editar OS em lote</h2>
        <p>
          {quantidade} OS selecionada(s). Marque apenas os campos que devem ser
          alterados — os demais são preservados em cada OS.
        </p>
      </PageTitle>

      <Card>
        <SectionTitle>OS selecionadas</SectionTitle>

        {carregando ? (
          <p style={{ color: "#6b7280" }}>Carregando OS selecionadas...</p>
        ) : (
          <TabelaWrapper>
            <Tabela>
              <thead>
                <tr>
                  <th>OS</th>
                  <th>Status</th>
                  <th>Prioridade</th>
                  <th>Responsável</th>
                  <th>Resp. Manutenção</th>
                  <th>Resp. Operação</th>
                </tr>
              </thead>
              <tbody>
                {ordens.map((os) => (
                  <tr key={os.id_os}>
                    <td>{os.numero_os}</td>
                    <td>{os.status || "-"}</td>
                    <td>{os.prioridade || "-"}</td>
                    <td>{os.responsavel || "-"}</td>
                    <td>{os.responsavel_manutencao || "-"}</td>
                    <td>{os.responsavel_operacao || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          </TabelaWrapper>
        )}
      </Card>

      <Card>
        {erros.length > 0 && (
          <Aviso>
            <strong>{erros.length} OS não foram alteradas:</strong>
            <ul>
              {erros.map((erro) => (
                <li key={erro.id_os}>
                  <strong>{erro.numero_os}</strong>: {erro.erro}
                </li>
              ))}
            </ul>
          </Aviso>
        )}

        {/* ===== PLANEJAMENTO ===== */}
        <SectionTitle>Planejamento</SectionTitle>
        <FormGrid>
          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.data_abertura_ss}
                onChange={() => alternar("data_abertura_ss")}
              />
              Abertura SS
            </CampoCheckbox>
            <input
              type="datetime-local"
              value={valor.data_abertura_ss}
              disabled={!habilitado.data_abertura_ss}
              onChange={(e) => alterarValor("data_abertura_ss", e.target.value)}
            />
          </FormGroup>

          <FormGroup $invalid={!!errosCampos.periodos}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.data_inicio_programado}
                onChange={() => alternar("data_inicio_programado")}
              />
              Início Programado
            </CampoCheckbox>
            <input
              type="datetime-local"
              value={valor.data_inicio_programado}
              disabled={!habilitado.data_inicio_programado}
              onChange={(e) => alterarValor("data_inicio_programado", e.target.value)}
            />
          </FormGroup>

          <FormGroup $invalid={!!errosCampos.periodos}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.data_fim_programado}
                onChange={() => alternar("data_fim_programado")}
              />
              Fim Programado
            </CampoCheckbox>
            <input
              type="datetime-local"
              value={valor.data_fim_programado}
              disabled={!habilitado.data_fim_programado}
              onChange={(e) => alterarValor("data_fim_programado", e.target.value)}
            />
          </FormGroup>
        </FormGrid>
        {errosCampos.periodos && <ErrorText>{errosCampos.periodos}</ErrorText>}

        {/* ===== CONTROLE ===== */}
        <SectionTitle>Controle</SectionTitle>
        <FormGrid>
          <FormGroup $invalid={!!errosCampos.prioridade}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.prioridade}
                onChange={() => alternar("prioridade")}
              />
              Prioridade
            </CampoCheckbox>
            <select
              value={valor.prioridade}
              disabled={!habilitado.prioridade}
              onChange={(e) => alterarValor("prioridade", e.target.value)}
            >
              <option value="">Selecione</option>
              {PRIORIDADES_OPERACAO.map((prioridade) => (
                <option key={prioridade.value} value={prioridade.value}>
                  {prioridade.label}
                </option>
              ))}
            </select>
            {errosCampos.prioridade && <ErrorText>{errosCampos.prioridade}</ErrorText>}
          </FormGroup>

          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.responsavel}
                onChange={() => alternar("responsavel")}
              />
              Responsável
            </CampoCheckbox>
            <UsuarioSelect
              name="responsavel"
              value={valor.responsavel}
              disabled={!habilitado.responsavel}
              onChange={(e) => alterarValor("responsavel", e.target.value)}
            />
          </FormGroup>

          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.substituto}
                onChange={() => alternar("substituto")}
              />
              Substituto
            </CampoCheckbox>
            <UsuarioSelect
              name="substituto"
              value={valor.substituto}
              disabled={!habilitado.substituto}
              onChange={(e) => alterarValor("substituto", e.target.value)}
            />
          </FormGroup>

          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.centro_custos}
                onChange={() => alternar("centro_custos")}
              />
              Centro de Custos
            </CampoCheckbox>
            <input
              value={valor.centro_custos}
              disabled={!habilitado.centro_custos}
              onChange={(e) => alterarValor("centro_custos", e.target.value)}
            />
          </FormGroup>

          <FormGroup $invalid={!!errosCampos.status}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.status}
                onChange={() => alternar("status")}
              />
              Status
            </CampoCheckbox>
            <select
              value={valor.status}
              disabled={!habilitado.status}
              onChange={(e) => alterarValor("status", e.target.value)}
            >
              <option value="">Selecione</option>
              {STATUS_OPCOES.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </select>
            {errosCampos.status && <ErrorText>{errosCampos.status}</ErrorText>}
          </FormGroup>
        </FormGrid>

        {/* ===== LIBERAÇÃO PARA MANUTENÇÃO ===== */}
        <SectionTitle>Liberação para manutenção</SectionTitle>
        <FormGrid>
          <FormGroup $invalid={!!errosCampos.periodos}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.data_inicio_execucao}
                onChange={() => alternar("data_inicio_execucao")}
              />
              Data/hora
            </CampoCheckbox>
            <input
              type="datetime-local"
              value={valor.data_inicio_execucao}
              disabled={!habilitado.data_inicio_execucao}
              onChange={(e) => alterarValor("data_inicio_execucao", e.target.value)}
            />
          </FormGroup>

          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.responsavel_manutencao}
                onChange={() => alternar("responsavel_manutencao")}
              />
              Responsável Manutenção
            </CampoCheckbox>
            <UsuarioSelect
              name="responsavel_manutencao"
              value={valor.responsavel_manutencao}
              disabled={!habilitado.responsavel_manutencao}
              onChange={(e) => alterarValor("responsavel_manutencao", e.target.value)}
            />
          </FormGroup>
        </FormGrid>

        {/* ===== LIBERAÇÃO PARA OPERAÇÃO ===== */}
        <SectionTitle>Liberação para operação</SectionTitle>
        <FormGrid>
          <FormGroup $invalid={!!errosCampos.periodos}>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.data_fim_execucao}
                onChange={() => alternar("data_fim_execucao")}
              />
              Data/hora
            </CampoCheckbox>
            <input
              type="datetime-local"
              value={valor.data_fim_execucao}
              disabled={!habilitado.data_fim_execucao}
              onChange={(e) => alterarValor("data_fim_execucao", e.target.value)}
            />
          </FormGroup>

          <FormGroup>
            <CampoCheckbox>
              <input
                type="checkbox"
                checked={habilitado.responsavel_operacao}
                onChange={() => alternar("responsavel_operacao")}
              />
              Responsável Liberação
            </CampoCheckbox>
            <UsuarioSelect
              name="responsavel_operacao"
              value={valor.responsavel_operacao}
              disabled={!habilitado.responsavel_operacao}
              onChange={(e) => alterarValor("responsavel_operacao", e.target.value)}
            />
          </FormGroup>
        </FormGrid>

        <Actions>
          <ButtonSecundario
            type="button"
            onClick={() => navigate("/controle")}
            disabled={salvando}
          >
            Cancelar
          </ButtonSecundario>
          <Button onClick={aplicar} disabled={salvando || carregando}>
            {salvando ? "Salvando..." : `Aplicar em ${quantidade} OS`}
          </Button>
        </Actions>
      </Card>
    </Container>
  );
}
