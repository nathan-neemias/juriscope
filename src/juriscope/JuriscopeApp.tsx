import { useEffect, useMemo, useRef, useState } from 'react';
import { TourLayer, Toast, useToast, useTourCursor, Icon, brl, type TourBase } from '../kit/tour';
import { HOJE, FERIADOS, prazo, uteisAte, br, sem, equipe, pessoa, pubsBase, pubNova, prazosBase, processos, type Pub, type Prazo } from './data';
import './juriscope.css';

/**
 * Juriscope: reads court gazette publications, finds the act and the deadline,
 * counts business days (weekends and holidays) and puts the deadline on the lawyer's calendar.
 * demo = a tour step (scripted, read-only); null = fully interactive.
 */
type View = 'pubs' | 'agenda' | 'procs';
type Step = TourBase & { view: View; synced?: boolean; sel?: string; phase?: 'reading' | 'done'; created?: boolean; month?: string; day?: string; toast?: string; sort?: boolean };

export const TOUR: Step[] = [
  { view: 'pubs', cursor: 'list', caption: 'As publicações do Diário de Justiça chegam sozinhas toda manhã.' },
  { view: 'pubs', cursor: 'sync', synced: true, click: true, caption: 'Sincronizou: chegou uma intimação nova do TRF4.' },
  { view: 'pubs', cursor: 'pub-p0', synced: true, sel: 'p0', phase: 'reading', click: true, caption: 'A IA lê a intimação e marca o ato, a parte e o prazo.' },
  { view: 'pubs', cursor: 'x-fim', synced: true, sel: 'p0', phase: 'done', caption: '30 dias úteis, pulando fins de semana e a Sexta-feira Santa.' },
  { view: 'pubs', cursor: 'criar', synced: true, sel: 'p0', phase: 'done', created: true, click: true, toast: 'Prazo criado para 15/04 · Bianca Torres', caption: 'Um clique e o prazo vai para a agenda da responsável.' },
  { view: 'agenda', cursor: 'day-2027-04-15', synced: true, created: true, month: '2027-04', day: '2027-04-15', click: true, caption: 'A agenda mostra feriados e avisa 2 dias úteis antes.' },
  { view: 'agenda', cursor: 'day-2027-03-04', synced: true, created: true, month: '2027-03', day: '2027-03-04', click: true, caption: 'Em vermelho, o que vence amanhã.' },
  { view: 'procs', cursor: 'nav-procs', synced: true, created: true, click: true, caption: 'Todos os processos com valor, risco e próximo prazo.' },
  { view: 'procs', cursor: 'sort', synced: true, created: true, sort: true, click: true, caption: 'Ordene pelo risco e veja onde agir primeiro.' },
];

const NAV: { id: View; label: string; icon: string }[] = [
  { id: 'pubs', label: 'Publicações', icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5' },
  { id: 'agenda', label: 'Agenda de prazos', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5' },
  { id: 'procs', label: 'Processos', icon: 'M3 7h18M3 12h18M3 17h12' },
];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ini = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const urg = (d: string) => { const u = uteisAte(d); return u <= 1 ? 'fatal' : u <= 5 ? 'semana' : 'ok'; };
const prazoDe = (p: Pub): Prazo => {
  const fim = p.evento ? p.evento.data : prazo(p.disp, p.dias).fim;
  return { id: 'n-' + p.id, data: fim, titulo: p.ato, proc: p.proc, cliente: p.cliente, resp: p.resp, hora: p.evento?.hora };
};

export default function JuriscopeApp({ demo = null }: { demo?: number | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('pubs');
  const [synced, setSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [sel, setSel] = useState<string | null>('p1');
  const [phase, setPhase] = useState<'reading' | 'done'>('done');
  const [criados, setCriados] = useState<Record<string, Prazo>>({});
  const [resp, setResp] = useState<Record<string, string>>({});
  const [month, setMonth] = useState('2027-03');
  const [day, setDay] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(false);
  const [toast, setToast] = useToast();

  const st = demo !== null ? TOUR[Math.max(0, Math.min(TOUR.length - 1, demo))] : null;
  const V = st ? st.view : view;
  const SYN = st ? !!st.synced : synced;
  const SEL = st ? st.sel ?? 'p1' : sel;
  const PH = st ? st.phase ?? 'done' : phase;
  const MON = st ? st.month ?? '2027-03' : month;
  const DAY = st ? st.day ?? null : day;
  const SORT = st ? !!st.sort : sort;
  const TOAST = st ? st.toast ?? null : toast;
  const cur = useTourCursor(root, demo, st?.cursor);
  const act = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => { if (demo === null) fn(...a); };

  const pubs = useMemo(() => {
    const all = (SYN ? [pubNova, ...pubsBase] : pubsBase).map((p) => ({ ...p, resp: resp[p.id] ?? p.resp }));
    return q ? all.filter((p) => (p.cliente + p.proc + p.orgao).toLowerCase().includes(q.toLowerCase())) : all;
  }, [SYN, resp, q]);
  const made = useMemo(() => (st ? (st.created ? { p0: prazoDe(pubNova) } : {}) : criados), [st, criados]);
  const prazos = useMemo(() => [...prazosBase, ...Object.values(made)].sort((a, b) => a.data.localeCompare(b.data)), [made]);
  const pub = pubs.find((p) => p.id === SEL) ?? null;
  const calc = pub && !pub.evento ? prazo(pub.disp, pub.dias) : null;

  useEffect(() => { if (phase !== 'reading') return; const id = setTimeout(() => setPhase('done'), 1500); return () => clearTimeout(id); }, [phase, sel]);
  const open = (id: string) => { setSel(id); setPhase('reading'); };
  const sync = () => { setSyncing(true); setTimeout(() => { setSyncing(false); setSynced(true); setToast('1 publicação nova do TRF4'); }, 1100); };
  const criar = (p: Pub) => { const pz = prazoDe(p); setCriados((c) => ({ ...c, [p.id]: pz })); setToast(`Prazo criado para ${br(pz.data)} · ${pessoa(p.resp).nome}`); };

  // calendar
  const [yy, mm] = MON.split('-').map(Number);
  const first = new Date(Date.UTC(yy, mm - 1, 1)); const lead = (first.getUTCDay() + 6) % 7;
  const nDays = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + nDays) / 7) * 7 }, (_, i) => { const d = i - lead + 1; return d >= 1 && d <= nDays ? `${MON}-${String(d).padStart(2, '0')}` : null; });
  const shift = (n: number) => { const d = new Date(Date.UTC(yy, mm - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); setDay(null); };
  const dayList = DAY ? prazos.filter((p) => p.data === DAY) : prazos.filter((p) => p.data >= HOJE).slice(0, 7);

  const procs = useMemo(() => {
    const rows = processos.filter((p) => !q || (p.cliente + p.proc).toLowerCase().includes(q.toLowerCase())).map((p) => ({ ...p, prox: prazos.find((z) => z.proc === p.proc)?.data }));
    return SORT ? [...rows].sort((a, b) => b.risco - a.risco) : rows;
  }, [q, prazos, SORT]);

  const fatais = prazos.filter((p) => urg(p.data) === 'fatal').length;
  const semana = prazos.filter((p) => uteisAte(p.data) <= 5).length;

  return (
    <div className={`jx${demo !== null ? ' is-demo' : ''}`} ref={root}>
      <aside className="jx-side">
        <div className="jx-brand"><span className="jx-mark">§</span>Juriscope</div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} data-tour={`nav-${n.id}`} className={V === n.id ? 'on' : ''} onClick={act(() => setView(n.id))}>
              <Icon d={n.icon} />{n.label}{n.id === 'pubs' && <em>{SYN ? 6 : 5}</em>}
            </button>
          ))}
        </nav>
        <div className="jx-team">
          <small>Equipe</small>
          {equipe.map((e) => <div key={e.id}><i style={{ background: e.cor }}>{ini(e.nome)}</i><span>{e.nome}<b>{e.area}</b></span></div>)}
        </div>
        <div className="jx-me"><i>VA</i><div><b>Vasconcelos Advocacia</b><span>Porto Alegre · RS</span></div></div>
      </aside>

      <section className="jx-main">
        <header className="jx-top">
          <label className="jx-search"><Icon d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5" s={16} /><input placeholder="Buscar processo ou cliente" value={q} onChange={(e) => setQ(e.target.value)} readOnly={demo !== null} /></label>
          <div className="jx-stats">
            <span><b>{fatais}</b> vencem até amanhã</span>
            <span><b>{semana}</b> nos próximos 5 dias úteis</span>
            <span className="jx-today">{sem(HOJE)}, {br(HOJE)}/2027</span>
          </div>
        </header>

        {V === 'pubs' && (
          <div className="jx-pubs">
            <div className="jx-list" data-tour="list">
              <div className="jx-list-h">
                <h2>Publicações</h2>
                <button className={`jx-btn ghost${syncing ? ' busy' : ''}`} data-tour="sync" onClick={act(sync)} disabled={SYN && demo === null}>
                  <Icon d="M20 11a8 8 0 00-14.7-4.4M4 4v4h4M4 13a8 8 0 0014.7 4.4M20 20v-4h-4" s={15} />{SYN ? 'DJE em dia' : syncing ? 'Lendo DJE…' : 'Sincronizar DJE'}
                </button>
              </div>
              {pubs.map((p) => {
                const tratada = !!made[p.id] || (!p.nova && ['p3', 'p5'].includes(p.id));
                return (
                  <button key={p.id} data-tour={`pub-${p.id}`} className={`jx-pub${SEL === p.id ? ' sel' : ''}${p.nova ? ' nova' : ''}`} onClick={act(() => open(p.id))}>
                    <div className="jx-pub-h"><span className={`jx-trib t-${p.trib}`}>{p.trib}</span><small>{p.orgao}</small>{p.nova ? <em className="jx-new">Nova</em> : tratada ? <em className="jx-ok">Tratada</em> : null}</div>
                    <b>{p.cliente}</b>
                    <span>{p.ato}{p.evento ? ` · ${br(p.evento.data)}` : ` · ${p.dias} dias`}</span>
                    <small className="jx-proc">{p.proc} · disponibilizada {br(p.disp)}</small>
                  </button>
                );
              })}
            </div>

            {pub && (
              <div className="jx-read" key={pub.id + PH}>
                <div className="jx-read-h">
                  <div><span className={`jx-trib t-${pub.trib}`}>{pub.trib}</span><h3>{pub.ato}</h3><p>{pub.proc} · {pub.orgao}</p></div>
                  <span className={`jx-ai ${PH}`}>{PH === 'reading' ? 'IA lendo…' : `IA · ${Math.round(pub.conf * 100)}% de confiança`}</span>
                </div>
                <article className={`jx-paper ${PH}`}>
                  <small>Diário de Justiça Eletrônico · disponibilizado em {br(pub.disp)}/2027</small>
                  <p>{pub.texto.map((s, i) => (typeof s === 'string' ? s : <mark key={i} className={`m-${s[1]}`} style={{ animationDelay: `${0.15 + i * 0.09}s` }}>{s[0]}</mark>))}</p>
                  <div className="jx-legend"><span className="m-ato">ato</span><span className="m-prazo">prazo</span><span className="m-parte">parte</span><span className="m-adv">advogado</span></div>
                </article>

                <div className={`jx-x ${PH}`}>
                  {calc ? (
                    <div className="jx-line">
                      {[['Disponibilização', pub.disp], ['Publicação', calc.pub], ['Início da contagem', calc.inicio], ['Vencimento', calc.fim]].map(([l, d], i) => (
                        <div key={l} className={i === 3 ? 'end' : ''} data-tour={i === 3 ? 'x-fim' : undefined}><i /><small>{l}</small><b>{sem(d)}, {br(d)}</b></div>
                      ))}
                    </div>
                  ) : (
                    <div className="jx-line one"><div className="end" data-tour="x-fim"><i /><small>Evento</small><b>{sem(pub.evento!.data)}, {br(pub.evento!.data)} às {pub.evento!.hora}</b></div></div>
                  )}
                  <div className="jx-facts">
                    <div><small>Contagem</small><b>{calc ? `${pub.dias} dias úteis` : 'Data fixa'}</b></div>
                    <div><small>Feriados no caminho</small><b>{calc && calc.pulados.length ? calc.pulados.map((d) => `${FERIADOS[d]} (${br(d)})`).join(', ') : 'Nenhum'}</b></div>
                    <div><small>Faltam</small><b>{uteisAte(calc ? calc.fim : pub.evento!.data)} dias úteis</b></div>
                    <div>
                      <small>Responsável</small>
                      <select value={pub.resp} onChange={(e) => setResp((r) => ({ ...r, [pub.id]: e.target.value }))} disabled={demo !== null}>
                        {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="jx-actions">
                    {made[pub.id] ? <span className="jx-done"><Icon d="M5 12l5 5 9-11" s={16} />Na agenda de {pessoa(pub.resp).nome.split(' ')[0]} para {br(made[pub.id].data)}</span>
                      : <button className="jx-btn" data-tour="criar" onClick={act(() => criar(pub))} disabled={PH === 'reading'}>{pub.evento ? 'Adicionar à agenda' : 'Criar prazo'}</button>}
                    <button className="jx-btn ghost" onClick={act(() => { setView('agenda'); setMonth((made[pub.id]?.data ?? prazoDe(pub).data).slice(0, 7)); setDay(made[pub.id]?.data ?? null); })}>Ver na agenda</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {V === 'agenda' && (
          <div className="jx-agenda">
            <div className="jx-cal">
              <div className="jx-cal-h">
                <h2>{MESES[mm - 1]} de {yy}</h2>
                <div><button className="jx-btn ghost sq" onClick={act(() => shift(-1))} aria-label="Mês anterior">‹</button><button className="jx-btn ghost sq" onClick={act(() => shift(1))} aria-label="Próximo mês">›</button></div>
              </div>
              <div className="jx-grid">
                {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <small key={d}>{d}</small>)}
                {cells.map((c, i) => {
                  if (!c) return <div key={i} className="jx-day off" />;
                  const items = prazos.filter((p) => p.data === c);
                  const we = i % 7 >= 5;
                  return (
                    <button key={c} data-tour={`day-${c}`} className={`jx-day${we ? ' we' : ''}${c === HOJE ? ' hoje' : ''}${DAY === c ? ' sel' : ''}${FERIADOS[c] ? ' fer' : ''}`} onClick={act(() => setDay(c === day ? null : c))}>
                      <b>{Number(c.slice(8))}</b>
                      {FERIADOS[c] && <small>{FERIADOS[c]}</small>}
                      {items.slice(0, 2).map((p) => <span key={p.id} className={`jx-chip ${urg(p.data)}${p.id.startsWith('n-') ? ' new' : ''}`}>{p.titulo}</span>)}
                      {items.length > 2 && <span className="jx-more">+{items.length - 2}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="jx-day-list">
              <h4>{DAY ? `${sem(DAY)}, ${br(DAY)}` : 'Próximos prazos'}</h4>
              {DAY && FERIADOS[DAY] && <p className="jx-fer">{FERIADOS[DAY]}: não conta como dia útil.</p>}
              {dayList.length === 0 && <p className="jx-empty">Nenhum prazo neste dia.</p>}
              {dayList.map((p) => (
                <div key={p.id} className={`jx-item ${urg(p.data)}`}>
                  <div className="jx-item-h"><b>{p.titulo}</b><span>{br(p.data)}{p.hora ? ` · ${p.hora}` : ''}</span></div>
                  <small>{p.cliente}</small>
                  <small className="jx-proc">{p.proc}</small>
                  <div className="jx-who"><i style={{ background: pessoa(p.resp).cor }}>{ini(pessoa(p.resp).nome)}</i>{pessoa(p.resp).nome}<em>{uteisAte(p.data) <= 1 ? 'vence amanhã' : `${uteisAte(p.data)} dias úteis`}</em></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {V === 'procs' && (
          <div className="jx-procs">
            <div className="jx-list-h"><h2>Processos</h2><button className={`jx-btn ghost${SORT ? ' on' : ''}`} data-tour="sort" onClick={act(() => setSort((s) => !s))}>{SORT ? 'Ordenado por risco' : 'Ordenar por risco'}</button></div>
            <div className="jx-table">
              <div className="jx-tr th"><span>Processo</span><span>Cliente</span><span>Fase</span><span>Valor da causa</span><span>Risco de perda</span><span>Próximo prazo</span><span>Responsável</span></div>
              {procs.map((p) => (
                <div key={p.proc} className="jx-tr">
                  <span className="jx-proc">{p.proc}</span>
                  <span><b>{p.cliente}</b><small>{p.area}</small></span>
                  <span>{p.fase}</span>
                  <span className="num">{brl(p.valor)}</span>
                  <span className="jx-risk"><span className="tr"><em style={{ width: `${p.risco * 100}%`, background: p.risco > 0.6 ? '#c0392b' : p.risco > 0.4 ? '#d4891a' : '#3c8d6e' }} /></span><b>{Math.round(p.risco * 100)}%</b></span>
                  <span>{p.prox ? <i className={`jx-chip ${urg(p.prox)}`}>{br(p.prox)}</i> : '—'}</span>
                  <span className="jx-who"><i style={{ background: pessoa(p.resp).cor }}>{ini(pessoa(p.resp).nome)}</i>{pessoa(p.resp).nome.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <Toast msg={TOAST} />
      {st && <TourLayer cur={cur} caption={st.caption} click={st.click} id={demo!} tint="#8b1e3f" />}
    </div>
  );
}
