/** Juriscope: fictitious data. Today is fixed so the demo always reads the same. */
export const HOJE = '2027-03-03';

export const FERIADOS: Record<string, string> = {
  '2027-03-26': 'Sexta-feira Santa',
  '2027-04-21': 'Tiradentes',
  '2027-05-01': 'Dia do Trabalho',
  '2027-05-27': 'Corpus Christi',
};

const D = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const iso = (d: Date) => d.toISOString().slice(0, 10);
const add = (d: Date, n = 1) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
export const isUtil = (s: string) => { const w = D(s).getUTCDay(); return w !== 0 && w !== 6 && !FERIADOS[s]; };
const nextUtil = (d: Date) => { let x = add(d); while (!isUtil(iso(x))) x = add(x); return x; };

/**
 * Deadline in business days for a publication in the electronic court gazette (DJE):
 * it counts as published on the first business day after it is made available,
 * and the count starts on the first business day after publication (Lei 11.419/2006, art. 4; CPC, arts. 219 and 224).
 */
export function prazo(disp: string, dias: number) {
  const pub = nextUtil(D(disp));
  const inicio = nextUtil(pub);
  let fim = inicio; let c = 1; const pulados: string[] = [];
  while (c < dias) { fim = add(fim); const s = iso(fim); if (isUtil(s)) c++; else if (FERIADOS[s]) pulados.push(s); }
  return { pub: iso(pub), inicio: iso(inicio), fim: iso(fim), pulados };
}

/** Business days from today until a date (0 = today). */
export function uteisAte(s: string) {
  let n = 0; let x = D(HOJE); const end = D(s);
  if (end <= x) return 0;
  while (x < end) { x = add(x); if (isUtil(iso(x))) n++; }
  return n;
}

export const br = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const sem = (s: string) => SEM[D(s).getUTCDay()];

export const equipe = [
  { id: 'helena', nome: 'Helena Vasconcelos', area: 'Cível', oab: 'OAB/RS 84.211', cor: '#8b1e3f' },
  { id: 'rafael', nome: 'Rafael Moura', area: 'Trabalhista', oab: 'OAB/RS 102.377', cor: '#2f6f73' },
  { id: 'bianca', nome: 'Bianca Torres', area: 'Federal e tributário', oab: 'OAB/RS 97.540', cor: '#b7791f' },
  { id: 'otavio', nome: 'Otávio Lins', area: 'Tribunais superiores', oab: 'OAB/RS 66.019', cor: '#3b4a8c' },
];
export const pessoa = (id: string) => equipe.find((e) => e.id === id)!;

type Seg = string | [string, 'ato' | 'prazo' | 'parte' | 'adv'];
export type Pub = {
  id: string; trib: string; orgao: string; disp: string; proc: string; cliente: string;
  texto: Seg[]; ato: string; dias: number; resp: string; conf: number; evento?: { data: string; hora: string }; nova?: boolean;
};

export const pubsBase: Pub[] = [
  { id: 'p1', trib: 'TJRS', orgao: '15ª Câmara Cível', disp: '2027-03-02', proc: '5012345-67.2026.8.21.0001', cliente: 'Metalúrgica Guaíba Ltda.',
    texto: ['Intimação. ', ['Fica a parte apelada intimada', 'parte'], ' para, querendo, apresentar ', ['contrarrazões ao recurso de apelação', 'ato'], ' no prazo de ', ['15 (quinze) dias', 'prazo'], ', nos termos do art. 1.010, § 1º, do CPC. Adv.: ', ['Helena Vasconcelos (OAB/RS 84.211)', 'adv'], '.'],
    ato: 'Contrarrazões de apelação', dias: 15, resp: 'helena', conf: 0.98 },
  { id: 'p2', trib: 'TRT4', orgao: '12ª Vara do Trabalho de Porto Alegre', disp: '2027-03-02', proc: '0020345-11.2026.5.04.0012', cliente: 'Transportes Pampa S.A.',
    texto: ['Notificação. ', ['Ciência à reclamada', 'parte'], ' da sentença de parcial procedência. Querendo, ', ['interponha recurso ordinário', 'ato'], ' no prazo de ', ['8 (oito) dias', 'prazo'], ' (CLT, art. 895). Adv.: ', ['Rafael Moura (OAB/RS 102.377)', 'adv'], '.'],
    ato: 'Recurso ordinário', dias: 8, resp: 'rafael', conf: 0.97 },
  { id: 'p3', trib: 'TJRS', orgao: '2ª Vara de Execuções Fiscais', disp: '2027-03-01', proc: '5087654-10.2025.8.21.0010', cliente: 'Clínica Bem Viver Ltda.',
    texto: ['Intimação. ', ['Intime-se a executada', 'parte'], ' para ', ['pagamento das custas finais', 'ato'], ' no prazo de ', ['5 (cinco) dias', 'prazo'], ', sob pena de inscrição em dívida ativa. Adv.: ', ['Bianca Torres (OAB/RS 97.540)', 'adv'], '.'],
    ato: 'Pagamento de custas finais', dias: 5, resp: 'bianca', conf: 0.95 },
  { id: 'p4', trib: 'STJ', orgao: 'Segunda Turma', disp: '2027-03-01', proc: 'REsp 2.145.678/RS', cliente: 'Construtora Aurora S.A.',
    texto: ['Intimação. ', ['Intime-se a parte agravada', 'parte'], ' para apresentar ', ['contrarrazões ao agravo interno', 'ato'], ' no prazo de ', ['15 (quinze) dias', 'prazo'], ' (CPC, art. 1.021, § 2º). Adv.: ', ['Otávio Lins (OAB/RS 66.019)', 'adv'], '.'],
    ato: 'Contrarrazões ao agravo interno', dias: 15, resp: 'otavio', conf: 0.96 },
  { id: 'p5', trib: 'TJRS', orgao: '4º Juizado Especial Cível', disp: '2027-02-26', proc: '9001234-56.2026.8.21.3001', cliente: 'Auto Peças Farroupilha',
    texto: ['Intimação das partes. ', ['Audiência de conciliação', 'ato'], ' designada para ', ['18/03/2027, às 14h30', 'prazo'], ', por videoconferência. ', ['Partes e procuradores', 'parte'], ' devem acessar o link com 10 minutos de antecedência.'],
    ato: 'Audiência de conciliação', dias: 0, evento: { data: '2027-03-18', hora: '14:30' }, resp: 'helena', conf: 0.99 },
];

/** Arrives when the gazette is synced: a 30 business-day deadline that crosses Good Friday. */
export const pubNova: Pub = {
  id: 'p0', trib: 'TRF4', orgao: '3ª Vara Federal de Porto Alegre', disp: '2027-03-02', proc: '5003456-22.2026.4.04.7100', cliente: 'Agro Vale Verde Ltda.', nova: true,
  texto: ['Ato ordinatório. ', ['Vista à parte autora', 'parte'], ' para ', ['manifestação sobre o laudo pericial e a contestação da União', 'ato'], ', no prazo de ', ['30 (trinta) dias úteis', 'prazo'], '. Adv.: ', ['Bianca Torres (OAB/RS 97.540)', 'adv'], '.'],
  ato: 'Manifestação sobre laudo pericial', dias: 30, resp: 'bianca', conf: 0.97,
};

export type Prazo = { id: string; data: string; titulo: string; proc: string; cliente: string; resp: string; hora?: string };
export const prazosBase: Prazo[] = [
  { id: 'a1', data: '2027-03-04', titulo: 'Embargos de declaração', proc: '5034567-80.2026.8.21.0001', cliente: 'Lima & Souza Comércio', resp: 'helena' },
  { id: 'a2', data: '2027-03-05', titulo: 'Impugnação ao cumprimento de sentença', proc: '5023456-12.2025.8.21.0001', cliente: 'Plásticos Estrela', resp: 'helena' },
  { id: 'a3', data: '2027-03-09', titulo: 'Contestação', proc: '0020777-45.2026.5.04.0003', cliente: 'Hotel Atlântico', resp: 'rafael' },
  { id: 'a4', data: '2027-03-10', titulo: 'Recurso de embargos à execução fiscal', proc: '5009876-33.2026.4.04.7100', cliente: 'Distribuidora Litoral', resp: 'bianca' },
  { id: 'a5', data: '2027-03-12', titulo: 'Memoriais', proc: '5045678-90.2025.8.21.0001', cliente: 'Rede Sul Farmácias', resp: 'helena' },
  { id: 'a6', data: '2027-03-17', titulo: 'Agravo de instrumento', proc: '5056789-01.2026.8.21.0001', cliente: 'Cerâmica Vale do Taquari', resp: 'otavio' },
  { id: 'a7', data: '2027-03-23', titulo: 'Réplica', proc: '0021111-22.2026.5.04.0019', cliente: 'Supermercado Dalla', resp: 'rafael' },
  { id: 'a8', data: '2027-03-31', titulo: 'Recurso especial', proc: '5067890-12.2025.8.21.0001', cliente: 'Construtora Aurora S.A.', resp: 'otavio' },
  { id: 'a9', data: '2027-04-07', titulo: 'Manifestação sobre cálculos', proc: '5078901-23.2025.4.04.7100', cliente: 'Indústria Moinho Sul', resp: 'bianca' },
];

export const processos = [
  { proc: '5012345-67.2026.8.21.0001', cliente: 'Metalúrgica Guaíba Ltda.', area: 'Cível', fase: 'Apelação', valor: 1_240_000, risco: 0.34, resp: 'helena' },
  { proc: '0020345-11.2026.5.04.0012', cliente: 'Transportes Pampa S.A.', area: 'Trabalhista', fase: 'Sentença', valor: 386_000, risco: 0.62, resp: 'rafael' },
  { proc: '5003456-22.2026.4.04.7100', cliente: 'Agro Vale Verde Ltda.', area: 'Tributário', fase: 'Perícia', valor: 2_870_000, risco: 0.41, resp: 'bianca' },
  { proc: '5087654-10.2025.8.21.0010', cliente: 'Clínica Bem Viver Ltda.', area: 'Execução fiscal', fase: 'Custas', valor: 92_000, risco: 0.18, resp: 'bianca' },
  { proc: 'REsp 2.145.678/RS', cliente: 'Construtora Aurora S.A.', area: 'Cível', fase: 'Recurso especial', valor: 4_600_000, risco: 0.55, resp: 'otavio' },
  { proc: '9001234-56.2026.8.21.3001', cliente: 'Auto Peças Farroupilha', area: 'Consumidor', fase: 'Conciliação', valor: 38_000, risco: 0.22, resp: 'helena' },
  { proc: '5034567-80.2026.8.21.0001', cliente: 'Lima & Souza Comércio', area: 'Cível', fase: 'Embargos', valor: 515_000, risco: 0.47, resp: 'helena' },
  { proc: '0020777-45.2026.5.04.0003', cliente: 'Hotel Atlântico', area: 'Trabalhista', fase: 'Instrução', valor: 214_000, risco: 0.71, resp: 'rafael' },
  { proc: '5009876-33.2026.4.04.7100', cliente: 'Distribuidora Litoral', area: 'Execução fiscal', fase: 'Embargos', valor: 1_730_000, risco: 0.38, resp: 'bianca' },
  { proc: '5056789-01.2026.8.21.0001', cliente: 'Cerâmica Vale do Taquari', area: 'Cível', fase: 'Agravo', valor: 860_000, risco: 0.29, resp: 'otavio' },
];
