export interface OrdemServico {
  numero_os: string;
  numero_si?: string;

  // 🔹 RELACIONAMENTOS
  id_subestacao?: number | null;
  id_ativo?: number | null;
  id_grupo_ativo?: number | null;
  id_funcao_operacao?: number | null;
  escopo_ativo?: "FUNCAO" | "GRUPO" | "FASE" | null;
  id_tipo_ativo?: number | null;
  id_frente_servico?: number | null;
  id_os?: number;
  tipo_ativo?: string | { nome?: string | null } | null;
  ativo?: {
    codigo_ativo?: string | null;
    fase?: string | null;
    id_tipo_ativo?: number | null;
    tipo_ativo?: string | { nome?: string | null } | null;
  } | null;

  especie?: string;
  codigo_ativo?: string;
  fase?: string | null;
  numero_apr?: string;

  instalacao?: string;
  localizacao?: string;
  complemento?: string;

  origens?: string;
  defeito?: string;
  esquema_servicos?: string;
  prioridade?: string;

  responsavel?: string;
  substituto?: string;
  responsavel_manutencao?: string; 
  responsavel_operacao?: string; 
  emissor?: string;
  editado_por?: string;



  descricao_servicos?: string;
  observacoes?: string;

  causa_primaria?: string;
  causa_secundaria?: string;

  data_abertura_ss: string | null;
  data_inicio_programado: string | null;
  data_fim_programado: string | null;
  data_inicio_execucao: string | null;
  data_fim_execucao: string | null;

  centro_custos?: string;
  status?: string;
}


// types/OrdemServico.ts  (adicione isso)
export interface OrdemServicoCreateLote {
  id_subestacao: number;
  id_tipo_ativo: number;           // ← importante: mudei para id_tipo_ativo (veja explicação abaixo)
  tipo_ativo?: string;             // opcional, só para exibição

  numero_si?: string;
  numero_apr?: string;
  instalacao?: string;
  localizacao?: string;
  complemento?: string;

  origens?: string;
  defeito?: string;
  esquema_servicos?: string;

  causa_primaria?: string;
  causa_secundaria?: string;

  prioridade: string;
  responsavel?: string;
  responsavel_manutencao?: string;
  responsavel_operacao?: string;
  substituto?: string;
  emissor?: string;
  editado_por?: string;

  data_abertura_ss?: string;
  data_inicio_programado?: string;
  data_fim_programado?: string;

  descricao_servicos?: string;
  observacoes?: string;
  centro_custos?: string;
  status?: string;
}

/** Campos enviados para a edição em lote. Só os presentes são alterados. */
export interface OrdemServicoEdicaoLotePayload {
  ids_os: number[];
  status?: string | null;
  data_abertura_ss?: string | null;
  data_inicio_programado?: string | null;
  data_fim_programado?: string | null;
  data_inicio_execucao?: string | null;
  data_fim_execucao?: string | null;
  prioridade?: string | null;
  responsavel?: string | null;
  substituto?: string | null;
  centro_custos?: string | null;
  responsavel_manutencao?: string | null;
  responsavel_operacao?: string | null;
}

export interface OrdemServicoEdicaoLoteItem {
  id_os: number;
  numero_os: string;
  status?: string | null;
  data_inicio_programado?: string | null;
  data_fim_programado?: string | null;
  data_inicio_execucao?: string | null;
  data_fim_execucao?: string | null;
  erro?: string | null;
}

export interface OrdemServicoEdicaoLoteResponse {
  mensagem: string;
  total_solicitado: number;
  total_atualizado: number;
  total_com_erro: number;
  atualizados: OrdemServicoEdicaoLoteItem[];
  erros: OrdemServicoEdicaoLoteItem[];
}
