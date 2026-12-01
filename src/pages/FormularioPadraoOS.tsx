import { useEffect, useState } from "react";
import styled from "styled-components";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import api from "../api/api";
import Container from "../components/Container";
import { DocumentBackButton } from "../components/DocumentBackButton";
import UsuarioSelect from "../components/UsuarioSelect";
import {
  PRIORIDADES_OPERACAO,
  normalizarPrioridadeOperacao,
} from "../lib/documentosOperacao";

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

    &:focus {
      outline: none;
      border-color: #2563eb;
    }
  }
`;

const ErrorText = styled.span`
  color: #dc2626;
  font-size: 12px;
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

const SecondaryLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  padding: 12px 20px;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  color: #334155;
  font-size: 14px;
  text-decoration: none;

  &:hover {
    background: #f8fafc;
  }
`;

/* ================= TIPOS ================= */

interface FormularioPadrao {
  numero_os: string;
  codigo_ativo: string;
  instalacao: string;

  data_abertura_ss: string;
  data_inicio_programado: string;
  data_fim_programado: string;

  prioridade: string;
  responsavel: string;
  substituto: string;
  centro_custos: string;
  status: string;

  data_inicio_execucao: string;
  responsavel_manutencao: string;

  data_fim_execucao: string;
  responsavel_operacao: string;
}

type CampoFormulario = keyof FormularioPadrao;
type FieldErrors = Partial<Record<CampoFormulario | "periodo_programado" | "periodo_execucao", string>>;

const FORMULARIO_VAZIO: FormularioPadrao = {
  numero_os: "",
  codigo_ativo: "",
  instalacao: "",
  data_abertura_ss: "",
  data_inicio_programado: "",
  data_fim_programado: "",
  prioridade: "NIVEL_3",
  responsavel: "",
  substituto: "",
  centro_custos: "RIALMA TRANSMISSORA V",
  status: "ABERTA",
  data_inicio_execucao: "",
  responsavel_manutencao: "",
  data_fim_execucao: "",
  responsavel_operacao: "",
};

/** Converte um datetime da API (ISO ou "YYYY-MM-DD HH:mm:ss") para datetime-local. */
function paraInputDateTime(valor?: string | null) {
  if (!valor) return "";
  return String(valor).slice(0, 16).replace(" ", "T");
}

function isAfter(start?: string | null, end?: string | null) {
  if (!start || !end) return true;
  return new Date(end).getTime() >= new Date(start).getTime();
}

/* ================= COMPONENT ================= */

export function FormularioPadraoOSPage() {
  const { id } = useParams();
  const [form, setForm] = useState<FormularioPadrao>(FORMULARIO_VAZIO);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [naoEncontrada, setNaoEncontrada] = useState(false);

  /* ---------- carregar OS ---------- */
  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    setNaoEncontrada(false);

    api
      .get(`/os/${id}`)
      .then(({ data }) => {
        if (!vivo) return;

        setForm({
          numero_os: data.numero_os ?? "",
          codigo_ativo: data.codigo_ativo ?? data.ativo?.codigo_ativo ?? "",
          instalacao: data.instalacao ?? "",
          data_abertura_ss: paraInputDateTime(data.data_abertura_ss),
          data_inicio_programado: paraInputDateTime(data.data_inicio_programado),
          data_fim_programado: paraInputDateTime(data.data_fim_programado),
          prioridade: normalizarPrioridadeOperacao(data.prioridade),
          responsavel: data.responsavel ?? "",
          substituto: data.substituto ?? "",
          centro_custos: data.centro_custos || "RIALMA TRANSMISSORA V",
          status: data.status || "ABERTA",
          data_inicio_execucao: paraInputDateTime(data.data_inicio_execucao),
          responsavel_manutencao: data.responsavel_manutencao ?? "",
          data_fim_execucao: paraInputDateTime(data.data_fim_execucao),
          responsavel_operacao: data.responsavel_operacao ?? "",
        });
      })
      .catch((error) => {
        if (!vivo) return;
        if (error?.response?.status === 404) {
          setNaoEncontrada(true);
        } else {
          toast.error("Não foi possível carregar a OS.");
        }
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });

    return () => {
      vivo = false;
    };
  }, [id]);

  /* ---------- formulário ---------- */
  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;

    setErrors((prev) => ({
      ...prev,
      [name]: undefined,
      ...(name === "data_inicio_programado" || name === "data_fim_programado"
        ? { periodo_programado: undefined }
        : {}),
      ...(name === "data_inicio_execucao" || name === "data_fim_execucao"
        ? { periodo_execucao: undefined }
        : {}),
    }));

    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    const nextErrors: FieldErrors = {};

    if (!form.prioridade?.trim()) {
      nextErrors.prioridade = "Selecione a prioridade.";
    }

    if (!form.status?.trim()) {
      nextErrors.status = "Selecione o status.";
    }

    if (!form.responsavel?.trim()) {
      nextErrors.responsavel = "Selecione o responsável.";
    }

    if (!isAfter(form.data_inicio_programado, form.data_fim_programado)) {
      nextErrors.periodo_programado =
        "A data fim programada deve ser posterior ao início.";
    }

    if (!isAfter(form.data_inicio_execucao, form.data_fim_execucao)) {
      nextErrors.periodo_execucao =
        "A data fim da execução deve ser posterior ao início.";
    }

    if (form.status === "PROGRAMADA") {
      if (!form.data_inicio_programado) {
        nextErrors.data_inicio_programado = "Informe o início programado.";
      }
      if (!form.data_fim_programado) {
        nextErrors.data_fim_programado = "Informe o fim programado.";
      }
    }

    if (form.status === "EM_EXECUCAO") {
      if (!form.data_inicio_execucao) {
        nextErrors.data_inicio_execucao = "Informe o início da execução.";
      }
      if (!form.responsavel_manutencao?.trim()) {
        nextErrors.responsavel_manutencao =
          "Selecione o responsável da manutenção.";
      }
    }

    if (form.status === "ENCERRADA") {
      if (!form.data_inicio_execucao) {
        nextErrors.data_inicio_execucao = "Informe o início da execução.";
      }
      if (!form.data_fim_execucao) {
        nextErrors.data_fim_execucao = "Informe o fim da execução.";
      }
      if (!form.responsavel_manutencao?.trim()) {
        nextErrors.responsavel_manutencao =
          "Selecione o responsável da manutenção.";
      }
      if (!form.responsavel_operacao?.trim()) {
        nextErrors.responsavel_operacao =
          "Selecione o responsável da operação.";
      }
    }

    setErrors(nextErrors);
    return nextErrors;
  }

  async function salvar() {
    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      toast.error("Revise os campos obrigatórios do formulário.");
      return;
    }

    setSalvando(true);
    try {
      await api.put(`/os/${id}`, {
        data_abertura_ss: form.data_abertura_ss?.trim() || null,
        data_inicio_programado: form.data_inicio_programado?.trim() || null,
        data_fim_programado: form.data_fim_programado?.trim() || null,
        prioridade: form.prioridade,
        responsavel: form.responsavel,
        substituto: form.substituto,
        centro_custos: form.centro_custos,
        status: form.status,
        data_inicio_execucao: form.data_inicio_execucao?.trim() || null,
        responsavel_manutencao: form.responsavel_manutencao,
        data_fim_execucao: form.data_fim_execucao?.trim() || null,
        responsavel_operacao: form.responsavel_operacao,
      });

      toast.success("Formulário padrão atualizado com sucesso!");
    } catch (err: any) {
      console.error("Erro ao salvar formulário padrão:", err);
      toast.error(
        err?.response?.data?.detail ||
          err?.message ||
          "Erro ao salvar o formulário padrão."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <Container>
        <p style={{ color: "#6b7280" }}>Carregando formulário...</p>
      </Container>
    );
  }

  if (naoEncontrada) {
    return (
      <Container>
        <DocumentBackButton to="/controle" label="Voltar para Ordens de Serviço" />
        <PageTitle>
          <h2>OS não encontrada</h2>
          <p>A ordem de serviço solicitada não existe ou foi removida.</p>
        </PageTitle>
      </Container>
    );
  }

  return (
    <Container>
      <DocumentBackButton to="/controle" label="Voltar para Ordens de Serviço" />

      <PageTitle>
        <h2>Formulário padrão</h2>
        <p>
          {form.numero_os}
          {form.codigo_ativo ? ` · ${form.codigo_ativo}` : ""}
          {form.instalacao ? ` · ${form.instalacao}` : ""}
        </p>
      </PageTitle>

      <Card>
        {/* ===== PLANEJAMENTO ===== */}
        <SectionTitle>Planejamento</SectionTitle>
        <FormGrid>
          <FormGroup>
            <label>Abertura SS</label>
            <input
              type="datetime-local"
              name="data_abertura_ss"
              onChange={handleChange}
              value={form.data_abertura_ss}
            />
          </FormGroup>

          <FormGroup
            $invalid={!!errors.data_inicio_programado || !!errors.periodo_programado}
          >
            <label>Início Programado</label>
            <input
              type="datetime-local"
              name="data_inicio_programado"
              onChange={handleChange}
              value={form.data_inicio_programado}
            />
            {errors.data_inicio_programado && (
              <ErrorText>{errors.data_inicio_programado}</ErrorText>
            )}
            {errors.periodo_programado && (
              <ErrorText>{errors.periodo_programado}</ErrorText>
            )}
          </FormGroup>

          <FormGroup
            $invalid={!!errors.data_fim_programado || !!errors.periodo_programado}
          >
            <label>Fim Programado</label>
            <input
              type="datetime-local"
              name="data_fim_programado"
              onChange={handleChange}
              value={form.data_fim_programado}
            />
            {errors.data_fim_programado && (
              <ErrorText>{errors.data_fim_programado}</ErrorText>
            )}
            {errors.periodo_programado && (
              <ErrorText>{errors.periodo_programado}</ErrorText>
            )}
          </FormGroup>
        </FormGrid>

        {/* ===== CONTROLE ===== */}
        <SectionTitle>Controle</SectionTitle>
        <FormGrid>
          <FormGroup $invalid={!!errors.prioridade}>
            <label>Prioridade</label>
            <select
              name="prioridade"
              onChange={handleChange}
              value={form.prioridade}
            >
              {PRIORIDADES_OPERACAO.map((prioridade) => (
                <option key={prioridade.value} value={prioridade.value}>
                  {prioridade.label}
                </option>
              ))}
            </select>
            {errors.prioridade && <ErrorText>{errors.prioridade}</ErrorText>}
          </FormGroup>

          <FormGroup $invalid={!!errors.responsavel}>
            <label>Responsável</label>
            <UsuarioSelect
              name="responsavel"
              onChange={handleChange}
              value={form.responsavel}
            />
            {errors.responsavel && <ErrorText>{errors.responsavel}</ErrorText>}
          </FormGroup>

          <FormGroup>
            <label>Substituto</label>
            <UsuarioSelect
              name="substituto"
              onChange={handleChange}
              value={form.substituto}
            />
          </FormGroup>

          <FormGroup>
            <label>Centro de Custos</label>
            <input
              name="centro_custos"
              onChange={handleChange}
              value={form.centro_custos}
            />
          </FormGroup>

          <FormGroup $invalid={!!errors.status}>
            <label>Status</label>
            <select name="status" onChange={handleChange} value={form.status}>
              <option value="ABERTA">Aberta</option>
              <option value="PROGRAMADA">Programada</option>
              <option value="EM_EXECUCAO">Em Execução</option>
              <option value="ENCERRADA">Encerrada</option>
            </select>
            {errors.status && <ErrorText>{errors.status}</ErrorText>}
          </FormGroup>
        </FormGrid>

        {/* ===== LIBERAÇÃO PARA MANUTENÇÃO ===== */}
        <SectionTitle>Liberação para manutenção</SectionTitle>
        <FormGrid>
          <FormGroup
            $invalid={!!errors.data_inicio_execucao || !!errors.periodo_execucao}
          >
            <label>Data/hora</label>
            <input
              type="datetime-local"
              name="data_inicio_execucao"
              onChange={handleChange}
              value={form.data_inicio_execucao}
            />
            {errors.data_inicio_execucao && (
              <ErrorText>{errors.data_inicio_execucao}</ErrorText>
            )}
            {errors.periodo_execucao && (
              <ErrorText>{errors.periodo_execucao}</ErrorText>
            )}
          </FormGroup>

          <FormGroup $invalid={!!errors.responsavel_manutencao}>
            <label>Responsável Manutenção</label>
            <UsuarioSelect
              name="responsavel_manutencao"
              onChange={handleChange}
              value={form.responsavel_manutencao}
            />
            {errors.responsavel_manutencao && (
              <ErrorText>{errors.responsavel_manutencao}</ErrorText>
            )}
          </FormGroup>
        </FormGrid>

        {/* ===== LIBERAÇÃO PARA OPERAÇÃO ===== */}
        <SectionTitle>Liberação para operação</SectionTitle>
        <FormGrid>
          <FormGroup
            $invalid={!!errors.data_fim_execucao || !!errors.periodo_execucao}
          >
            <label>Data/hora</label>
            <input
              type="datetime-local"
              name="data_fim_execucao"
              onChange={handleChange}
              value={form.data_fim_execucao}
            />
            {errors.data_fim_execucao && (
              <ErrorText>{errors.data_fim_execucao}</ErrorText>
            )}
            {errors.periodo_execucao && (
              <ErrorText>{errors.periodo_execucao}</ErrorText>
            )}
          </FormGroup>

          <FormGroup $invalid={!!errors.responsavel_operacao}>
            <label>Responsável Liberação</label>
            <UsuarioSelect
              name="responsavel_operacao"
              onChange={handleChange}
              value={form.responsavel_operacao}
            />
            {errors.responsavel_operacao && (
              <ErrorText>{errors.responsavel_operacao}</ErrorText>
            )}
          </FormGroup>
        </FormGrid>

        <Actions>
          <SecondaryLink to={`/os/${id}`}>Abrir formulário completo</SecondaryLink>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar formulário padrão"}
          </Button>
        </Actions>
      </Card>
    </Container>
  );
}
