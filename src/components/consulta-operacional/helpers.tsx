import type { ReactNode } from "react";

export const inputClass =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

export const textareaClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

export const labelClass =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

export function formatarData(valor?: string | null): string {
  if (!valor) return "—";
  const data = valor.slice(0, 10);
  const [ano, mes, dia] = data.split("-");
  if (!ano || !mes || !dia) return valor;
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataHora(valor?: string | null): string {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return valor;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatarTamanho(bytes?: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function normalizarParaBusca(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "PUBLICADO":
    case "APROVADO":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "EM_APROVACAO":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "ARQUIVADO":
      return "border-slate-200 bg-slate-100 text-slate-600";
    default:
      return "border-blue-200 bg-blue-50 text-blue-700";
  }
}

export function situacaoBadgeClass(situacao: string): string {
  switch (situacao) {
    case "VIGENTE":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "EM_REVISAO":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "REVOGADO":
    case "SUBSTITUIDO":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export function Pill({
  children,
  className = "",
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${className}`}
    >
      {children}
    </span>
  );
}

export function InfoLinha({
  rotulo,
  children,
}: {
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {rotulo}
      </dt>
      <dd className="mt-0.5 text-sm text-slate-700">{children}</dd>
    </div>
  );
}
