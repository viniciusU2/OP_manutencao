export interface CategoriaOption {
  key: string;
  label: string;
}

export interface TemaOption {
  key: string;
  label: string;
  descricao: string;
}

export interface RagInfo {
  habilitado: boolean;
  modo: string;
  descricao: string;
}

export interface OpcoesConsultaOperacional {
  categorias: CategoriaOption[];
  temas: TemaOption[];
  situacoes: CategoriaOption[];
  status_documento: CategoriaOption[];
  status_guia: CategoriaOption[];
  rag: RagInfo;
}

export interface InstalacaoRef {
  id_subestacao: number;
  nome: string;
  tipo_instalacao?: string | null;
  tensao_kv?: number | null;
}

export interface ConsultaDocumento {
  id_documento: number;
  codigo: string;
  titulo: string;
  categoria: string;
  categoria_label: string;
  orgao_emissor?: string | null;
  revisao?: string | null;
  data_publicacao?: string | null;
  vigencia_inicio?: string | null;
  vigencia_fim?: string | null;
  situacao: string;
  situacao_label: string;
  status: string;
  status_label: string;
  tema?: string | null;
  tema_label?: string | null;
  descricao?: string | null;
  palavras_chave: string[];
  url_externa?: string | null;
  arquivo_nome_original?: string | null;
  arquivo_tamanho?: number | null;
  tem_arquivo: boolean;
  tem_url: boolean;
  tem_conteudo_rag?: boolean;
  conteudo_rag?: string | null;
  permite_rag: boolean;
  instalacoes: InstalacaoRef[];
  criado_por?: number | null;
  criado_por_nome?: string | null;
  atualizado_por_nome?: string | null;
  aprovado_por_nome?: string | null;
  criado_em?: string | null;
  atualizado_em?: string | null;
  aprovado_em?: string | null;
}

export interface DocumentoRevisao {
  id_revisao: number;
  id_documento: number;
  acao: string;
  observacao?: string | null;
  revisao?: string | null;
  titulo?: string | null;
  categoria?: string | null;
  situacao?: string | null;
  status?: string | null;
  alterado_por_id?: number | null;
  alterado_por_nome?: string | null;
  criado_em?: string | null;
  snapshot: Record<string, unknown>;
}

export interface DocumentoRef {
  id_documento: number;
  codigo: string;
  titulo: string;
  categoria?: string | null;
  categoria_label?: string | null;
  status?: string | null;
  status_label?: string | null;
  revisao?: string | null;
  tem_arquivo: boolean;
  url_externa?: string | null;
}

export interface ConsultaGuia {
  id_guia: number;
  titulo: string;
  tema?: string | null;
  tema_label?: string | null;
  descricao: string;
  situacao_operacional?: string | null;
  informacoes_principais?: string | null;
  referencias_paginas?: string | null;
  restricoes_observacoes?: string | null;
  link_documento_oficial?: string | null;
  palavras_chave: string[];
  status: string;
  status_label: string;
  instalacoes: InstalacaoRef[];
  documentos_referencia: DocumentoRef[];
  criado_por?: number | null;
  criado_por_nome?: string | null;
  atualizado_por_nome?: string | null;
  aprovado_por_nome?: string | null;
  criado_em?: string | null;
  atualizado_em?: string | null;
  aprovado_em?: string | null;
}

export interface GuiaPayload {
  titulo: string;
  tema?: string | null;
  descricao: string;
  situacao_operacional?: string | null;
  informacoes_principais?: string | null;
  referencias_paginas?: string | null;
  restricoes_observacoes?: string | null;
  link_documento_oficial?: string | null;
  palavras_chave: string[];
  instalacoes_ids: number[];
  documentos_ids: number[];
  status?: string;
}

export interface BuscaConsultaResponse {
  termo?: string | null;
  total_documentos: number;
  total_guias: number;
  documentos: ConsultaDocumento[];
  guias: ConsultaGuia[];
}

export interface InstalacaoResumo {
  id_subestacao: number;
  nome: string;
  tipo_instalacao?: string | null;
  tensao_kv?: number | null;
  localizacao?: string | null;
  concessionaria?: string | null;
  total_documentos: number;
  total_guias: number;
  total_ativos: number;
}

export interface InstalacaoDetalhe extends InstalacaoResumo {
  documentos: ConsultaDocumento[];
  guias: ConsultaGuia[];
}

export interface RagTrecho {
  origem_tipo: string;
  origem_id: number;
  codigo?: string | null;
  referencia?: string | null;
  titulo?: string | null;
  categoria?: string | null;
  categoria_label?: string | null;
  tema?: string | null;
  tema_label?: string | null;
  revisao?: string | null;
  orgao_emissor?: string | null;
  pagina_inicio?: number | null;
  pagina_fim?: number | null;
  conteudo: string;
  score: number;
  score_lexical?: number;
  score_semantico?: number;
  tem_arquivo?: boolean;
  url_externa?: string | null;
  link_documento_oficial?: string | null;
  instalacoes?: string[];
}

export interface RagBuscaResponse {
  consulta: string;
  total: number;
  modo?: string;
  trechos: RagTrecho[];
  mensagem?: string | null;
  aviso: string;
}
