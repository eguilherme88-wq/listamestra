// Cálculo da retenção dos registros nos sistemas de origem (Arquivo Morto Digital).
// Usado pela Lista Mestra para mostrar, em "Local & Proteção", quantos registros de cada tipo
// estão nos sistemas dentro do período de retenção. As regras são as mesmas do Arquivo Morto
// (arquivo-morto/index.html). © Partner Sistemas Modulares.
const norm = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const hoje0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
function pick(obj, caminhos) {
  for (const c of String(caminhos || '').split('|').map(s => s.trim()).filter(Boolean)) {
    let v = obj; for (const k of c.split('.')) { if (v == null) break; v = v[k]; }
    if (v !== undefined && v !== null && v !== '' && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) return v;
  }
  return undefined;
}
function paraData(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v === 'object' && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  if (typeof v === 'number') return new Date(v < 1e11 ? v * 1000 : v);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) { const d = new Date(s); return isNaN(d) ? null : d; }
  return null;
}
function lerRetencao(txt) {
  const t = norm(txt);
  if (!t) return { ok: false, texto: 'Não informado' };
  if (/permanente|indetermin|sem prazo|indefinid|para sempre/.test(t)) return { ok: false, permanente: true, texto: 'Permanente' };
  let anos = 0, meses = 0, dias = 0, achou = false;
  const re = /(\d+(?:[.,]\d+)?)\s*(?:\([^)]*\)\s*)?(anos?|mes(?:es)?|semanas?|dias?)/g; let m;
  while ((m = re.exec(t))) {
    const n = parseFloat(m[1].replace(',', '.')); achou = true;
    if (m[2].startsWith('ano')) { anos += Math.floor(n); meses += Math.round((n % 1) * 12); }
    else if (m[2].startsWith('mes')) meses += Math.round(n);
    else if (m[2].startsWith('semana')) dias += Math.round(n * 7);
    else dias += Math.round(n);
  }
  if (!achou) return { ok: false, texto: 'Prazo não reconhecido' };
  const partes = [];
  if (anos) partes.push(anos + (anos > 1 ? ' anos' : ' ano'));
  if (meses) partes.push(meses + (meses > 1 ? ' meses' : ' mês'));
  if (dias) partes.push(dias + (dias > 1 ? ' dias' : ' dia'));
  return { ok: true, anos, meses, dias, texto: partes.join(' e ') };
}
function somaRet(base, r) {
  if (!base || !r || !r.ok) return null;
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const dia = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + r.anos * 12 + r.meses);
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  d.setDate(d.getDate() + r.dias);
  return d;
}
function listaDe(raw, cfg) { let v = raw; for (const k of String(cfg.lista).split('.')) { if (v == null) break; v = v[k]; } return Array.isArray(v) ? v : null; }
function condOk(x, cond) {
  if (!cond || !cond.tipo) return true;
  const v = pick(x, cond.campo);
  if (cond.tipo === 'preenchido') return v !== undefined;
  if (cond.tipo === 'diferente') return norm(v) !== norm(cond.valor);
  if (cond.tipo === 'igual') return norm(v) === norm(cond.valor);
  return true;
}

// Lê os sistemas conectados no Arquivo Morto e conta, por registro da Lista Mestra:
// total na origem, em retenção, vencendo em breve, com retenção vencida e em uso (abertos).
// F = módulos do Firebase (app + firestore) já carregados pela Lista Mestra.
export async function contarRetencao(F, config, registros) {
  const out = new Map(), cache = new Map(), avisoDias = +(config && config.avisoDias) || 90;
  const h = hoje0(), aviso = new Date(h); aviso.setDate(aviso.getDate() + avisoDias);
  for (const reg of registros || []) {
    const cfg = config && config.fontes && config.fontes[reg.id];
    if (!cfg || cfg.tipo !== 'firestore') continue;
    const r = { sistema: cfg.nomeSistema || '', total: 0, emRetencao: 0, proximos: 0, vencidos: 0, emUso: 0, semData: 0, erro: null, em: Date.now() };
    try {
      const chave = cfg.fb.projectId + '|' + cfg.doc;
      if (!cache.has(chave)) cache.set(chave, (async () => {
        const nome = 'lm-fonte-' + cfg.fb.projectId;
        const app = F.getApps().find(a => a.name === nome) || F.initializeApp(cfg.fb, nome);
        let db; try { db = F.initializeFirestore(app, {}); } catch (e) { db = F.getFirestore(app); }
        const snap = await F.getDoc(F.doc(db, cfg.doc));
        if (!snap.exists()) throw new Error('Sistema de origem sem dados.');
        const d = snap.data(); return cfg.campoJson ? JSON.parse(d[cfg.campoJson] || '{}') : d;
      })());
      const arr = listaDe(await cache.get(chave), cfg);
      if (!arr) throw new Error('Lista "' + cfg.lista + '" não encontrada no sistema.');
      const ret = lerRetencao(reg.retention);
      for (const x of arr) {
        if (!x || typeof x !== 'object') continue;
        r.total++;
        if (!condOk(x, cfg.cond)) { r.emUso++; continue; }
        const base = paraData(pick(x, cfg.campoData)), venc = somaRet(base, ret);
        if (!ret.ok || !base) { r.semData++; continue; }
        if (venc <= h) r.vencidos++; else { r.emRetencao++; if (venc <= aviso) r.proximos++; }
      }
    } catch (e) { r.erro = (e && e.message) || String(e); }
    out.set(reg.id, r);
  }
  return out;
}
