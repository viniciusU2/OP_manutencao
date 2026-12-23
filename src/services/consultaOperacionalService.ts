import axios from "axios";

import api from "../api/api";
import type {
  BuscaConsultaResponse,
  ConsultaDocumento,
  ConsultaGuia,
  DocumentoRevisao,
  GuiaPayload,
  InstalacaoDetalhe,
  InstalacaoResumo,
  OpcoesConsultaOperacional,
  RagBuscaResponse,
} from "../types/consultaOperacional";

const BASE = "/consulta-operacional";

interface DocumentoQuery {
  busca?: string;
  categoria?: string;
  tema?: string;
  id_subestacao?: number;
  situacao?: string;
  status?: string;
  apenas_publicados?: boolean;
}

interface GuiaQuery {
  busca?: string;
  tema?: string;
  id_subestacao?: number;
  status?: string;
  apenas_aprovados?: boolean;
}

export const consultaOperacionalService = {
  opcoes: () => api.get<OpcoesConsultaOperacional>(`${BASE}/opcoes`),

  buscar: (params: {
    q?: string;
    categoria?: string;
    tema?: string;
    id_subestacao?: number;
  }) => api.get<BuscaConsultaResponse>(`${BASE}/busca`, { params }),

  listarDocumentos: (params: DocumentoQuery = {}) =>
    api.get<ConsultaDocumento[]>(`${BASE}/documentos`, { params }),

  obterDocumento: (id: number) =>
    api.get<ConsultaDocumento>(`${BASE}/documentos/${id}`),

  criarDocumento: (formData: FormData) =>
    api.post<ConsultaDocumento>(`${BASE}/documentos`, formData),

  atualizarDocumento: (id: number, formData: FormData) =>
    api.put<ConsultaDocumento>(`${BASE}/documentos/${id}`, formData),

  excluirDocumento: (id: number) =>
    api.delete<{ message: string }>(`${BASE}/documentos/${id}`),

  aprovarDocumento: (id: number) =>
    api.post<ConsultaDocumento>(`${BASE}/documentos/${id}/aprovar`),

  alterarStatusDocumento: (id: number, status: string, situacao?: string) =>
    api.patch<ConsultaDocumento>(`${BASE}/documentos/${id}/status`, {
      status,
      situacao,
    }),

  revisoesDocumento: (id: number) =>
    api.get<DocumentoRevisao[]>(`${BASE}/documentos/${id}/revisoes`),

  baixarArquivoDocumento: (id: number) =>
    api.get<Blob>(`${BASE}/documentos/${id}/arquivo`, {
      responseType: "blob",
    }),

  listarGuias: (params: GuiaQuery = {}) =>
    api.get<ConsultaGuia[]>(`${BASE}/guias`, { params }),

  obterGuia: (id: number) =>
    api.get<ConsultaGuia>(`${BASE}/guias/${id}`),

  criarGuia: (payload: GuiaPayload) =>
    api.post<ConsultaGuia>(`${BASE}/guias`, payload),

  atualizarGuia: (id: number, payload: Partial<GuiaPayload>) =>
    api.put<ConsultaGuia>(`${BASE}/guias/${id}`, payload),

  excluirGuia: (id: number) =>
    api.delete<{ message: string }>(`${BASE}/guias/${id}`),

  aprovarGuia: (id: number) =>
    api.post<ConsultaGuia>(`${BASE}/guias/${id}/aprovar`),

  alterarStatusGuia: (id: number, status: string) =>
    api.patch<ConsultaGuia>(`${BASE}/guias/${id}/status`, { status }),

  instalacoes: () =>
    api.get<InstalacaoResumo[]>(`${BASE}/instalacoes`),

  instalacao: (id: number) =>
    api.get<InstalacaoDetalhe>(`${BASE}/instalacoes/${id}`),

  ragTrechos: (q: string, limite = 5) =>
    api.get<RagBuscaResponse>(`${BASE}/rag/trechos`, {
      params: { q, limite },
    }),

  pesquisaInteligente: (params: {
    q: string;
    limite?: number;
    categoria?: string;
    tema?: string;
    id_subestacao?: number;
  }) =>
    api.get<RagBuscaResponse>(`${BASE}/rag/pesquisa`, {
      params,
    }),
};

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)
      ?.detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const mensagens = detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String((item as { msg?: unknown }).msg ?? "");
          }
          return "";
        })
        .filter(Boolean);
      if (mensagens.length) {
        return mensagens.join(" ");
      }
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
