import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Boxes, LayoutDashboard, ShieldCheck, FileText, ClipboardList, Building2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePapeis } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Controle Patrimonial FAPDF" }, { name: "description", content: "Sistema de controle patrimonial da Fundação de Apoio à Pesquisa do Distrito Federal." }] }),
  component: Index,
});
const ADMIN_EMAIL = "lopesyasmin690@gmail.com";

function Index() {
  const { data: papeis } = usePapeis();
  const isAdmin = Boolean(papeis?.admin && papeis.email?.trim().toLowerCase() === ADMIN_EMAIL);
  const adminPath = isAdmin ? "/admin" : "/auth";
  const cards = [
    { titulo: "Consulta patrimonial", descricao: "Consulte bens, tombamentos, setores de carga, localização e situação dos registros.", detalhe: "ACERVO", icon: LayoutDashboard, to: "/painel" as const },
    { titulo: "Termos de cessão", descricao: "Consulte os instrumentos de cessão e os patrimônios vinculados a cada órgão.", detalhe: "CESSÕES", icon: FileText, to: "/termos-cessao" as const },
    { titulo: "Administração", descricao: "Gerencie os cadastros e as informações patrimoniais conforme seu nível de acesso.", detalhe: "ACESSO RESTRITO", icon: ShieldCheck, to: adminPath },
  ];
  return (
    <div className="min-h-screen bg-[#f3f6f8] text-[#243746]">
      <header className="sticky top-0 z-30 border-b border-[#dce4e9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-[#203f53] text-[#e2a22a]"><Boxes className="size-5" /></span>
            <span><span className="block font-display text-sm font-semibold tracking-tight sm:text-base">Controle Patrimonial FAPDF</span><span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.13em] text-slate-500">Fundação de Apoio à Pesquisa do DF</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 text-xs font-medium text-slate-500 md:inline-flex"><span className="size-1.5 rounded-full bg-emerald-500" /> Plataforma institucional</span>
            <Button asChild size="sm" className="bg-[#365d77] text-white hover:bg-[#29485d]"><Link to="/painel">Acessar sistema <ArrowRight className="ml-2 size-4" /></Link></Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
        <section className="relative isolate overflow-hidden rounded-xl bg-[#203f53] shadow-[0_16px_45px_rgba(32,63,83,0.13)]">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[38%] border-l border-white/[0.07] lg:block" />
          <div aria-hidden="true" className="absolute -right-24 -top-36 size-[440px] rounded-full border border-white/[0.08]" />
          <div aria-hidden="true" className="absolute -right-5 -top-16 size-[300px] rounded-full border-[48px] border-white/[0.035]" />
          <div className="relative grid gap-10 px-7 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:px-14 lg:py-16">
            <div className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/75"><span className="size-1.5 rounded-full bg-[#e2a22a]" /> Gestão e controle patrimonial</div>
              <h1 className="max-w-2xl font-display text-3xl font-semibold leading-[1.16] tracking-tight text-white sm:text-4xl lg:text-[2.8rem]">Informação patrimonial organizada, acessível e confiável.</h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base">Ambiente institucional para consulta, acompanhamento e gestão dos bens patrimoniais da Fundação de Apoio à Pesquisa do Distrito Federal.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-11 bg-[#e2a22a] px-5 font-semibold text-[#20313b] hover:bg-[#efb846]"><Link to="/painel">Acessar consulta patrimonial <ArrowRight className="ml-2 size-4" /></Link></Button>
                <Button asChild size="lg" variant="outline" className="h-11 border-white/25 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"><Link to={adminPath}><ShieldCheck className="mr-2 size-4" /> Área administrativa</Link></Button>
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="ml-auto max-w-[330px] rounded-lg border border-white/15 bg-white/[0.06] p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-4"><div className="flex items-center gap-2 text-sm font-medium text-white"><ClipboardList className="size-4 text-[#e2a22a]" /> Gestão patrimonial</div><span className="rounded bg-emerald-400/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-emerald-200">Institucional</span></div>
                <div className="space-y-4 py-5">
                  {[{icon:Boxes,label:"Acervo patrimonial",detail:"Consulta de tombamentos"},{icon:FileText,label:"Termos de cessão",detail:"Relação de bens cedidos"},{icon:Building2,label:"Setores e unidades",detail:"Organização por localização"}].map((item)=><div key={item.label} className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-md bg-white/10 text-[#e2a22a]"><item.icon className="size-4" /></span><span><span className="block text-xs font-semibold text-white">{item.label}</span><span className="mt-0.5 block text-[10px] text-white/55">{item.detail}</span></span><CheckCircle2 className="ml-auto size-4 text-white/35" /></div>)}
                </div>
                <div className="border-t border-white/10 pt-3 text-[10px] tracking-wide text-white/45">FAPDF · DISTRITO FEDERAL</div>
              </div>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#e2a22a]" />
        </section>
        <section className="mt-11">
          <div className="mb-5"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a6a13]">Módulos do sistema</p><h2 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-[#243746] sm:text-2xl">Acesso rápido</h2><p className="mt-1 text-sm text-slate-500">Selecione o ambiente que deseja acessar.</p></div>
          <div className="grid gap-4 md:grid-cols-3">
            {cards.map((card)=><Link key={card.titulo} to={card.to} className="group rounded-lg border border-[#dce4e9] bg-white p-5 shadow-[0_2px_8px_rgba(25,45,60,0.025)] transition-all hover:-translate-y-0.5 hover:border-[#9aafbd] hover:shadow-[0_12px_30px_rgba(25,45,60,0.08)] sm:p-6">
              <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-md bg-[#eaf0f4] text-[#365d77] transition-colors group-hover:bg-[#365d77] group-hover:text-white"><card.icon className="size-5" /></span><ArrowRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#365d77]" /></div>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9a6a13]">{card.detalhe}</p><h3 className="mt-1.5 font-display text-base font-semibold text-[#243746]">{card.titulo}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{card.descricao}</p>
            </Link>)}
          </div>
        </section>
        <section className="mt-10 grid gap-6 rounded-lg border border-[#dce4e9] bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9a6a13]">Unidade responsável</p><h2 className="mt-1.5 font-display text-lg font-semibold text-[#243746]">Gerência de Patrimônio e Transporte</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Plataforma de apoio à organização, consulta e acompanhamento dos registros patrimoniais da Fundação de Apoio à Pesquisa do Distrito Federal.</p></div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 sm:border-l sm:border-[#dce4e9] sm:pl-8"><Building2 className="size-5 text-[#365d77]" /> FAPDF · GOVERNO DO DISTRITO FEDERAL</div>
        </section>
        <footer className="mt-8 flex flex-col gap-1 border-t border-[#dce4e9] pt-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Controle Patrimonial FAPDF</span><span>Ambiente institucional de consulta e gestão</span></footer>
      </main>
    </div>
  );
}
