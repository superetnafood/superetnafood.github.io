// Battaglia di agrumi, versione per un giocatore: ondate di nemici oppure sfida al Capitano guidato dal computer.
(() => {
  const $ = (i) => document.getElementById(i), W = Mondo, V3 = W.T.Vector3;
  const COLPI = 8, CADENZA = 330, RICARICA = 1400, DANNO = { corpo: 8, faccia: 15 }, VITTORIE = 2;
  const altro = (f) => f === 'limone' ? 'arancia' : 'limone', NOME = { limone: 'Limoni', arancia: 'Arance' }, CAPO = { limone: 'Capitan Limone', arancia: 'Capitan Arancia' };
  // danno: vita tolta da ogni frutto; ritmo: più alto = nemici più lenti
  const LIVELLI = { facile: { danno: 7, ritmo: 1.4 }, medio: { danno: 10, ritmo: 1 }, difficile: { danno: 14, ritmo: 0.7 } };
  let modo = 'menu', scelta = 'onde', attivo = false, vita = 100, vitaLui = 100, colpi = COLPI, ricaricando = 0, ultimoTiro = 0;
  let round = 0, punti = [0, 0], tirati = 0, presi = 0, facce = 0, timer = [], veglia = null, premuto = false;
  const leggi = (k, d) => { try { const v = JSON.parse(localStorage.getItem('battaglia-solo-' + k)); return v === null ? d : v; } catch (e) { return d; } }, scrivi = (k, v) => { try { localStorage.setItem('battaglia-solo-' + k, JSON.stringify(v)); } catch (e) {} };
  const opz = Object.assign({ frutto: 'limone', livello: 'medio', posto: 'casa' }, leggi('opzioni', {})); if (!LIVELLI[opz.livello]) opz.livello = 'medio'; if (!NOME[opz.frutto]) opz.frutto = 'limone';
  let mio = opz.frutto, L = LIVELLI[opz.livello];
  const dopo = (ms, f) => { const t = setTimeout(f, ms); timer.push(t); return t; }, scorda = () => { timer.splice(0).forEach(clearTimeout); };

  function mostra(id) { document.querySelectorAll('.schermo').forEach(s => s.classList.toggle('su', s.id === id)); $('hud').classList.toggle('su', !id); document.body.classList.toggle('inmenu', id === 'menu'); }
  let tAvv; function avviso(t, ms = 1400) { $('avviso').textContent = t; $('avviso').classList.add('su'); clearTimeout(tAvv); tAvv = setTimeout(() => $('avviso').classList.remove('su'), ms); }
  async function sveglio() { try { veglia = await navigator.wakeLock.request('screen'); } catch (e) {} }

  // --- ritratti, scritte a fumetto, serie di colpi ---
  const FACCE = { limone: W.ritratto('limone'), arancia: W.ritratto('arancia') }, FELICI = { limone: W.ritratto('limone', true), arancia: W.ritratto('arancia', true) };
  document.querySelectorAll('[data-f]').forEach(i => i.src = FACCE[i.dataset.f]);
  function pop(t, cl) { const d = document.createElement('div'); d.className = 'pop ' + (cl || ''); d.textContent = t; d.style.setProperty('--r', (Math.random() * 16 - 8) + 'deg'); d.style.marginLeft = (Math.random() * 70 - 35) + 'px'; $('hud').appendChild(d); setTimeout(() => d.remove(), 800); }
  const CIAC = ['Ciac!', 'Splat!', 'Beccato!', 'Spremuto!'], ciac = () => CIAC[Math.floor(Math.random() * CIAC.length)];
  let fila = 0; function serie(ok) { fila = ok ? fila + 1 : 0; $('fila').classList.toggle('su', fila > 2); if (fila > 2) $('fila').firstChild.textContent = fila; }
  const scriviRecord = () => { const n = leggi('record', 0), v = leggi('vittorie', 0); $('record').textContent = n ? 'Il tuo record: ' + n + ' punti' : 'Quanto duri?'; $('vittorie').textContent = v ? 'Battuto ' + v + (v === 1 ? ' volta' : ' volte') : 'Sfida contro il computer'; };

  // --- menu animato: i due personaggi ai lati del logo ---
  const eroi = new W.T.Group(); { const l = W.personaggio('limone', 1), a = W.personaggio('arancia', 1.04); l.rotation.y = 0.4; a.rotation.y = -0.4; eroi.add(l, a); eroi.position.z = -5; W.scena.add(eroi); eroi.l = l; eroi.a = a; l.botta = a.botta = 0; }
  let tMenu = 0, turno = 0;
  function passoMenu(dt) {
    tMenu += dt; const q = $('palco').getBoundingClientRect(), u = 2 * 5 * Math.tan(Math.PI / 6) / innerHeight, w = Math.min(innerWidth, 560), R = Math.min(w * 0.15, q.height * 0.36), X = w * 0.33, cy = q.top + q.height / 2;
    document.body.style.setProperty('--cy', cy + 'px'); eroi.position.y = (innerHeight / 2 - cy) * u;
    [eroi.l, eroi.a].forEach((e, i) => { const s = i ? 1 : -1; e.botta = Math.max(0, e.botta - dt * 3); e.position.set(s * X * u, (Math.abs(Math.sin(tMenu * 3.2 + i * 1.4)) * 0.3 - 0.1) * R * u, 0); e.scale.set(R * u * (1 + e.botta * 0.2), R * u * (1 - e.botta * 0.25), R * u); for (const k of [-1, 1]) e['braccio' + k].rotation.z = k * (1.9 + Math.sin(tMenu * 6.4 + k + i) * 0.5); });
    if (tMenu - turno > 1.1) { turno = tMenu; const pari = Math.floor(tMenu / 1.1) % 2, da = pari ? eroi.l : eroi.a, verso = pari ? eroi.a : eroi.l, tipo = pari ? 'limone' : 'arancia', a = new V3(), b = new V3(); da.getWorldPosition(a); verso.getWorldPosition(b); a.z += 0.6; b.z += 0.6; W.vola(tipo, a, b, 0.6, R * u * 2.1, R * u * 0.26, v => { verso.botta = 1; W.schizzo(v, tipo, R * u * 1.5); }); }
  }

  // --- avvio ---
  const Camera = (() => {
    const video = $('video'); let flusso;
    return {
      async apri() { if (flusso && flusso.getVideoTracks()[0].readyState === 'live') return true; try { flusso = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); video.srcObject = flusso; await video.play().catch(() => {}); document.body.classList.add('camera'); return true; } catch (e) { return false; } },
      chiudi() { if (flusso) flusso.getTracks().forEach(t => t.stop()); flusso = null; video.srcObject = null; document.body.classList.remove('camera'); }
    };
  })();
  let senzaCamera = false;
  async function prepara() {
    Suoni.sblocca(); const moto = W.chiediMoto(); mostra('prep'); await moto; sveglio();
    senzaCamera = false; if (opz.posto === 'casa') senzaCamera = !(await Camera.apri()); else Camera.chiudi();
  }
  function sgombra() { W.pulisci(); via(nemici); via(bicchieri); via(casse); palle.length = 0; if (C) { W.scena.remove(C.o); C = null; } }
  function ferma() { scorda(); attivo = false; modo = 'fermo'; premuto = false; $('conto').textContent = ''; $('avviso').classList.remove('su'); $('dolore').style.opacity = 0; sgombra(); W.arma.visible = false; $('sx').classList.remove('su'); $('dx').classList.remove('su'); }
  function menu() { ferma(); Camera.chiudi(); W.limoneto(false); try { veglia && veglia.release(); } catch (e) {} veglia = null; modo = 'menu'; tMenu = turno = 0; eroi.visible = true; W.libero = false; scriviRecord(); mostra('menu'); }
  function campo() {
    eroi.visible = false; sgombra(); W.libero = true; W.limoneto(!document.body.classList.contains('camera'), W.yaw()); W.caricaArma(mio); W.arma.visible = true; document.body.style.setProperty('--mio', W.CSS[mio]);
    $('vitaIo').style.setProperty('--c', W.CSS[mio]); $('vitaLui').style.setProperty('--c', W.CSS[altro(mio)]); $('fIo').src = FACCE[mio]; $('fLui').src = FACCE[altro(mio)]; $('nomeLui').textContent = 'Capitano'; $('hud').classList.toggle('solo', modo === 'onde'); serie(false); tirati = presi = facce = 0; mostra(null);
  }
  function hud() { $('vitaIo').style.width = vita + '%'; $('scIo').style.width = vita + '%'; $('vitaLui').style.width = $('scLui').style.width = vitaLui + '%'; $('pIo').classList.toggle('poca', vita < 26); $('pLui').classList.toggle('poca', vitaLui < 26); spicchi(colpi); W.mostraColpi(colpi); }
  const SP = [...$('spicchi').children]; let spN = -1; function spicchi(n) { if (n === spN) return; spN = n; SP.forEach((p, i) => p.classList.toggle('no', i >= n)); }
  function pieno() { $('ricarica').classList.remove('gira'); vita = 100; colpi = COLPI; ricaricando = 0; hud(); }
  function conta(f) { let n = 3; const giu = () => { if (n) { $('conto').innerHTML = '<b>' + n-- + '</b>'; Suoni.conto(); dopo(800, giu); } else { $('conto').innerHTML = '<b class="via">Via!</b>'; Suoni.conto(true); dopo(600, () => { $('conto').textContent = ''; }); f(); } }; giu(); }

  // --- tiro ---
  function ricarica() { if (!attivo || ricaricando || colpi === COLPI) return; ricaricando = performance.now() + RICARICA; Suoni.ricarica(); $('ricarica').classList.add('gira'); }
  function nelMirino(pos, raggio) { const v = pos.clone(), d = v.length(); return v.normalize().angleTo(W.avanti()) < Math.atan(raggio / d) + 0.035; }
  function tira() {
    const ora = performance.now(); if (!attivo || ricaricando || ora - ultimoTiro < CADENZA) return; if (!colpi) return ricarica();
    ultimoTiro = ora; colpi--; tirati++; Suoni.tiro(); hud(); if (!colpi) dopo(250, ricarica);
    const b = bicchieri.find(b => nelMirino(b.o.position, 0.3)); if (b) { togli(bicchieri, b); presi++; serie(true); pop('+25 vita', 'bianca'); W.tira(mio, b.o.position.clone(), p => W.schizzo(p, 'arancia', 0.7)); return cura(); }
    const palla = palle.find(p => !p.morto && nelMirino(p.o.position, 0.28));
    if (palla) { palla.morto = true; presi++; segno(); serie(true); if (modo === 'onde') punteggio += 5; pop(modo === 'onde' ? '+5' : 'Parata!', 'bianca'); const p = palla.o.position.clone(); W.tira(mio, p, () => { W.schizzo(p, palla.tipo, 0.6); Suoni.ciac(); }); return centro(); }
    if (modo === 'capitano') return tiraCapitano();
    const n = nemici.filter(n => !n.ko && nelMirino(n.o.position, n.r)).sort((a, b) => a.o.position.length() - b.o.position.length())[0]; serie(!!n);
    if (!n) return aVuoto(); presi++; segno(); n.vita--; if (n.vita <= 0) n.ko = true;
    W.tira(mio, n.o.position.clone(), p => {
      W.schizzo(p, mio, n.r * 2.6); Suoni.ciac(); n.botta = 1; if (!n.ko || !nemici.includes(n)) return;
      togli(nemici, n); W.schizzo(n.o.position, altro(mio), n.r * 3.4); const v = n.grosso ? 30 : 10; punteggio += v; pop(ciac() + ' +' + v); centro();
      if (!nemici.length && !daNascere && attivo) { avviso('Ondata superata!', 2000); Suoni.vita(); dopo(4000, ondata); }
    });
  }
  function aVuoto() { const d = W.avanti(9); d.y -= 1.2; W.tira(mio, d); }
  let tSegno; function segno() { $('mirino').classList.add('colto'); clearTimeout(tSegno); tSegno = setTimeout(() => $('mirino').classList.remove('colto'), 130); }
  function subisci(n, tipo) { if (!attivo) return; vita = Math.max(0, vita - n); serie(false); W.sporca(tipo); Suoni.colpito(); $('dolore').style.transition = 'none'; $('dolore').style.opacity = 0.85; requestAnimationFrame(() => requestAnimationFrame(() => { $('dolore').style.transition = ''; $('dolore').style.opacity = vita < 26 ? 0.3 : 0; })); hud(); }
  function cura() { vita = Math.min(100, vita + 25); $('dolore').style.opacity = 0; Suoni.vita(); hud(); }
  function lancia(da, danno, dur, fine) { Suoni.fischio(); palle.push(W.vola(altro(mio), da.clone(), () => W.cam.localToWorld(new V3(0, -0.05, -0.3)), dur, 0.45, 0.13, () => { subisci(danno, altro(mio)); if (!vita) fine(); })); }

  // --- oggetti in giro: tutto resta nei 180 gradi davanti a dove guardavi al "Via!" ---
  const nemici = [], bicchieri = [], palle = [], casse = []; let daNascere = 0, punteggio = 0, ond = 0, prossimoB = 0, C = null, fronte = 0;
  const togli = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); W.scena.remove(o.o); }, via = (l) => { while (l.length) togli(l, l[0]); };
  const MEZZO = Math.PI / 2 - 0.12, dentro = (y) => { const d = Math.atan2(Math.sin(y - fronte), Math.cos(y - fronte)); return fronte + Math.max(-MEZZO, Math.min(MEZZO, d)); };
  function nasceBicchiere() { const o = W.spremuta(), y = dentro(W.yaw() + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9)); o.position.copy(W.dir(y, 0.22, 2.8)); W.scena.add(o); bicchieri.push({ o, t: 9, y0: o.position.y }); avviso('Spremuta: colpiscila!'); }
  function passoBicchieri(dt, t) { if (attivo && t > prossimoB) { prossimoB = t + 22 + Math.random() * 8; if (vita < 100) nasceBicchiere(); } for (const b of [...bicchieri]) { b.t -= dt; b.o.position.y = b.y0 + Math.sin(t * 2.4) * 0.12; b.o.rotation.y += dt * 1.5; if (b.t < 0) togli(bicchieri, b); } }
  const badge = (t, s) => { const e = document.createElement('small'); e.textContent = s; return [t, e]; };
  function centro() { const cap = modo === 'capitano'; $('centro').replaceChildren(...badge(cap ? punti.join(' : ') : punteggio, cap ? 'Round ' + Math.max(1, round) : 'punti')); if (!cap) $('ondata').replaceChildren(...badge('Ondata ' + Math.max(1, ond), 'restano ' + (nemici.length + daNascere))); ['stIo', 'stLui'].forEach((e, i) => [...$(e).children].forEach((c, j) => c.classList.toggle('ok', j < punti[i]))); }
  const prec = () => tirati ? Math.round(presi / tirati * 100) + '%' : '0%';
  function esitoFinale(v, t, p, ...d) { $('fineF').src = (v ? FELICI : FACCE)[mio]; $('fine').classList.toggle('perso', !v); $('fineT').textContent = t; $('bAncora').textContent = modo === 'onde' ? 'Gioca ancora' : 'Rivincita'; $('fineP').textContent = p; for (let i = 0; i < 3; i++) { $('d' + (i + 1)).textContent = d[i * 2]; $('e' + (i + 1)).textContent = d[i * 2 + 1]; } dopo(1100, () => mostra('fine')); }
  function via321(f) { conta(() => { attivo = true; prossimoB = performance.now() / 1000 + 18; f(); }); }

  // --- modalità ondate ---
  function nasci(i) {
    const grosso = ond > 2 && i % 4 === 3, r = grosso ? 0.55 : 0.36, o = W.personaggio(altro(mio), r), ampio = Math.min(MEZZO, 0.55 + ond * 0.3);
    const n = { o, r, grosso, vita: grosso ? 3 : 1, y: fronte + (Math.random() * 2 - 1) * ampio, p: -0.1 + Math.random() * 0.33, d: 4.2 + Math.random() * 1.8, f: Math.random() * 6, v: (Math.random() < 0.5 ? -1 : 1) * Math.min(0.3, 0.07 + ond * 0.018) / L.ritmo, carica: (2.8 + Math.random() * 2.6) * L.ritmo, botta: 0, nato: 0 };
    o.position.copy(W.dir(n.y, n.p, n.d)); W.scena.add(o); nemici.push(n);
  }
  function ondata() {
    if (modo !== 'onde' || !attivo) return; ond++; avviso('Ondata ' + ond); daNascere = Math.min(8, 2 + Math.floor(ond / 2)); centro(); let i = 0; const max = ond < 4 ? 2 : ond < 8 ? 3 : 4;
    const nuovo = () => { if (nemici.length < max) { nasci(i++); daNascere--; } if (daNascere) dopo(Math.max(1200, 2600 - ond * 120), nuovo); }; dopo(1600, nuovo);
  }
  function passoNemici(dt, t) {
    for (const n of nemici) {
      n.nato = Math.min(1, n.nato + dt * 3); n.y += n.v * Math.sin(t * 0.7 + n.f) * dt * 3; const y = dentro(n.y); if (Math.abs(y - n.y) > 1e-6) { n.y = y; n.v = -n.v; } n.d = Math.max(2.4, n.d - dt * 0.06); n.botta = Math.max(0, n.botta - dt * 4);
      n.o.position.copy(W.dir(n.y, n.p + Math.sin(t * 1.8 + n.f) * 0.06, n.d)); n.o.lookAt(0, n.o.position.y * 0.3, 0); n.o.rotation.z = Math.sin(t * 3 + n.f) * 0.12; n.o.scale.setScalar(n.r * n.nato * (1 + n.botta * 0.25));
      n.carica -= dt; n.o.braccio1.rotation.z = n.carica < 0.5 ? 2.6 : 0.7;
      if (attivo && !n.ko && n.carica < 0) { n.carica = (Math.max(2.4, 5.2 - ond * 0.2) + Math.random() * 2) * L.ritmo; lancia(n.o.position, L.danno * (n.grosso ? 1.5 : 1), 1.7, fineOnde); }
    }
  }
  async function onde() {
    await prepara(); modo = 'onde'; punteggio = ond = daNascere = 0; punti = [0, 0]; campo(); pieno(); centro(); aiuto();
    dopo(700, () => { conta(() => { attivo = true; fronte = W.yaw(); W.base = fronte; prossimoB = performance.now() / 1000 + 18; ondata(); }); });
  }
  function fineOnde() {
    if (!attivo) return; attivo = false; scorda(); Suoni.perso(); const rec = leggi('record', 0), n = Math.round(punteggio), nuovo = n > rec; if (nuovo) scrivi('record', n);
    esitoFinale(nuovo, nuovo ? 'Nuovo record!' : 'Spremuto!', nuovo ? 'Mai fatto così bene.' : 'Il tuo record è ' + rec + '.', n, 'punti', ond, ond === 1 ? 'ondata' : 'ondate', prec(), 'precisione');
  }
  function aiuto() { if (senzaCamera) avviso('Fotocamera non disponibile: si gioca nel limoneto', 2600); }

  // --- sfida al Capitano: si ripara dietro le casse, spunta, tira e corre da una all'altra ---
  const POSTI = [-0.72, 0, 0.72], SU = 0.42, GIU = -0.8, raggio = new W.T.Raycaster();
  async function capitano() { await prepara(); modo = 'capitano'; punti = [0, 0]; round = 0; campo(); vitaLui = 100; pieno(); centro(); aiuto(); dopo(senzaCamera ? 2400 : 500, () => { fronte = W.yaw(); W.base = fronte; nuovoRound(1); }); }
  function nuovoRound(n) {
    scorda(); sgombra(); round = n; vitaLui = 100; pieno(); centro(); $('dolore').style.opacity = 0;
    for (const a of POSTI) { const o = W.cassa(altro(mio)); o.position.copy(W.dir(fronte + a, 0, 3.5)); o.position.y = -0.72; o.rotation.y = fronte + a; W.scena.add(o); casse.push({ o }); }
    C = { o: W.personaggio(altro(mio), 0.5), r: 0.5, i: 1, y: fronte, h: SU, stato: 'attesa', t: 0, tiri: 0, botta: 0 }; W.scena.add(C.o);
    avviso(n === 1 ? CAPO[altro(mio)] + '!' : 'Round ' + n, 1800); dopo(1500, () => via321(() => { C.stato = 'giu'; C.t = 1; }));
  }
  function mossa() {
    const k = L.ritmo * (vitaLui < 50 ? 0.8 : 1), c = C;
    if (c.stato === 'giu') { c.stato = 'su'; c.tiri = 1 + (Math.random() < 0.45) + (vitaLui < 50 && Math.random() < 0.4); c.t = 0.75 * k; return; }
    if (c.stato === 'su' && c.tiri > 0) { c.tiri--; c.mano = 0.35; lancia(c.o.position, L.danno, 1.35 + 0.25 * k, () => fineRound(false)); c.t = (c.tiri ? 0.75 : 1.1) * k; return; }
    if (c.stato === 'su' && Math.random() < 0.55) { const l = POSTI.map((_, i) => i).filter(i => i !== c.i); c.i = l[Math.floor(Math.random() * l.length)]; c.stato = 'corre'; c.t = 9; return; }
    c.stato = 'giu'; c.t = (0.8 + Math.random() * 1.2) * k;
  }
  function passoCapitano(dt, t) {
    const c = C; if (!c) return; const meta = fronte + POSTI[c.i]; c.botta = Math.max(0, c.botta - dt * 4); c.mano = Math.max(0, (c.mano || 0) - dt); let h = SU + Math.sin(t * 5) * 0.04;
    if (attivo) { c.t -= dt; if (c.stato === 'corre') { const p = 0.95 / L.ritmo * dt, d = meta - c.y; if (Math.abs(d) <= p) { c.y = meta; c.stato = 'giu'; c.t = 0.7; } else c.y += Math.sign(d) * p; h = SU + Math.abs(Math.sin(t * 9)) * 0.3; } else if (c.t < 0) mossa(); if (c.stato === 'giu') h = GIU; }
    c.h += (h - c.h) * Math.min(1, dt * 9); const b = W.dir(c.y, 0, 4.5); c.o.position.set(b.x, c.h, b.z); c.o.lookAt(0, c.h * 0.4, 0); c.o.rotation.z = Math.sin(t * 6) * (c.stato === 'corre' ? 0.22 : 0.06); c.o.scale.set(c.r * (1 + c.botta * 0.25), c.r * (1 - c.botta * 0.2), c.r); c.o.braccio1.rotation.z = c.mano ? 0.4 : c.stato === 'su' && c.tiri ? 2.6 : 0.8; c.o['braccio-1'].rotation.z = attivo ? -0.8 : -2.4 - Math.sin(t * 8) * 0.3;
  }
  // 'cassa' se il colpo si ferma sul legno, altrimenti dove prende il Capitano
  function miraCapitano() {
    if (!C) return null; raggio.set(new V3(), W.avanti()); const x = raggio.intersectObjects(casse.map(c => c.o), true)[0], pos = C.o.position, preso = !x || x.distance > pos.length() ? nelMirino(pos, C.r) : false;
    return preso ? { z: pos.clone().normalize().angleTo(W.avanti()) < C.r * 0.42 / pos.length() ? 'faccia' : 'corpo' } : x ? { z: 'cassa', p: x.point } : null;
  }
  function tiraCapitano() {
    const m = miraCapitano(), ok = m && m.z !== 'cassa'; serie(!!ok); if (!m) return aVuoto();
    if (!ok) { pop('Cassa!', 'bianca'); return W.tira(mio, m.p.clone(), p => { W.schizzo(p, mio, 0.5); Suoni.ciac(); }); }
    presi++; segno(); if (m.z === 'faccia') facce++; pop(m.z === 'faccia' ? 'In faccia!' : ciac(), m.z === 'faccia' ? 'rossa' : ''); const c = C, d = W.avanti(C.o.position.length() - 0.4);
    W.tira(mio, d, p => { W.schizzo(p, mio, m.z === 'faccia' ? 1.2 : 0.9); Suoni.ciac(); c.botta = 1; if (!attivo || c !== C) return; vitaLui = Math.max(0, vitaLui - DANNO[m.z]); hud(); if (!vitaLui) { W.schizzo(c.o.position, altro(mio), 2.2); c.o.visible = false; fineRound(true); } });
  }
  function fineRound(vinto) {
    if (!attivo) return; attivo = false; premuto = false; scorda(); punti[vinto ? 0 : 1]++; centro(); vinto ? Suoni.vinto() : Suoni.perso(); if (C) C.stato = 'attesa';
    if (Math.max(...punti) < VITTORIE) { avviso(vinto ? 'Round tuo!' : 'Round suo', 2200); return dopo(2800, () => nuovoRound(round + 1)); }
    if (vinto) scrivi('vittorie', leggi('vittorie', 0) + 1); esitoFinale(vinto, vinto ? 'Hai vinto!' : 'Spremuto!', vinto ? CAPO[altro(mio)] + ' è diventato succo.' : CAPO[altro(mio)] + ' ti aspetta per la rivincita.', punti.join(' : '), 'round', prec(), 'precisione', facce, 'in faccia');
  }

  // --- comandi ---
  const partenza = () => scelta === 'onde' ? onde() : capitano();
  function disegnaOpzioni() { for (const k of ['frutto', 'livello', 'posto']) document.querySelectorAll('[data-' + k + ']').forEach(b => { const s = b.dataset[k] === opz[k]; b.classList.toggle('scelto', s); b.setAttribute('aria-pressed', s); }); $('scTitolo').textContent = scelta === 'onde' ? 'Resisti alle ondate' : 'Sfida il Capitano'; }
  for (const k of ['frutto', 'livello', 'posto']) document.querySelectorAll('[data-' + k + ']').forEach(b => b.onclick = () => { opz[k] = b.dataset[k]; scrivi('opzioni', opz); mio = opz.frutto; L = LIVELLI[opz.livello]; disegnaOpzioni(); });
  $('bOnde').onclick = () => { scelta = 'onde'; disegnaOpzioni(); mostra('scelta'); }; $('bCap').onclick = () => { scelta = 'capitano'; disegnaOpzioni(); mostra('scelta'); }; $('bCome').onclick = () => mostra('come');
  document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => mostra(b.dataset.vai));
  $('bVia').onclick = partenza; $('bAncora').onclick = () => { scorda(); partenza(); }; $('bMenu').onclick = $('esci').onclick = menu;
  W.alClic = (giu) => { premuto = giu; if (giu) { Suoni.sblocca(); tira(); } };
  $('spara').addEventListener('pointerdown', e => { e.preventDefault(); premuto = true; Suoni.sblocca(); tira(); }); for (const ev of ['pointerup', 'pointercancel']) $('spara').addEventListener(ev, () => premuto = false); addEventListener('blur', () => premuto = false);
  $('ricarica').addEventListener('pointerdown', e => { e.preventDefault(); ricarica(); });
  addEventListener('keydown', e => { if (!attivo) return; if (e.code === 'Space') { e.preventDefault(); tira(); } if (e.code === 'KeyR') ricarica(); });
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if ($('hud').classList.contains('su')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && modo !== 'menu') sveglio(); });

  // --- ciclo ---
  function frecce() { let s = false, d = false; const inv = W.cam.quaternion.clone().invert(), hf = Math.atan(Math.tan(Math.PI / 6) * W.cam.aspect), v = new V3(); for (const x of [...nemici, ...bicchieri, ...(C && C.o.visible ? [C] : [])]) { v.copy(x.o.position).applyQuaternion(inv); const a = Math.atan2(v.x, -v.z); if (a < -hf) s = true; else if (a > hf) d = true; } $('sx').classList.toggle('su', attivo && s); $('dx').classList.toggle('su', attivo && d); }
  let prima = performance.now();
  function ciclo(ora) {
    requestAnimationFrame(ciclo); const dt = Math.min(0.05, (ora - prima) / 1000); prima = ora; const t = ora / 1000;
    if (modo === 'menu') passoMenu(dt);
    else if (modo === 'onde' || modo === 'capitano') {
      if (ricaricando && performance.now() > ricaricando) { ricaricando = 0; colpi = COLPI; hud(); $('ricarica').classList.remove('gira'); } else if (ricaricando) spicchi(Math.max(colpi, Math.floor((1 - (ricaricando - performance.now()) / RICARICA) * COLPI)));
      if (premuto && attivo && colpi) tira(); passoBicchieri(dt, t); passoNemici(dt, t); passoCapitano(dt, t); for (let i = palle.length - 1; i >= 0; i--) if (palle[i].morto) palle.splice(i, 1); frecce();
      const m = $('mirino').classList, k = modo === 'capitano' ? miraCapitano() : null, z = k && k.z; m.toggle('testa', z === 'faccia'); m.toggle('ok', z === 'corpo' || nemici.some(n => !n.ko && nelMirino(n.o.position, n.r)) || bicchieri.some(b => nelMirino(b.o.position, 0.3)));
    }
    W.passo(dt);
  }
  scriviRecord(); mostra('menu'); requestAnimationFrame(ciclo);
  if (location.hostname === 'localhost') window.__prova = { nemici, get C() { return C; }, get s() { return { modo, attivo, vita, vitaLui, colpi, round, punti, punteggio, ond, mio, tirati, presi, facce }; }, mira(p) { W.guarda(Math.atan2(-p.x, -p.z), Math.atan2(p.y, Math.hypot(p.x, p.z))); }, miraCapitano, tira };
})();
