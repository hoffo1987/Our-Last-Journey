// Interfaccia di battaglia (DOM vero sopra il diorama): Ordito, nemici, eroi, comandi, battute,
// la scelta su un Frammento caduto dentro lo scontro e la sconfitta.
//
// Disegna SOLO ciò che le passa la scena, che lo prende da observe() e observePreview() del motore
// (voce 1b-20, CONTRATTI §5.1): nessun campo dello stato grezzo arriva qui. Le parole che aggiunge
// di suo sono quelle di docs/gate0/interfaccia.json (schermate «battaglia» e «sconfitta») e i testi
// di NARRATIVA (§5.8 «Effetto», §12 Lessico) raccolti in src/data/lessico.js.
//
// Tastiera (target P7): frecce su e giù (o W e S) nei menu, Invio o Spazio per confermare, Esc (o
// Backspace, X) per tornare indietro. Il focus è sempre visibile; gli eventi che contano passano da
// una regione aria-live. Con «Riduci movimento» i numeri dei danni non volano e l'Infranto non pulsa;
// con «Riduci lampi» nessun elemento lampeggia (styles/main.css).

import { h } from './dom.js';
import { rovingFocus } from '../core/input.js';
import { EFFETTI, ELEMENTI, POSTURE, LESSICO_PER_ID, LESSICO_DI_ABILITA, NOTE_DEL_CALORE, notaDelCalore } from '../data/lessico.js';
import { bruciaTesto } from './frammento.js';

/** Le parole dell'interfaccia di battaglia (interfaccia.json: «battaglia», «sconfitta»; «Avanti» è del dialogo). */
export const ETICHETTE = Object.freeze({
  vita: 'Vita',
  calore: 'Calore',
  oggetti: 'Oggetti',
  bersaglio: 'Bersaglio',
  indietro: 'Indietro',
  turnoDi: 'Turno di',
  caduto: 'Il party è caduto.',
  riprova: 'Riprova',
  titolo: 'Torna al titolo',
  avanti: 'Avanti',
});

const SLOT = 8;

/**
 * @param o.root       contenitore della scena
 * @param o.nome       (unitId) => nome a schermo (eroi; nemici numerati per ondata)
 * @param o.lessico    (idVoce) => true se la riga del Lessico va mostrata accanto al termine (prima comparsa)
 * @param o.onFocus    (azione | null) => void   il cursore è su un'azione: la scena chiede l'anteprima
 * @param o.onScegli   (azione) => void          il giocatore conferma un'azione
 * @param o.suono      (id) => void              suoni dell'interfaccia (ui-sposta, ui-conferma, ui-annulla)
 */
export function createBattleUI({ root, nome, lessico = () => false, onFocus = () => {}, onScegli = () => {}, suono = () => {} }) {
  const doc = root.ownerDocument;

  // — Ordito —
  const diTurnoNome = h('span', { class: 'ordito-nome' });
  const caselle = Array.from({ length: SLOT }, (_, i) => h('li', { class: 'casella', dataset: { slot: String(i) } }));
  const orditoRiga = h('p', { class: 'lessico-riga', hidden: true });
  const ordito = h('section', { class: 'pannello ordito', 'aria-label': 'Ordito', hidden: true },
    h('div', { class: 'ordito-di-turno' }, h('span', { class: 'ordito-etichetta' }, ETICHETTE.turnoDi), diTurnoNome),
    h('ol', { class: 'ordito-caselle' }, caselle),
    orditoRiga);

  // — Nemici ed eroi —
  const elencoNemici = h('ul', { class: 'carte' });
  const elencoEroi = h('ul', { class: 'carte' });
  const nemici = h('section', { class: 'lato nemici', 'aria-label': 'Nemici' }, elencoNemici);
  const eroi = h('section', { class: 'lato eroi', 'aria-label': 'Eroi' }, elencoEroi);

  // — Comandi —
  const comandiTitolo = h('h2', { class: 'comandi-titolo', id: 'comandi-titolo' });
  const elencoComandi = h('div', { class: 'comandi-elenco', role: 'group', 'aria-labelledby': 'comandi-titolo' });
  const comandi = h('section', { class: 'pannello comandi', hidden: true, dataset: { stato: 'chiuso' } }, comandiTitolo, elencoComandi);

  // — Battute, cronaca, annunci —
  const voceNome = h('span', { class: 'voce-nome' });
  const voceTesto = h('span', { class: 'voce-testo' });
  const voce = h('p', { class: 'pannello voce', hidden: true }, voceNome, voceTesto);
  const voceLive = h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const cronaca = h('p', { class: 'cronaca', 'aria-hidden': 'true' });
  const annunci = h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });

  const quiete = h('div', { class: 'battaglia-quiete', tabindex: '-1', 'aria-hidden': 'true' });
  const strato = h('div', { class: 'strato-battaglia', hidden: true });
  const el = h('div', { class: 'battaglia' }, quiete, ordito, nemici, eroi, comandi, voce, cronaca, voceLive, annunci, strato);
  root.append(el);

  const carte = new Map(); // unitId → { el, dati, lato }
  let ultimaVista = null;
  let anteprimaAttiva = null;

  // ——— Cartelle ———

  function barra(classe, valore, massimo) {
    const pct = massimo > 0 ? Math.max(0, Math.min(100, (100 * valore) / massimo)) : 0;
    const riempi = h('span', { class: 'barra-riempi' });
    riempi.style.width = `${pct}%`;
    return h('span', { class: `barra ${classe}`, 'aria-hidden': 'true' }, riempi);
  }

  function riga(id) {
    if (!lessico(id)) return null;
    return h('span', { class: 'lessico-riga' }, LESSICO_PER_ID[id].riga);
  }

  function disegnaNemico(c) {
    const d = c.dati;
    const parti = [h('p', { class: 'carta-nome' }, nome(d.id))];
    if (d.hp !== null) {
      parti.push(h('p', { class: 'carta-riga' },
        h('span', { class: 'carta-etichetta' }, ETICHETTE.vita), barra('vita', d.hp, d.maxHp),
        h('span', { class: 'carta-numeri' }, `${d.hp}/${d.maxHp}`)));
    }
    if (d.maxShield > 0 && d.shield !== null) {
      const tacche = Array.from({ length: d.maxShield }, (_, i) => h('span', { class: i < d.shield ? 'tacca piena' : 'tacca' }));
      parti.push(h('p', { class: 'carta-riga' },
        h('span', { class: 'carta-etichetta' }, LESSICO_PER_ID.risonanza.termine),
        h('span', { class: 'risonanza', role: 'img', 'aria-label': `${d.shield}/${d.maxShield}` }, tacche)));
      const r = riga('risonanza');
      if (r) parti.push(r);
    }
    if (d.infranto) {
      parti.push(h('p', { class: 'carta-stato infranto' }, LESSICO_PER_ID.infranto.termine));
      const r = riga('infranto');
      if (r) parti.push(r);
    }
    if (d.telegraph) parti.push(h('p', { class: 'carta-annuncio' }, d.telegraph.name));
    const deboli = d.known?.weak ?? [];
    if (deboli.length) parti.push(h('p', { class: 'carta-debolezze' }, deboli.map((e) => ELEMENTI[e] ?? e).join(' · ')));
    if (c.rivela) parti.push(h('p', { class: 'carta-rivela' }, c.rivela));
    c.corpo.replaceChildren(...parti);
    c.el.dataset.hp = String(d.hp ?? '');
    c.el.dataset.maxHp = String(d.maxHp ?? '');
    c.el.dataset.shield = String(d.shield ?? '');
    c.el.dataset.infranto = d.infranto ? '1' : '0';
    c.el.dataset.annuncio = d.telegraph?.abilityId ?? '';
    c.el.dataset.deboli = deboli.join(',');
    c.el.classList.toggle('infranto', !!d.infranto);
  }

  function disegnaEroe(c) {
    const d = c.dati;
    const parti = [h('p', { class: 'carta-nome' }, d.name ?? nome(d.id))];
    parti.push(h('p', { class: 'carta-riga' },
      h('span', { class: 'carta-etichetta' }, ETICHETTE.vita), barra('vita', d.hp, d.maxHp),
      h('span', { class: 'carta-numeri' }, `${Math.max(0, d.hp)}/${d.maxHp}`)));
    if (d.posture) {
      parti.push(h('p', { class: 'carta-riga postura' }, POSTURE[d.posture] ?? d.posture));
      const r = riga(d.posture);
      if (r) parti.push(r);
    }
    if (d.id === 'nove') {
      const nota = notaDelCalore(d.heat);
      const tacche = NOTE_DEL_CALORE.map((t) => {
        const s = h('span', { class: 'calore-tacca' }, t.nota);
        s.style.left = `${t.da}%`;
        return s;
      });
      const b = barra(d.overheated ? 'calore caldo' : 'calore', d.heat, 100);
      b.append(...tacche);
      parti.push(h('p', { class: 'carta-riga' },
        h('span', { class: 'carta-etichetta' }, ETICHETTE.calore), b,
        h('span', { class: 'carta-numeri' }, nota ?? '—')));
      const r = riga('fuorigiri');
      if (r) parti.push(r);
    }
    c.corpo.replaceChildren(...parti);
    c.el.dataset.hp = String(d.hp);
    c.el.dataset.maxHp = String(d.maxHp);
    c.el.dataset.heat = String(d.heat ?? 0);
    c.el.dataset.postura = d.posture ?? '';
    c.el.classList.toggle('a-terra', !d.alive);
    c.el.classList.toggle('coperto', !!d.covered);
  }

  function carta(lista, lato, d) {
    let c = carte.get(d.id);
    if (!c) {
      const corpo = h('div', { class: 'carta-corpo' });
      const li = h('li', { class: `pannello carta ${lato}`, dataset: { id: d.id } }, corpo);
      c = { el: li, corpo, dati: d, lato, rivela: null };
      carte.set(d.id, c);
    }
    c.dati = d;
    if (c.el.parentNode !== lista) lista.append(c.el);
    return c;
  }

  function disegna(c) {
    if (c.lato === 'nemico') disegnaNemico(c);
    else disegnaEroe(c);
  }

  // ——— Ordito ———

  function disegnaCasella(li, s, vecchia) {
    const unit = s.masked ? null : s.unitId;
    li.className = `casella ${s.side === 'hero' ? 'eroe' : 'nemico'}`;
    li.classList.toggle('sagoma', s.masked);
    const infranto = !s.masked && ultimaVista?.enemies.some((e) => e.id === unit && e.infranto);
    li.classList.toggle('infranto', !!infranto);
    if (vecchia !== undefined && vecchia !== null) {
      li.classList.add('spostata');
      li.dataset.delta = String(vecchia);
    } else delete li.dataset.delta;
    const parti = [h('span', { class: 'casella-nome' }, s.masked ? '' : nome(unit))];
    if (s.telegraph) parti.push(h('span', { class: 'casella-annuncio' }, s.telegraph.name));
    if (s.lucchetto) parti.push(h('span', { class: 'lucchetto', role: 'img', 'aria-label': 'lucchetto' }));
    li.replaceChildren(...parti);
    li.dataset.unita = unit ?? '';
    li.dataset.lucchetto = s.lucchetto ? '1' : '0';
  }

  function disegnaOrdito(slots, base = null) {
    // `base`: le caselle prima dell'azione; con l'anteprima si marca chi si sposta, e di quanto.
    const primo = (lista, id) => lista.findIndex((x) => !x.masked && x.unitId === id);
    slots.forEach((s, i) => {
      let delta = null;
      if (base && !s.masked) {
        const prima = primo(base, s.unitId);
        const dopo = primo(slots, s.unitId);
        if (dopo === i && prima !== dopo) delta = prima < 0 ? 'nuovo' : dopo - prima;
      }
      disegnaCasella(caselle[i], s, delta);
    });
    ordito.classList.toggle('anteprima', !!base);
  }

  // ——— Aggiornamento dalla vista ———

  /** Ridisegna tutto dalla vista (observe). Le cartelle restano gli stessi nodi: il focus non salta. */
  function aggiorna(vista) {
    ultimaVista = vista;
    ordito.hidden = vista.tempo === 1; // l'Ordito compare con Lyra (I.04)
    if (!ordito.hidden) {
      const r = lessico('ordito');
      orditoRiga.hidden = !r;
      orditoRiga.textContent = r ? LESSICO_PER_ID.ordito.riga : '';
    }
    diTurnoNome.textContent = vista.diTurno ? nome(vista.diTurno.unitId) : '';
    if (anteprimaAttiva) disegnaOrdito(anteprimaAttiva, vista.ordito);
    else disegnaOrdito(vista.ordito);
    const vivi = new Set();
    for (const e of vista.enemies) { vivi.add(e.id); disegna(carta(elencoNemici, 'nemico', e)); }
    for (const e of vista.heroes) { vivi.add(e.id); disegna(carta(elencoEroi, 'eroe', e)); }
    for (const [id, c] of carte) if (!vivi.has(id)) { c.el.remove(); carte.delete(id); }
    // L'ordine delle cartelle segue quello della vista.
    for (const e of vista.enemies) elencoNemici.append(carte.get(e.id).el);
    for (const e of vista.heroes) elencoEroi.append(carte.get(e.id).el);
    el.dataset.tempo = String(vista.tempo ?? '');
  }

  /** Ritocca una cartella durante la riproduzione degli eventi (vita, Risonanza, calore…). */
  function ritocca(id, campi) {
    const c = carte.get(id);
    if (!c) return;
    const d = { ...c.dati };
    if (typeof campi.dHp === 'number' && typeof d.hp === 'number') d.hp = Math.max(0, Math.min(d.maxHp, d.hp + campi.dHp));
    for (const k of ['shield', 'infranto', 'heat', 'overheated', 'alive', 'posture', 'telegraph']) if (k in campi) d[k] = campi[k];
    c.dati = d;
    disegna(c);
  }

  /** Un numero che sale dalla cartella (danni, cure). */
  function numero(id, testo, classe = 'danno') {
    const c = carte.get(id);
    if (!c) return;
    const n = h('span', { class: `numero-volante ${classe}`, 'aria-hidden': 'true' }, testo);
    c.el.append(n);
    setTimeout(() => n.remove(), 1100);
  }

  // ——— Anteprima ———

  /** Le otto caselle dopo l'azione sotto il cursore (null: torna all'Ordito di adesso). */
  function anteprima(after) {
    anteprimaAttiva = after;
    if (!ultimaVista) return;
    if (after) disegnaOrdito(after, ultimaVista.ordito);
    else disegnaOrdito(ultimaVista.ordito);
  }

  /** Ciò che la Nozione renderebbe visibile (rivela di observePreview), sulle cartelle dei nemici. */
  function rivela(r) {
    for (const c of carte.values()) if (c.lato === 'nemico') c.rivela = null;
    const box = strato.querySelector('.frammento-rivela');
    if (box) {
      // Con il cursore su «Custodisci»: la riga della Nozione e, per nemico, ciò che si vedrebbe (voce 1b-15).
      box.replaceChildren(...(r ? [h('strong', {}, r.notionText), ...r.enemies.map((e) => {
        const parti = [];
        if (e.known) parti.push(e.known.weak.map((x) => ELEMENTI[x] ?? x).join(' · '));
        if (e.telegraphTargets) parti.push(e.telegraphTargets.map((t) => nome(t)).join(', '));
        if (e.hp !== undefined && e.hp !== null) parti.push(`${ETICHETTE.vita} ${e.hp}/${e.maxHp}`);
        if (e.prossimoColpo) parti.push(e.prossimoColpo.name);
        return h('span', { class: 'rivela-voce', dataset: { id: e.id } }, `${nome(e.id)}: ${parti.join(' · ')}`);
      })] : []));
    }
    if (r) {
      for (const e of r.enemies) {
        const c = carte.get(e.id);
        if (!c) continue;
        const parti = [];
        if (e.known) parti.push(e.known.weak.map((x) => ELEMENTI[x] ?? x).join(' · '));
        if (e.telegraphTargets) parti.push(e.telegraphTargets.map((t) => nome(t)).join(', '));
        if (e.hp !== undefined && e.hp !== null) parti.push(`${ETICHETTE.vita} ${e.hp}/${e.maxHp}`);
        if (e.prossimoColpo) parti.push(e.prossimoColpo.name);
        c.rivela = parti.filter(Boolean).join(' · ');
      }
    }
    for (const c of carte.values()) if (c.lato === 'nemico') disegna(c);
  }

  function mira(id) {
    for (const c of carte.values()) c.el.classList.toggle('mirato', id !== null && c.el.dataset.id === id);
  }

  // ——— Comandi ———

  let nav = null;
  let pila = []; // livelli del menu: [{ titolo, voci }]
  let eroeDiTurno = null;

  function descrizione(a) {
    if (a.type === 'stance') {
      const verso = eroeDiTurno?.posture === 'egida' ? 'affondo' : 'egida';
      return { nota: `${POSTURE[verso]}: ${EFFETTI[verso]}`, voce: verso, sempre: false };
    }
    if (a.type === 'embed') return { nota: a.titolo ?? '', voce: null };
    if (a.type === 'item') return { nota: EFFETTI[a.id] ?? '', voce: null };
    const v = LESSICO_DI_ABILITA[a.id];
    if (v) return { nota: null, voce: v, sempre: true };
    return { nota: EFFETTI[a.id] ?? '', voce: null };
  }

  /** Raggruppa le azioni lecite come nel menu: un'abilità per voce, i bersagli dopo; gli oggetti in «Oggetti». */
  function gruppi(azioni) {
    const out = [];
    const per = new Map();
    for (const a of azioni) {
      if (a.type === 'ability' || a.type === 'controcanto') {
        const k = a.type === 'controcanto' ? 'controcanto' : a.id;
        if (!per.has(k)) { const g = { tipo: 'abilita', chiave: k, nome: a.name, azioni: [] }; per.set(k, g); out.push(g); }
        per.get(k).azioni.push(a);
      } else if (a.type === 'item') {
        let g = per.get('@oggetti');
        if (!g) { g = { tipo: 'oggetti', nome: ETICHETTE.oggetti, azioni: [] }; per.set('@oggetti', g); out.push(g); }
        g.azioni.push(a);
      } else out.push({ tipo: a.type, chiave: a.type, nome: a.name, azioni: [a] });
    }
    return out;
  }

  function pulsante(testo, { nota = null, voce = null, sempre = false, dati = {}, evidenziata = false, onFocus: f, onClick }) {
    // La riga del Lessico: evidenziata alla prima comparsa; per le abilità che portano il nome di una
    // voce (Indugio, Sprone, Sfiato) resta anche dopo, come descrizione.
    const prima = voce ? lessico(voce) : false;
    const rigaVoce = voce && (prima || sempre) ? h('span', { class: prima ? 'nota lessico-riga' : 'nota' }, LESSICO_PER_ID[voce].riga) : null;
    const b = h('button', { class: `pulsante comando${evidenziata ? ' evidenziata' : ''}`, type: 'button', dataset: dati },
      testo,
      nota ? h('span', { class: 'nota' }, nota) : null,
      rigaVoce);
    b.addEventListener('focus', () => f?.());
    b.addEventListener('click', () => onClick());
    return b;
  }

  function mostraLivello() {
    const livello = pila[pila.length - 1];
    comandiTitolo.textContent = livello.titolo;
    elencoComandi.replaceChildren(...livello.voci.map((v) => pulsante(v.testo, v)));
    if (pila.length > 1) {
      elencoComandi.append(pulsante(ETICHETTE.indietro, { dati: { indietro: '1' }, onFocus: () => { onFocus(null); mira(null); }, onClick: indietro }));
    }
    nav = rovingFocus(elencoComandi, { selector: 'button' });
    comandi.dataset.livello = String(pila.length);
    const primo = elencoComandi.querySelector('button');
    primo?.focus({ preventScroll: true });
  }

  function vociBersaglio(g) {
    return g.azioni.map((a) => ({
      testo: nome(a.target),
      nota: null,
      dati: { azione: chiave(a), bersaglio: a.target },
      onFocus: () => { onFocus(a); mira(a.target); },
      onClick: () => scegli(a),
    }));
  }

  function vociRadice(azioni) {
    return gruppi(azioni).map((g) => {
      const a = g.azioni[0];
      const { nota, voce, sempre } = descrizione(a);
      if (g.tipo === 'oggetti') {
        return {
          testo: g.nome, dati: { azione: 'oggetti' },
          onFocus: () => { onFocus(null); mira(null); },
          onClick: () => {
            suono('ui-conferma');
            const perOggetto = new Map();
            for (const x of g.azioni) { if (!perOggetto.has(x.id)) perOggetto.set(x.id, []); perOggetto.get(x.id).push(x); }
            pila.push({ titolo: ETICHETTE.oggetti, voci: [...perOggetto.values()].map((lista) => ({
              testo: lista[0].name, nota: EFFETTI[lista[0].id] ?? '', dati: { azione: `oggetto:${lista[0].id}` },
              onFocus: () => { onFocus(lista[0]); mira(null); },
              onClick: () => { suono('ui-conferma'); pila.push({ titolo: ETICHETTE.bersaglio, voci: vociBersaglio({ azioni: lista }) }); mostraLivello(); },
            })) });
            mostraLivello();
          },
        };
      }
      const conBersaglio = g.tipo === 'abilita' && g.azioni.length > 1;
      return {
        testo: g.nome, nota, voce, sempre,
        evidenziata: g.azioni.some((x) => x.evidenziata),
        dati: { azione: conBersaglio ? `${a.type}:${g.chiave}` : chiave(a) },
        onFocus: () => {
          onFocus(a, { cursore: g.chiave });
          mira(conBersaglio || a.target == null ? null : a.target);
        },
        onClick: () => {
          if (!conBersaglio) { scegli(a); return; }
          suono('ui-conferma');
          pila.push({ titolo: ETICHETTE.bersaglio, voci: vociBersaglio(g) });
          mostraLivello();
        },
      };
    });
  }

  function chiave(a) {
    return `${a.type}:${a.id ?? a.fragment ?? ''}:${a.target ?? ''}`;
  }

  function scegli(a) {
    suono('ui-conferma');
    chiudiComandi();
    onScegli(a);
  }

  function indietro() {
    if (pila.length <= 1) return false;
    suono('ui-annulla');
    pila.pop();
    mostraLivello();
    return true;
  }

  /** Apre il menu dei comandi per l'eroe di turno con le azioni lecite della vista (nell'ordine del motore). */
  function apriComandi(eroe, azioni) {
    eroeDiTurno = eroe;
    pila = [{ titolo: `${ETICHETTE.turnoDi} ${eroe.name ?? nome(eroe.id)}`, voci: vociRadice(azioni) }];
    comandi.hidden = false;
    comandi.dataset.stato = 'scelta';
    comandi.dataset.eroe = eroe.id;
    mostraLivello();
  }

  function chiudiComandi() {
    comandi.hidden = true;
    comandi.dataset.stato = 'chiuso';
    comandi.dataset.eroe = '';
    nav = null;
    pila = [];
    anteprima(null);
    mira(null);
    quiete.focus({ preventScroll: true });
  }

  // ——— Battute e cronaca ———

  function battuta(b) {
    voce.hidden = !b;
    if (!b) return;
    voceNome.textContent = b.speaker ? `${b.speaker} ` : '';
    voceTesto.textContent = b.text;
    voceLive.textContent = b.speaker ? `${b.speaker}: ${b.text}` : b.text;
  }

  function racconta(testo) { cronaca.textContent = testo ?? ''; }

  function annuncia(testo) {
    annunci.textContent = '';
    requestAnimationFrame(() => { annunci.textContent = testo; });
  }

  // ——— Strati: la scelta sul Frammento e la sconfitta ———

  let stratoNav = null;
  let stratoIndietro = null;

  function apriStrato(pannello, gruppo, { onAnnulla = null } = {}) {
    strato.replaceChildren(pannello);
    strato.hidden = false;
    stratoNav = gruppo ? rovingFocus(gruppo, { selector: 'button' }) : null;
    stratoIndietro = onAnnulla;
  }

  function chiudiStrato() {
    strato.hidden = true;
    strato.replaceChildren();
    stratoNav = null;
    stratoIndietro = null;
    quiete.focus({ preventScroll: true });
  }

  /** Divide «Custodisci: resta nel Cantario. …» in testa in grassetto e resto. */
  function etichettaScelta(testo) {
    const i = testo.indexOf(':');
    const fine = testo.indexOf('.', i);
    if (i < 0 || fine < 0) return [testo];
    return [h('strong', {}, testo.slice(0, fine + 1)), testo.slice(fine + 1)];
  }

  /**
   * La scelta su un Frammento caduto dentro lo scontro (I.07). `conAvanti`: la prima volta lo scontro
   * si ferma prima sul testo, poi sulla scelta; in un nuovo tentativo testo e scelta stanno insieme.
   * opzioni: [{ id, testo, onFocus }]. Risolve con l'id scelto.
   */
  function sceltaFrammento({ titolo, testo, opzioni, conAvanti, alleScelte = () => {} }) {
    return new Promise((resolve) => {
      const idTitolo = 'frammento-titolo';
      const testoEl = h('p', { class: 'prosa frammento-testo' }, testo ?? '');
      const scelte = h('div', { class: 'frammento-scelte', role: 'group', 'aria-labelledby': idTitolo, hidden: conAvanti });
      const righe = [riga('frammento'), riga('incastona')].filter(Boolean);
      const rivelaEl = h('p', { class: 'frammento-rivela', role: 'status', 'aria-live': 'polite' });
      const pannello = h('section', { class: 'pannello frammento', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitolo },
        h('h2', { id: idTitolo }, titolo), righe.length ? h('p', { class: 'frammento-lessico' }, righe) : null, testoEl, scelte, rivelaEl);
      let fatto = false;
      for (const o of opzioni) {
        const b = h('button', { class: 'pulsante scelta-frammento', type: 'button', dataset: { scelta: o.id } }, ...etichettaScelta(o.testo));
        b.addEventListener('focus', () => o.onFocus?.());
        b.addEventListener('click', () => {
          if (fatto) return;
          fatto = true;
          suono('ui-conferma');
          resolve({ id: o.id, testoEl, pannello });
        });
        scelte.append(b);
      }
      const mostraScelte = () => {
        scelte.hidden = false;
        avanti?.remove();
        stratoNav = rovingFocus(scelte, { selector: 'button' });
        scelte.querySelector('button')?.focus({ preventScroll: true });
        alleScelte();
      };
      let avanti = null;
      if (conAvanti) {
        avanti = h('button', { class: 'pulsante frammento-avanti', type: 'button' }, ETICHETTE.avanti);
        avanti.addEventListener('click', () => { suono('ui-conferma'); mostraScelte(); });
        pannello.append(avanti);
      }
      apriStrato(pannello, null);
      el.dataset.frammento = 'aperto';
      if (conAvanti) avanti.focus({ preventScroll: true });
      else mostraScelte();
    });
  }

  /** Il testo del Frammento incastonato brucia, riga per riga (con «Riduci movimento», subito). */
  function brucia(testoEl, { subito = false } = {}) {
    return bruciaTesto(testoEl, { subito, attesa: 60 });
  }

  function chiudiFrammento() {
    delete el.dataset.frammento;
    chiudiStrato();
  }

  /** Sconfitta: «Il party è caduto.» con «Riprova» (già selezionata) e «Torna al titolo». */
  function sconfitta() {
    return new Promise((resolve) => {
      const idTitolo = 'sconfitta-titolo';
      const gruppo = h('div', { class: 'sconfitta-scelte', role: 'group', 'aria-labelledby': idTitolo });
      for (const [id, testo] of [['riprova', ETICHETTE.riprova], ['titolo', ETICHETTE.titolo]]) {
        const b = h('button', { class: 'pulsante', type: 'button', dataset: { scelta: id } }, testo);
        b.addEventListener('click', () => { suono('ui-conferma'); chiudiStrato(); delete el.dataset.sconfitta; resolve(id); });
        gruppo.append(b);
      }
      const pannello = h('section', { class: 'pannello sconfitta', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': idTitolo },
        h('h2', { id: idTitolo }, ETICHETTE.caduto), gruppo);
      apriStrato(pannello, gruppo);
      el.dataset.sconfitta = 'aperta';
      gruppo.querySelector('button').focus({ preventScroll: true });
    });
  }

  /** Azioni astratte dell'input. Restituisce true se usate. */
  function handle(action) {
    if (!strato.hidden) {
      if (action === 'annulla' && stratoIndietro) { stratoIndietro(); return true; }
      return stratoNav ? stratoNav.handle(action) : false;
    }
    if (comandi.hidden || !nav) return false;
    if (action === 'annulla') return indietro();
    const ok = nav.handle(action);
    if (ok && (action === 'su' || action === 'giu')) suono('ui-sposta');
    return ok;
  }

  return {
    element: el,
    aggiorna,
    ritocca,
    numero,
    anteprima,
    rivela,
    apriComandi,
    chiudiComandi,
    battuta,
    racconta,
    annuncia,
    sceltaFrammento,
    brucia,
    chiudiFrammento,
    sconfitta,
    handle,
    get menuAperto() { return !comandi.hidden; },
    destroy() { el.remove(); carte.clear(); },
  };
}
