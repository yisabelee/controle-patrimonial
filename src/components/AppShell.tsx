import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Boxes, LayoutDashboard, LogIn, LogOut, ShieldCheck, FileText, Building2 } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePapeis, useRealtimeSync } from "@/lib/data";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/", label: "Página inicial", description: "Apresentação do sistema", icon: Boxes },
  { to: "/painel", label: "Consulta patrimonial", description: "Acervo e indicadores", icon: LayoutDashboard },
  { to: "/termos-cessao", label: "Termos de cessão", description: "Bens cedidos a outros órgãos", icon: FileText },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  useRealtimeSync();
  const { data: papeis } = usePapeis();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const autenticada = Boolean(papeis?.userId);

  async function sair() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await qc.invalidateQueries({ queryKey: ["papeis"] });
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="hidden min-h-screen flex-col border-r border-[#29485d] bg-[#203f53] text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link to="/" className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e2a22a] text-[#20313b]"><Boxes className="size-6" /></span>
          <span><span className="block font-display text-[15px] font-semibold tracking-tight">Controle Patrimonial</span><span className="mt-0.5 block text-[11px] tracking-wide text-white/60">FAPDF · DISTRITO FEDERAL</span></span>
        </Link>
        <div className="px-5 pt-8">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">Gestão patrimonial</p>
          <nav aria-label="Navegação principal" className="space-y-1.5">
            {NAV.map((n) => <Link key={n.to} to={n.to} className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-3 text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white" activeProps={{ className: "group flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.10] px-3 py-3 text-white shadow-sm" }}>
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-white/[0.07] text-white/75 group-hover:text-[#e2a22a]"><n.icon className="size-[18px]" /></span>
              <span><span className="block text-[13px] font-semibold">{n.label}</span><span className="mt-0.5 block text-[11px] text-white/45">{n.description}</span></span>
            </Link>)}
          </nav>
        </div>
        <div className="mt-auto space-y-4 p-5">
          <div className="rounded-lg border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-white/85"><Building2 className="size-4 text-[#e2a22a]" /> Fundação de Apoio à Pesquisa</div>
            <p className="mt-2 text-[11px] leading-5 text-white/50">Ambiente de consulta e acompanhamento dos bens patrimoniais.</p>
          </div>
          <div className="flex items-center justify-between px-1 text-[10px] text-white/40"><span>PLATAFORMA INSTITUCIONAL</span><span>FAPDF</span></div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-border/80 bg-white/95 shadow-[0_2px_10px_rgba(25,45,60,0.035)] backdrop-blur">
          <div className="flex min-h-[68px] items-center justify-between gap-4 px-4 sm:px-6 xl:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-white lg:hidden"><Boxes className="size-5" /></span>
              <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">FAPDF · Gestão administrativa</p><p className="truncate text-sm font-semibold text-foreground">Sistema de Controle Patrimonial</p></div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800 sm:inline-flex"><span className="size-1.5 rounded-full bg-emerald-500" /> Ambiente disponível</span>
              <Link to={papeis?.admin ? "/admin" : "/auth"} className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-white px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted">
                {papeis?.admin ? <ShieldCheck className="size-4 text-primary" /> : <LogIn className="size-4 text-primary" />}<span className="hidden sm:inline">{papeis?.admin ? "Administração" : "Acesso administrativo"}</span><span className="sm:hidden">Admin</span>
              </Link>
              {autenticada && <Button size="sm" variant="ghost" onClick={sair} className="h-9 px-2.5 text-muted-foreground hover:text-foreground" title="Sair da conta administrativa"><LogOut className="size-4" /><span className="hidden sm:inline">Sair</span></Button>}
            </div>
          </div>
          <nav aria-label="Navegação móvel" className="flex gap-1 overflow-x-auto border-t border-border/70 px-3 py-2 lg:hidden">
            {NAV.map((n) => <Link key={n.to} to={n.to} className="inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground" activeProps={{ className: "inline-flex shrink-0 items-center gap-2 rounded-md bg-primary/10 px-3 py-2 text-xs font-semibold text-primary" }}><n.icon className="size-4" />{n.label}</Link>)}
          </nav>
        </header>
        <main className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 xl:px-9">
          {children}
          <footer className="mt-12 flex flex-col gap-1 border-t border-border/70 pt-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><span>Controle Patrimonial · Fundação de Apoio à Pesquisa do Distrito Federal</span><span>Acesso institucional</span></footer>
        </main>
      </div>
    </div>
  );
}
