import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { termosCessaoQuery, vinculosTermosQuery } from "@/lib/termos-cessao";
import type { PatrimonioView } from "@/lib/patrimonio";

const SETORES = new Set(["FAPDF","ASCOM","GEDOC","UGG","UCI","UCIGR","PROJUR","GABINETE","SUCTI","COOAC","COOTI","COOTEC","COOBE","CPTCE","SUAG","DGA","GEINF","GEMS","GEPAT","GEGEP","DIOCF"]);
const CORES = { fapdf:"#365d77", cessao:"#8064a2", ocioso:"#d49a32", inservivel:"#b95745", outros:"#89929b" };
const normalizar = (v:string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLocaleUpperCase("pt-BR");
const numero = (n:number) => n.toLocaleString("pt-BR");
const percentual = (n:number,t:number) => t ? (n/t*100).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}) : "0,0";

type Item = { id:string; nome:string; detalhe?:string; quantidade:number; ids:string[] };
type Grupo = { total:number; ids:string[]; itens:Item[] };
type Dados = { total:number; fapdf:Grupo; cessao:Grupo; ocioso:Grupo; inservivel:Grupo; outros:Grupo };

function Linha({item,grupo,total,cor,selecionado,onClick,mostrarPercentual=true}:{item:Item;grupo:number;total:number;cor:string;selecionado:boolean;onClick:()=>void;mostrarPercentual?:boolean}) {
  const p=percentual(item.quantidade,grupo);
  return <button type="button" onClick={onClick} aria-pressed={selecionado}
    title={item.nome+": "+numero(item.quantidade)+" bens; "+p+"% do grupo; "+percentual(item.quantidade,total)+"% do total geral."}
    className={"grid min-h-8 w-full grid-cols-[minmax(0,1fr)_minmax(48px,0.65fr)_auto] items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring "+(selecionado?"bg-muted ring-1 ring-primary":"")}>
    <span className="min-w-0 leading-tight">
      <span className="block whitespace-normal font-medium">{item.nome}</span>
      {item.detalhe && <span className="block whitespace-normal text-[11px] leading-tight text-muted-foreground">{item.detalhe}</span>}
    </span>
    <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><span className="block h-full rounded-full" style={{width:Math.min(100,item.quantidade/Math.max(1,grupo)*100)+"%",backgroundColor:cor}} /></span>
    <span className="whitespace-nowrap text-right font-medium tabular-nums">{numero(item.quantidade)}{mostrarPercentual?" · "+p+"%":""}</span>
  </button>;
}

export function DistribuicaoAcervo({rows,isLoadingAcervo,onFilter}:{rows:PatrimonioView[];isLoadingAcervo:boolean;onFilter:(ids:string[]|null)=>void}) {
  const [verTodos,setVerTodos]=useState(false);
  const [selecionado,setSelecionado]=useState<string|null>(null);
  const {data:termos=[],isLoading:loadingTermos,error:errorTermos}=useQuery(termosCessaoQuery);
  const {data:vinculos=[],isLoading:loadingVinculos,error:errorVinculos}=useQuery(vinculosTermosQuery);

  const dados=useMemo<Dados>(() => {
    const bens=rows.filter(r=>!r.is_teste);
    const mapaTermos=new Map(termos.map(t=>[t.id,t]));
    const porBem=new Map<string,typeof vinculos>();
    for(const v of vinculos) porBem.set(v.patrimonio_id,[...(porBem.get(v.patrimonio_id)??[]),v]);
    const criar=():Grupo=>({total:0,ids:[],itens:[]});
    const grupos={fapdf:criar(),cessao:criar(),ocioso:criar(),inservivel:criar(),outros:criar()};
    const mapas={fapdf:new Map<string,Item>(),cessao:new Map<string,Item>(),ocioso:new Map<string,Item>(),inservivel:new Map<string,Item>(),outros:new Map<string,Item>()};
    const add=(g:keyof typeof grupos,key:string,nome:string,bem:PatrimonioView,detalhe?:string)=>{
      const m=mapas[g],item=m.get(key)??{id:key,nome,detalhe,quantidade:0,ids:[]};
      item.quantidade++;item.ids.push(bem.id);m.set(key,item);
    };
    for(const bem of bens) {
      const cat=normalizar(bem.setor||"");
      // Prioridade exclusiva: situação (ocioso/inservível) > termo de cessão > setor FAPDF > Outros.
      if(cat==="BEM OCIOSO") add("ocioso","BEM OCIOSO","BEM OCIOSO",bem);
      else if(cat==="BEM INSERVIVEL") add("inservivel","BEM INSERVÍVEL","BEM INSERVÍVEL",bem);
      else {
        const vinculo=(porBem.get(bem.id)??[]).find(v=>mapaTermos.has(v.termo_id));
        const termo=vinculo?mapaTermos.get(vinculo.termo_id):undefined;
        if(termo) {
          const orgao=(termo.orgao_cessionario||"Órgão não informado").trim();
          const sigla=orgao.match(/\b(SLU|SEEDF|SMDF|SEGOV)\b/i)?.[0]?.toUpperCase();
          add("cessao",normalizar(orgao),orgao,bem);
        } else if(SETORES.has(cat)) add("fapdf",cat,cat,bem);
        else {
          const nome=bem.setor?.trim()&&bem.setor!=="—"?bem.setor.trim():"Categoria não informada";
          add("outros",nome,nome,bem);
        }
      }
    }
    for(const k of Object.keys(grupos) as (keyof typeof grupos)[]) {
      grupos[k].itens=[...mapas[k].values()].sort((a,b)=>b.quantidade-a.quantidade||a.nome.localeCompare(b.nome,"pt-BR"));
      grupos[k].total=grupos[k].itens.reduce((s,i)=>s+i.quantidade,0);
      grupos[k].ids=grupos[k].itens.flatMap(i=>i.ids);
    }
    return {total:bens.length,...grupos};
  },[rows,termos,vinculos]);

  const principais=dados.fapdf.itens.slice(0,8);
  const ocultos=dados.fapdf.itens.slice(8);
  const itensFapdf=verTodos?dados.fapdf.itens:principais;
  const grupos=[
    {key:"fapdf",label:"Bens na FAPDF",grupo:dados.fapdf,cor:CORES.fapdf},
    {key:"cessao",label:"Termos de cessão",grupo:dados.cessao,cor:CORES.cessao},
    {key:"ocioso",label:"Ociosos",grupo:dados.ocioso,cor:CORES.ocioso},
    {key:"inservivel",label:"Inservíveis",grupo:dados.inservivel,cor:CORES.inservivel},
  ];
  const totalSoma=dados.fapdf.total+dados.cessao.total+dados.ocioso.total+dados.inservivel.total+dados.outros.total;
  const resumo="Dos "+numero(dados.total)+" bens, "+numero(dados.fapdf.total)+" ("+percentual(dados.fapdf.total,dados.total)+"%) estão na FAPDF, "+numero(dados.cessao.total)+" ("+percentual(dados.cessao.total,dados.total)+"%) estão em termos de cessão, "+numero(dados.ocioso.total)+" ("+percentual(dados.ocioso.total,dados.total)+"%) estão ociosos e "+numero(dados.inservivel.total)+" ("+percentual(dados.inservivel.total,dados.total)+"%) estão inservíveis."+(dados.outros.total?" Outros: "+numero(dados.outros.total)+" ("+percentual(dados.outros.total,dados.total)+"%).":"");
  const selecionar=(key:string,ids:string[])=>{const novo=selecionado===key?null:key;setSelecionado(novo);onFilter(novo?ids:null);};
  const cabecalho=(key:string,label:string,g:Grupo,compacto=false)=><button type="button" onClick={()=>selecionar(key,g.ids)} aria-pressed={selecionado===key} className={"flex w-full items-center justify-between gap-3 rounded-md text-left hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring "+(compacto?"p-2":"p-3")+(selecionado===key?" bg-muted ring-1 ring-primary":"")}><span className="font-semibold">{label}</span><span className="shrink-0 text-right"><strong className="text-lg tabular-nums">{numero(g.total)}</strong><span className="ml-2 text-xs text-muted-foreground">{percentual(g.total,dados.total)}% do total geral</span></span></button>;

  return <section className="rounded-xl border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><h2 className="text-base font-semibold">Distribuição de todo o patrimônio da FAPDF</h2><p className="mt-1 text-sm text-muted-foreground">Quantidade de bens por setor responsável pela carga patrimonial. O gráfico considera todo o acervo e não acompanha os filtros da consulta.</p></div>
      <div className="text-right"><div className="text-xs text-muted-foreground">Total considerado</div><div className="text-2xl font-semibold tabular-nums">{numero(dados.total)}</div></div>
    </div>
    {isLoadingAcervo||loadingTermos||loadingVinculos?<p className="py-8 text-center text-sm text-muted-foreground">Carregando distribuição…</p>:<>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{resumo}</p>
      <div className="mt-4" role="img" aria-label={"Barra empilhada dos "+numero(dados.total)+" bens: "+grupos.map(g=>g.label+" "+numero(g.grupo.total)+" ("+percentual(g.grupo.total,dados.total)+"%)").join("; ")+(dados.outros.total?"; Outros "+numero(dados.outros.total):"")}>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          {grupos.map(g=><span key={g.key} title={g.label+": "+numero(g.grupo.total)+" ("+percentual(g.grupo.total,dados.total)+"%)"} style={{width:(dados.total?g.grupo.total/dados.total*100:0)+"%",backgroundColor:g.cor}} />)}
          {dados.outros.total>0&&<span title={"Outros: "+numero(dados.outros.total)} style={{width:(dados.outros.total/Math.max(1,dados.total)*100)+"%",backgroundColor:CORES.outros}} />}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {grupos.map(g=><span key={g.key}>{g.label} — {numero(g.grupo.total)} ({percentual(g.grupo.total,dados.total)}%)</span>)}
        {dados.outros.total>0&&<span>Outros — {numero(dados.outros.total)} ({percentual(dados.outros.total,dados.total)}%)</span>}
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <div className="rounded-lg border p-3">
          <div className="mb-2">{cabecalho("fapdf","Bens na FAPDF (setores)",dados.fapdf)}</div>
          <div className="space-y-0.5">{itensFapdf.map(item=><Linha key={item.id} item={item} grupo={dados.fapdf.total} total={dados.total} cor={CORES.fapdf} selecionado={selecionado===item.id} onClick={()=>selecionar(item.id,item.ids)}/>)}</div>
          {ocultos.length>0&&<button type="button" className="mt-2 px-2 text-xs font-semibold text-primary underline underline-offset-2" onClick={()=>setVerTodos(v=>!v)}>{verTodos?"Ver menos":"Ver todos ("+ocultos.length+" setores)"}</button>}
        </div>
        <div className="rounded-lg border p-3">
          <div className="mb-2">{cabecalho("cessao","Termos de cessão",dados.cessao)}</div>
          <div className="space-y-0.5">{dados.cessao.itens.map(item=><Linha key={item.id} item={item} grupo={dados.cessao.total} total={dados.total} cor={CORES.cessao} selecionado={selecionado===item.id} onClick={()=>selecionar(item.id,item.ids)} mostrarPercentual={false}/>)}</div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-3"><button type="button" onClick={()=>selecionar("ocioso",dados.ocioso.ids)} aria-pressed={selecionado==="ocioso"} className={"flex w-full items-center justify-between rounded text-left hover:bg-muted/60 "+(selecionado==="ocioso"?"bg-muted":"")}><span className="font-semibold">Bens ociosos</span><span className="text-xs text-muted-foreground">{percentual(dados.ocioso.total,dados.total)}% do total geral</span></button><button type="button" onClick={()=>selecionar("ocioso",dados.ocioso.ids)} className="mt-1 block w-full text-left text-3xl font-semibold tabular-nums" style={{color:CORES.ocioso}}>{numero(dados.ocioso.total)}</button></div>
        <div className="rounded-lg border p-3"><button type="button" onClick={()=>selecionar("inservivel",dados.inservivel.ids)} aria-pressed={selecionado==="inservivel"} className={"flex w-full items-center justify-between rounded text-left hover:bg-muted/60 "+(selecionado==="inservivel"?"bg-muted":"")}><span className="font-semibold">Bens inservíveis</span><span className="text-xs text-muted-foreground">{percentual(dados.inservivel.total,dados.total)}% do total geral</span></button><button type="button" onClick={()=>selecionar("inservivel",dados.inservivel.ids)} className="mt-1 block w-full text-left text-3xl font-semibold tabular-nums" style={{color:CORES.inservivel}}>{numero(dados.inservivel.total)}</button></div>
      </div>
      {dados.outros.total>0&&<div className="mt-4 rounded-lg border border-amber-500/50 bg-amber-50/50 p-3 text-sm text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><strong>Atenção: há categorias fora dos grupos definidos.</strong> Outros reúne {numero(dados.outros.total)} bem(ns): {dados.outros.itens.map(i=>i.nome+" ("+i.quantidade+")").join(", ")}. Esses registros foram mantidos no total.</div>}
      {(errorTermos||errorVinculos)&&<p className="mt-3 text-sm text-destructive">Não foi possível carregar todos os vínculos de cessão. A classificação pode estar incompleta.</p>}
      <p className="mt-3 text-xs text-muted-foreground">Regra de prioridade para evitar dupla contagem: BEM OCIOSO e BEM INSERVÍVEL; depois, vínculo com termo de cessão; em seguida, setor da FAPDF; os demais registros ficam em Outros.</p>
      {totalSoma!==dados.total&&<p className="mt-3 text-sm text-destructive">Atenção: a soma dos grupos ({numero(totalSoma)}) não confere com o total considerado ({numero(dados.total)}).</p>}
      {selecionado&&<div className="mt-3 flex items-center justify-between gap-2 rounded-md border p-2 text-sm"><span>Filtro de distribuição aplicado à tabela abaixo.</span><button type="button" className="font-semibold text-primary underline underline-offset-2" onClick={()=>{setSelecionado(null);onFilter(null);}}>Limpar filtro</button></div>}
    </>}
  </section>;
}
