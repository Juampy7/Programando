/* Ventanas simuladas de los ejercicios de parcial: replican en el navegador el comportamiento de cada resolución.
   Se montan con <div data-lab="ejdemo:id">. */
(function () {
  'use strict';
  const LABS = window.LABS;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (el, s) => el.querySelector(s);
  const money = n => '$' + Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 });
  const ent = v => (/^\s*-?\d+\s*$/.test(v) ? parseInt(v, 10) : NaN);
  const num = v => (/^\s*-?\d+(\.\d+)?\s*$/.test(v) ? parseFloat(v) : NaN);
  const val = (el, c) => $(el, '.' + c).value.trim();

  const inp = (label, cls, size) => '<label>' + label + ' <input class="jf-text ' + cls + '" size="' + (size || 8) + '" autocomplete="off"></label>';
  const sel = (label, cls, opts) => '<label>' + (label ? label + ' ' : '') + '<select class="jf-text ' + cls + '">' + opts.map(o => '<option>' + esc(o) + '</option>').join('') + '</select></label>';
  const chk = (label, cls) => '<label class="jf-chk"><input type="checkbox" class="' + cls + '"> ' + label + '</label>';
  const btn = (label, act) => '<button type="button" class="jf-btn" data-act="' + act + '">' + label + '</button>';
  function table(cols, rows, opt) {
    opt = opt || {};
    return '<div class="jt-table"><table class="jt"' + (opt.id ? ' data-t="' + opt.id + '"' : '') + '><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map((r, i) => '<tr' + (opt.pick ? ' data-i="' + i + '" tabindex="0"' : '') + (opt.sel === i ? ' class="sel"' : '') + '>' + r.map(v => '<td>' + (v && v.html ? v.html : esc(v)) + '</td>').join('') + '</tr>').join('')
        : '<tr><td colspan="' + cols.length + '" class="muted">(vacía)</td></tr>') + '</tbody></table></div>';
  }
  function shell(el, title, form) {
    el.innerHTML = '<div class="lab ej-demo"><div class="lab-head"><span class="lab-tag">Probá la ventana</span><strong>' + esc(title) + '</strong><span class="lab-hint">Simulación en el navegador de lo que hace la resolución</span></div><div class="lab-body">' +
      '<div class="jframe ej-frame"><div class="jf-bar"><span class="jf-ico" aria-hidden="true">☕</span><span>' + esc(title) + '</span><span class="jf-ctl" aria-hidden="true">–&nbsp;▢&nbsp;✕</span></div><div class="jf-body col">' + form + '<div class="ej-dyn"></div></div></div>' +
      '<div class="ej-msg" aria-live="polite"></div></div></div>';
  }
  const msg = (el, t, kind) => { $(el, '.ej-msg').innerHTML = t ? '<p class="' + (kind === 'bad' ? 'bad-msg' : kind === 'warn' ? 'warn-msg' : 'ok-msg') + '">' + (kind === 'bad' ? '<b>JOptionPane:</b> ' : '') + t + '</p>' : ''; };
  function bind(el, actions) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (b && actions[b.dataset.act]) { actions[b.dataset.act](); return; }
      const tr = e.target.closest('tr[data-i]');
      if (tr && actions.row) actions.row(+tr.dataset.i, tr.closest('table').dataset.t);
    });
    el.addEventListener('keydown', e => {
      const tr = e.target.closest && e.target.closest('tr[data-i]');
      if (tr && (e.key === 'Enter' || e.key === ' ') && actions.row) { e.preventDefault(); actions.row(+tr.dataset.i, tr.closest('table').dataset.t); }
    });
    el.addEventListener('change', e => { if (e.target.dataset.on && actions[e.target.dataset.on]) actions[e.target.dataset.on](); });
  }
  const onChange = (el, cls, act) => { $(el, '.' + cls).dataset.on = act; };

  const D = {};

  // ------------------------------------------------------------ Ruleta
  const ROJOS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  D.ruleta = el => {
    let ap = [], res = null, pagos = [];
    shell(el, 'Ruleta',
      '<div class="ej-row">' + inp('Jugador', 'r-j', 10) + inp('Fichas', 'r-f', 4) + sel('', 'r-t', ['Número', 'Par', 'Impar']) + inp('Número', 'r-n', 3) + btn('Apostar', 'apostar') + '</div>' +
      '<div class="ej-row">' + btn('Lanzar ruleta', 'lanzar') + btn('Nueva ronda', 'nueva') + btn('Cargar el ejemplo del enunciado', 'ejemplo') + inp('Forzar resultado (opcional)', 'r-forzar', 3) + '</div>');
    const pago = (a, r) => a.t === 'N' ? (r === a.n ? a.f * 36 : 0) : (r === 0 ? 0 : ((r % 2 === 0) === (a.t === 'P') ? a.f * 2 : 0));
    const desc = a => a.t === 'N' ? 'Número ' + a.n : a.t === 'P' ? 'Par' : 'Impar';
    const draw = () => {
      const color = res === null ? '' : res === 0 ? 'verde' : ROJOS.includes(res) ? 'rojo' : 'negro';
      $(el, '.ej-dyn').innerHTML = '<div class="ej-two">' + table(['Jugador', 'Fichas', 'Apuesta'], ap.map(a => [a.j, a.f, desc(a)])) +
        table(['Jugador', 'Apostó', 'Cobra', 'Neto'], pagos.map(p => [p.j, p.ap, p.co, { html: '<b class="' + (p.co - p.ap >= 0 ? 'pos' : 'neg') + '">' + (p.co - p.ap > 0 ? '+' : '') + (p.co - p.ap) + '</b>' }])) + '</div>' +
        '<div class="ej-label">' + (res === null ? 'Hagan sus apuestas' : '<span class="bola ' + color + '">' + res + '</span> Salió el ' + res + ' (' + color + ')') + '</div>';
    };
    const nueva = () => { ap = []; res = null; pagos = []; draw(); };
    bind(el, {
      apostar() {
        const j = val(el, 'r-j'), f = ent(val(el, 'r-f')), t = ['N', 'P', 'I'][$(el, '.r-t').selectedIndex], n = ent(val(el, 'r-n'));
        if (!j) return msg(el, 'Falta el jugador', 'bad');
        if (isNaN(f) || (t === 'N' && isNaN(n))) return msg(el, 'Fichas y número tienen que ser números enteros', 'bad');
        if (f <= 0) return msg(el, 'Hay que apostar al menos una ficha', 'bad');
        if (t === 'N' && (n < 0 || n > 36)) return msg(el, 'El número va de 0 a 36', 'bad');
        ap.push({ j, f, t, n });
        $(el, '.r-f').value = ''; $(el, '.r-n').value = '';
        msg(el, ''); draw();
      },
      lanzar() {
        if (!ap.length) return msg(el, 'Todavía no hay apuestas', 'bad');
        const fz = ent(val(el, 'r-forzar'));
        res = !isNaN(fz) && fz >= 0 && fz <= 36 ? fz : Math.floor(Math.random() * 37);
        const m = new Map();
        for (const a of ap) {
          const k = a.j.toLowerCase();
          if (!m.has(k)) m.set(k, { j: a.j, ap: 0, co: 0 });
          const p = m.get(k); p.ap += a.f; p.co += pago(a, res);
        }
        pagos = Array.from(m.values());
        msg(el, '<code>ruleta.calcularPagos(' + res + ')</code> recorrió ' + ap.length + ' apuestas y le pidió a cada una su <code>calcularPago</code> (polimorfismo).');
        draw();
      },
      nueva() { nueva(); msg(el, ''); },
      ejemplo() {
        nueva();
        ap = [{ j: 'Jugador 1', f: 5, t: 'N', n: 2 }, { j: 'Jugador 1', f: 5, t: 'N', n: 3 }, { j: 'Jugador 2', f: 10, t: 'N', n: 0 }, { j: 'Jugador 2', f: 10, t: 'N', n: 23 }];
        $(el, '.r-forzar').value = '23';
        draw();
        msg(el, 'Cargadas las cuatro apuestas del enunciado y forzado el 23. Presioná «Lanzar ruleta»: el jugador 2 cobra 360 (no 230) y su neto es +340.', 'warn');
      }
    });
    $(el, '.r-t').addEventListener('change', () => { $(el, '.r-n').disabled = $(el, '.r-t').selectedIndex !== 0; });
    draw();
  };

  // ------------------------------------------------------------ Propiedades
  D.propiedades = el => {
    const TIPOS = ['Casa', 'Departamento', 'PH', 'Local'];
    const props = [['Casa', 'San Martín 450', 3, 420000, true], ['Departamento', 'Mate de Luna 1200', 2, 280000, false], ['Departamento', '24 de Septiembre 80', 1, 190000, true],
      ['PH', 'Laprida 315', 3, 310000, true], ['Local', 'Muñecas 900', 1, 500000, false], ['Casa', 'Av. Aconquija 3100', 4, 650000, true]].map(p => ({ t: p[0], d: p[1], a: p[2], p: p[3], m: p[4] }));
    let shown = props.slice(), crit = 0;
    shell(el, 'Propiedades en alquiler',
      '<fieldset class="ej-fs"><legend>Nueva propiedad</legend><div class="ej-row">' + sel('', 'p-t', TIPOS) + inp('Domicilio', 'p-d', 14) + inp('Ambientes', 'p-a', 3) + inp('Precio', 'p-p', 7) + chk('Acepta mascotas', 'p-m') + btn('Registrar', 'registrar') + '</div></fieldset>' +
      '<fieldset class="ej-fs"><legend>Buscar (dejá vacío lo que no importa)</legend><div class="ej-row">' + sel('Tipo', 'b-t', ['Cualquiera'].concat(TIPOS)) + inp('Ambientes mín.', 'b-a', 3) + inp('Precio máx.', 'b-p', 7) + btn('Buscar', 'buscar') + btn('Listar todas', 'listar') + '</div></fieldset>');
    const draw = () => {
      $(el, '.ej-dyn').innerHTML = table(['Tipo', 'Domicilio', 'Ambientes', 'Precio', 'Mascotas'], shown.map(p => [p.t, p.d, p.a, money(p.p), p.m ? 'Sí' : 'No'])) +
        '<div class="ej-label"><b>' + shown.length + (shown.length === 1 ? ' propiedad encontrada' : ' propiedades encontradas') + '</b>' + (crit ? ' · ' + crit + (crit === 1 ? ' criterio' : ' criterios') : '') + '</div>';
    };
    bind(el, {
      registrar() {
        const d = val(el, 'p-d'), a = ent(val(el, 'p-a')), p = num(val(el, 'p-p'));
        if (isNaN(a) || isNaN(p)) return msg(el, 'Ambientes y precio tienen que ser números', 'bad');
        if (!d) return msg(el, 'Falta el domicilio', 'bad');
        if (a < 1) return msg(el, 'Tiene que tener al menos un ambiente', 'bad');
        if (p <= 0) return msg(el, 'El precio tiene que ser positivo', 'bad');
        props.push({ t: $(el, '.p-t').value, d, a, p, m: $(el, '.p-m').checked });
        ['p-d', 'p-a', 'p-p'].forEach(c => { $(el, '.' + c).value = ''; }); $(el, '.p-m').checked = false;
        shown = props.slice(); crit = 0; msg(el, ''); draw();
      },
      buscar() {
        const t = $(el, '.b-t').selectedIndex ? $(el, '.b-t').value : null, at = val(el, 'b-a'), pt = val(el, 'b-p');
        const a = at ? ent(at) : 0, p = pt ? num(pt) : 0;
        if (isNaN(a) || isNaN(p)) return msg(el, 'Los criterios numéricos tienen que ser números', 'bad');
        crit = (t ? 1 : 0) + (a > 0 ? 1 : 0) + (p > 0 ? 1 : 0);
        shown = props.filter(x => (!t || x.t === t) && (!a || x.a >= a) && (!p || x.p <= p));
        const w = [t ? "tipo = '" + t + "'" : '', a ? 'ambientes >= ' + a : '', p ? 'precio <= ' + p : ''].filter(Boolean);
        msg(el, 'En la resolución 2 se ejecutaría: <code>SELECT * FROM propiedades WHERE 1 = 1' + w.map(x => ' AND ' + esc(x)).join('') + ' ORDER BY precio</code>');
        draw();
      },
      listar() { shown = props.slice(); crit = 0; msg(el, ''); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Notas
  function estadoNotas(p1, p2, r1, r2) {
    let a = p1, b = p2;
    const pasos = [];
    [['R1', r1], ['R2', r2]].forEach(([n, r]) => {
      if (r > Math.min(a, b)) { if (a <= b) { pasos.push(n + ' reemplaza P1 (' + a + '→' + r + ')'); a = r; } else { pasos.push(n + ' reemplaza P2 (' + b + '→' + r + ')'); b = r; } }
    });
    const e = a >= 7 && b >= 7 ? 'PROMO' : a >= 4 && b >= 4 ? 'REGULAR' : 'LIBRE';
    return { e, det: (pasos.length ? pasos.join(', ') + '; ' : '') + 'quedan ' + a + ' y ' + b };
  }
  D.notas = el => {
    const al = [[1001, 'Ana Pérez', 7, 7, 0, 0], [1002, 'Luis Gómez', 7, 2, 0, 0], [1003, 'Sofía Ruiz', 7, 2, 7, 0], [1004, 'Juan Díaz', 5, 2, 7, 0]].map(x => ({ l: x[0], n: x[1], p1: x[2], p2: x[3], r1: x[4], r2: x[5] }));
    shell(el, 'Planilla de notas', '<div class="ej-row">' + inp('Legajo', 'n-l', 5) + inp('Nombre', 'n-n', 12) + inp('P1', 'n-p1', 2) + inp('P2', 'n-p2', 2) + inp('R1', 'n-r1', 2) + inp('R2', 'n-r2', 2) + btn('Agregar', 'agregar') + btn('Modificar', 'modificar') + btn('Eliminar', 'eliminar') + '</div>');
    let selN = -1;
    const CAMPOS = ["n-l", "n-n", "n-p1", "n-p2", "n-r1", "n-r2"];
    const draw = () => {
      const rows = al.map(a => { const s = estadoNotas(a.p1, a.p2, a.r1, a.r2); return [a.l, a.n, a.p1, a.p2, a.r1 || '', a.r2 || '', { html: '<b class="st-' + s.e.toLowerCase() + '">' + s.e + '</b>' }, { html: '<small>' + esc(s.det) + '</small>' }]; });
      const c = e => al.filter(a => estadoNotas(a.p1, a.p2, a.r1, a.r2).e === e).length;
      $(el, '.ej-dyn').innerHTML = table(['Legajo', 'Nombre', 'P1', 'P2', 'R1', 'R2', 'Estado', 'Cómo se calculó (solo en esta simulación)'], rows, { pick: true, sel: selN }) +
        '<div class="ej-label"><b>Total: ' + al.length + '</b> · Promo: ' + c('PROMO') + ' · Regulares: ' + c('REGULAR') + ' · Libres: ' + c('LIBRE') + '</div>';
    };
    const leerN = () => {
      const l = ent(val(el, 'n-l')), n = val(el, 'n-n');
      const notas = ['n-p1', 'n-p2', 'n-r1', 'n-r2'].map(c => (val(el, c) === '' ? 0 : ent(val(el, c))));
      if (isNaN(l) || notas.some(isNaN)) { msg(el, 'Legajo y notas tienen que ser números enteros', 'bad'); return null; }
      if (!n) { msg(el, 'Falta el nombre', 'bad'); return null; }
      if (notas.some(x => x < 0 || x > 10)) { msg(el, 'Las notas van de 0 a 10', 'bad'); return null; }
      return { l, n, p1: notas[0], p2: notas[1], r1: notas[2], r2: notas[3] };
    };
    const vaciar = () => { selN = -1; CAMPOS.forEach(c => { $(el, '.' + c).value = ''; }); };
    bind(el, {
      modificar() {
        const a = leerN(); if (!a) return;
        const i = al.findIndex(x => x.l === a.l);
        if (i < 0) return msg(el, 'No existe el legajo ' + a.l, 'bad');
        const antes = estadoNotas(al[i].p1, al[i].p2, al[i].r1, al[i].r2).e;
        al[i] = a; vaciar();
        msg(el, 'Se modificó el legajo ' + a.l + '. Estado recalculado y grabado: ' + antes + ' → <b>' + estadoNotas(a.p1, a.p2, a.r1, a.r2).e + '</b>'); draw();
      },
      eliminar() {
        const l = ent(val(el, 'n-l'));
        if (isNaN(l)) return msg(el, 'Elegí un alumno de la tabla o escribí el legajo', 'bad');
        const i = al.findIndex(x => x.l === l);
        if (i < 0) return msg(el, 'No existe el legajo ' + l, 'bad');
        al.splice(i, 1); vaciar();
        msg(el, 'Se eliminó el legajo ' + l + ' (en la ventana real, después de confirmar).'); draw();
      },
      row(i) { selN = i; const a = al[i]; [a.l, a.n, a.p1, a.p2, a.r1 || '', a.r2 || ''].forEach((v, k) => { $(el, '.' + CAMPOS[k]).value = v; }); msg(el, ''); draw(); },
      agregar() {
        const l = ent(val(el, 'n-l')), n = val(el, 'n-n');
        const notas = ['n-p1', 'n-p2', 'n-r1', 'n-r2'].map(c => (val(el, c) === '' ? 0 : ent(val(el, c))));
        if (isNaN(l) || notas.some(isNaN)) return msg(el, 'Legajo y notas tienen que ser números enteros', 'bad');
        if (l <= 0) return msg(el, 'Legajo inválido', 'bad');
        if (!n) return msg(el, 'Falta el nombre', 'bad');
        if (notas.some(x => x < 0 || x > 10)) return msg(el, 'Las notas van de 0 a 10', 'bad');
        if (al.some(a => a.l === l)) return msg(el, 'Ya existe el legajo ' + l, 'bad');
        al.push({ l, n, p1: notas[0], p2: notas[1], r1: notas[2], r2: notas[3] });
        ['n-l', 'n-n', 'n-p1', 'n-p2', 'n-r1', 'n-r2'].forEach(c => { $(el, '.' + c).value = ''; });
        msg(el, 'Estado grabado: <b>' + estadoNotas(notas[0], notas[1], notas[2], notas[3]).e + '</b>'); draw();
      }
    });
    draw();
  };

  // ------------------------------------------------------------ Estacionamiento
  D.estacionamiento = el => {
    const TAR = { Auto: 1500, Moto: 800, Camioneta: 2200 };
    const est = [['AB123CD', 'Auto', 10], ['A456XYZ', 'Moto', 3], ['AF789GH', 'Camioneta', 2]].map(x => ({ p: x[0], t: x[1], h: x[2] }));
    let shown = est.slice();
    const imp = v => Math.min(v.h, 8) * TAR[v.t];
    shell(el, 'Estacionamiento', '<div class="ej-row">' + inp('Patente', 'e-p', 8) + sel('', 'e-t', ['Auto', 'Moto', 'Camioneta']) + inp('Horas', 'e-h', 3) + btn('Registrar salida', 'registrar') + '</div>' +
      '<div class="ej-row">' + inp('Buscar patente', 'e-b', 8) + btn('Buscar', 'buscar') + btn('Ver todos', 'todos') + '</div>');
    const draw = () => {
      $(el, '.ej-dyn').innerHTML = table(['Patente', 'Tipo', 'Horas', 'Importe'], shown.map(v => [v.p, v.t, v.h, { html: money(imp(v)) + (v.h > 8 ? ' <small class="muted">(tope 8 h)</small>' : '') }])) +
        '<div class="ej-label"><b>Recaudado: ' + money(est.reduce((s, v) => s + imp(v), 0)) + '</b> · ' + Object.keys(TAR).map(t => t + 's: ' + est.filter(v => v.t === t).length).join(' · ') + '</div>';
    };
    bind(el, {
      registrar() {
        const p = val(el, 'e-p').toUpperCase(), h = ent(val(el, 'e-h')), t = $(el, '.e-t').value;
        if (isNaN(h)) return msg(el, 'Las horas tienen que ser un número entero', 'bad');
        if (!p) return msg(el, 'Falta la patente', 'bad');
        if (h < 1) return msg(el, 'La estadía mínima es de una hora', 'bad');
        est.push({ p, t, h }); shown = est.slice();
        $(el, '.e-p').value = ''; $(el, '.e-h').value = '';
        msg(el, '<code>Vehiculo.crear("' + t + '", …)</code> devolvió un objeto <b>' + t + '</b>; su <code>getTarifaHora()</code> es ' + money(TAR[t]) + '.'); draw();
      },
      buscar() { const b = val(el, 'e-b').toUpperCase(); shown = est.filter(v => v.p.includes(b)); msg(el, ''); draw(); },
      todos() { shown = est.slice(); msg(el, ''); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Stock
  D.stock = el => {
    const prods = [['A1', 'Yerba 1 kg', 12, 5, 4500], ['A2', 'Azúcar 1 kg', 4, 6, 1200], ['B1', 'Galletitas', 30, 10, 900], ['B2', 'Aceite 1,5 l', 6, 6, 3800]].map(x => ({ c: x[0], d: x[1], s: x[2], m: x[3], p: x[4] }));
    let shown = [], sel_ = -1;
    shell(el, 'Control de stock', '<div class="ej-row">' + inp('Código', 's-c', 4) + inp('Descripción', 's-d', 11) + inp('Stock', 's-s', 3) + inp('Mínimo', 's-m', 3) + inp('Precio', 's-p', 6) + btn('Agregar', 'agregar') + '</div>' +
      '<div class="ej-row">' + inp('Cantidad', 's-q', 3) + btn('Vender', 'vender') + btn('Reponer', 'reponer') + chk('Solo a reponer', 's-f') + '</div>');
    onChange(el, 's-f', 'filtro');
    const est = p => (p.s <= p.m ? 'REPONER' : 'OK');
    const draw = () => {
      shown = prods.filter(p => !$(el, '.s-f').checked || est(p) === 'REPONER');
      if (sel_ >= shown.length) sel_ = -1;
      $(el, '.ej-dyn').innerHTML = table(['Código', 'Descripción', 'Stock', 'Mínimo', 'Precio', 'Estado'], shown.map(p => [p.c, p.d, p.s, p.m, money(p.p), { html: '<b class="st-' + (est(p) === 'OK' ? 'promo' : 'libre') + '">' + est(p) + '</b>' }]), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>Inventario valorizado: ' + money(prods.reduce((a, p) => a + p.s * p.p, 0)) + '</b> · Productos a reponer: ' + prods.filter(p => est(p) === 'REPONER').length + '</div>';
    };
    const mover = vender => {
      if (sel_ === -1) return msg(el, 'Elegí un producto de la tabla', 'bad');
      const q = ent(val(el, 's-q')), p = shown[sel_];
      if (isNaN(q)) return msg(el, 'La cantidad tiene que ser un número entero', 'bad');
      if (q <= 0) return msg(el, 'La cantidad tiene que ser positiva', 'bad');
      if (vender && q > p.s) return msg(el, 'Stock insuficiente: hay ' + p.s, 'bad');
      p.s += vender ? -q : q;
      $(el, '.s-q').value = '';
      msg(el, '<code>' + p.c + '.' + (vender ? 'vender' : 'reponer') + '(' + q + ')</code> → stock ' + p.s + '. En la resolución 2: <code>UPDATE productos SET stock = ' + p.s + " WHERE codigo = '" + p.c + "'</code>");
      draw();
    };
    bind(el, {
      agregar() {
        const c = val(el, 's-c').toUpperCase(), d = val(el, 's-d'), s = ent(val(el, 's-s')), m = ent(val(el, 's-m')), p = num(val(el, 's-p'));
        if ([s, m, p].some(isNaN)) return msg(el, 'Stock, mínimo y precio tienen que ser números', 'bad');
        if (!c) return msg(el, 'Falta el código', 'bad');
        if (s < 0 || m < 0) return msg(el, 'El stock no puede ser negativo', 'bad');
        if (p <= 0) return msg(el, 'El precio tiene que ser positivo', 'bad');
        if (prods.some(x => x.c === c)) return msg(el, 'Ya existe el código ' + c, 'bad');
        prods.push({ c, d, s, m, p });
        ['s-c', 's-d', 's-s', 's-m', 's-p'].forEach(x => { $(el, '.' + x).value = ''; });
        msg(el, ''); draw();
      },
      vender() { mover(true); }, reponer() { mover(false); },
      filtro() { sel_ = -1; msg(el, $(el, '.s-f').checked ? 'Con el filtro activo, la fila 0 ya no es el primer producto de la lista completa: por eso la ventana guarda la lista que muestra.' : '', 'warn'); draw(); },
      row(i) { sel_ = i; draw(); msg(el, '<code>tabla.getSelectedRow()</code> = ' + i + ' → producto <b>' + esc(shown[i].c) + '</b>'); }
    });
    draw();
  };

  // ------------------------------------------------------------ Torneo
  D.torneo = el => {
    const parts = [['Rojo', 'Azul', 2, 0], ['Azul', 'Verde', 1, 1], ['Verde', 'Rojo', 3, 1]].map(x => ({ l: x[0], v: x[1], gl: x[2], gv: x[3] }));
    shell(el, 'Torneo', '<div class="ej-row">' + inp('Local', 't-l', 9) + inp('', 't-gl', 2) + '<span>-</span>' + inp('', 't-gv', 2) + inp('Visitante', 't-v', 9) + btn('Cargar partido', 'cargar') + '</div>');
    const tabla = () => {
      const m = new Map();
      const eq = n => { const k = n.toLowerCase(); if (!m.has(k)) m.set(k, { n, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0 }); return m.get(k); };
      const reg = (e, f, c) => { e.pj++; e.gf += f; e.gc += c; if (f > c) e.pg++; else if (f === c) e.pe++; else e.pp++; };
      for (const p of parts) { reg(eq(p.l), p.gl, p.gv); reg(eq(p.v), p.gv, p.gl); }
      const pts = e => e.pg * 3 + e.pe, dg = e => e.gf - e.gc;
      return Array.from(m.values()).sort((a, b) => pts(b) - pts(a) || dg(b) - dg(a) || b.gf - a.gf).map(e => Object.assign(e, { pts: pts(e), dg: dg(e) }));
    };
    const draw = () => {
      const t = tabla();
      $(el, '.ej-dyn').innerHTML = '<div class="ej-two">' + table(['Local', 'Goles', 'Goles', 'Visitante'], parts.map(p => [p.l, p.gl, p.gv, p.v])) +
        table(['Equipo', 'PJ', 'PG', 'PE', 'PP', 'GF', 'GC', 'DG', 'Pts'], t.map(e => [e.n, e.pj, e.pg, e.pe, e.pp, e.gf, e.gc, e.dg, { html: '<b>' + e.pts + '</b>' }])) + '</div>' +
        '<div class="ej-label">' + (t.length ? '<b>Puntero: ' + esc(t[0].n) + '</b> con ' + t[0].pts + ' puntos' : ' ') + '</div>';
    };
    bind(el, {
      cargar() {
        const l = val(el, 't-l'), v = val(el, 't-v'), gl = ent(val(el, 't-gl')), gv = ent(val(el, 't-gv'));
        if (isNaN(gl) || isNaN(gv)) return msg(el, 'Los goles tienen que ser números enteros', 'bad');
        if (!l || !v) return msg(el, 'Faltan los equipos', 'bad');
        if (l.toLowerCase() === v.toLowerCase()) return msg(el, 'Un equipo no puede jugar contra sí mismo', 'bad');
        if (gl < 0 || gv < 0) return msg(el, 'Los goles no pueden ser negativos', 'bad');
        parts.push({ l, v, gl, gv });
        ['t-l', 't-v', 't-gl', 't-gv'].forEach(c => { $(el, '.' + c).value = ''; });
        msg(el, 'Se recalculó la tabla desde cero: cada partido le avisa a sus dos equipos con <code>registrar(favor, contra)</code>.'); draw();
      }
    });
    draw();
  };

  // ------------------------------------------------------------ Gimnasio
  D.gimnasio = el => {
    const PL = { Mensual: 20000, Trimestral: 54000, Anual: 192000 };
    const soc = [[30111222, 'Ana López', 22, 'Mensual', true], [27555666, 'Raúl Torres', 70, 'Anual', false], [33444555, 'Mía Sosa', 19, 'Trimestral', true], [25999888, 'Elsa Paz', 68, 'Mensual', true]].map(x => ({ d: x[0], n: x[1], e: x[2], p: x[3], s: x[4] }));
    shell(el, 'Gimnasio', '<div class="ej-row">' + inp('DNI', 'g-d', 8) + inp('Nombre', 'g-n', 11) + inp('Edad', 'g-e', 3) + sel('', 'g-p', Object.keys(PL)) + chk('Estudiante', 'g-s') + btn('Inscribir', 'inscribir') + '</div>' +
      '<div class="ej-row">' + sel('Ver', 'g-f', ['Todos'].concat(Object.keys(PL))) + '</div>');
    onChange(el, 'g-f', 'filtro');
    const desc = s => Math.max(s.s ? 0.15 : 0, s.e >= 65 ? 0.25 : 0), cuota = s => PL[s.p] * (1 - desc(s));
    const draw = () => {
      const f = $(el, '.g-f').selectedIndex ? $(el, '.g-f').value : null;
      const sh = soc.filter(s => !f || s.p === f);
      $(el, '.ej-dyn').innerHTML = table(['DNI', 'Nombre', 'Edad', 'Plan', 'Descuento', 'Cuota'], sh.map(s => [s.d, s.n, s.e, s.p, Math.round(desc(s) * 100) + ' %' + (s.s && s.e >= 65 ? ' (el mayor)' : ''), money(cuota(s))])) +
        '<div class="ej-label"><b>Recaudación: ' + money(soc.reduce((a, s) => a + cuota(s), 0)) + '</b> · ' + Object.keys(PL).map(p => p + ': ' + soc.filter(s => s.p === p).length).join(' · ') + '</div>';
    };
    bind(el, {
      inscribir() {
        const d = ent(val(el, 'g-d')), n = val(el, 'g-n'), e = ent(val(el, 'g-e'));
        if (isNaN(d) || isNaN(e)) return msg(el, 'DNI y edad tienen que ser números', 'bad');
        if (d < 1000000) return msg(el, 'DNI inválido', 'bad');
        if (!n) return msg(el, 'Falta el nombre', 'bad');
        if (e < 12 || e > 110) return msg(el, 'Edad fuera de rango', 'bad');
        if (soc.some(s => s.d === d)) return msg(el, 'El DNI ' + d + ' ya está inscripto', 'bad');
        soc.push({ d, n, e, p: $(el, '.g-p').value, s: $(el, '.g-s').checked });
        ['g-d', 'g-n', 'g-e'].forEach(c => { $(el, '.' + c).value = ''; }); $(el, '.g-s').checked = false;
        msg(el, ''); draw();
      },
      filtro() { draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Elecciones
  D.elecciones = el => {
    const OP = ['Lista Azul', 'Lista Verde', 'Lista Roja', 'En blanco'];
    const votantes = [30000001, 30000002, 30000003, 30000004, 30000005], votos = [2, 2, 0, 1];
    let mostrar = false;
    shell(el, 'Elección del centro de estudiantes', '<div class="ej-row">' + inp('DNI', 'v-d', 9) + sel('', 'v-o', OP) + btn('Votar', 'votar') + btn('Escrutinio', 'escrutinio') + '</div>');
    const ganador = () => {
      let max = 0, c = 0, g = -1;
      for (let i = 0; i < 3; i++) { if (votos[i] > max) { max = votos[i]; c = 1; g = i; } else if (votos[i] === max && max > 0) c++; }
      return g === -1 ? 'Sin votos a listas' : c > 1 ? 'Empate con ' + max + ' votos' : 'Gana ' + OP[g] + ' con ' + max + ' votos';
    };
    const draw = () => {
      const tot = votantes.length;
      $(el, '.ej-dyn').innerHTML = '<div class="ej-two">' + table(['N.º', 'DNI (votó)'], votantes.map((d, i) => [i + 1, d])) +
        (mostrar ? table(['Opción', 'Votos', '%'], OP.map((o, i) => { const p = tot ? votos[i] * 100 / tot : 0; return [o, votos[i], { html: '<span class="pbar"><i style="width:' + p.toFixed(1) + '%"></i></span> ' + p.toFixed(1).replace('.', ',') + ' %' }]; })) : '<div class="jt-table ej-empty"><p class="muted">Presioná «Escrutinio» para ver los resultados.</p></div>') + '</div>' +
        '<div class="ej-label">' + (mostrar ? '<b>' + ganador() + '</b> · votaron ' + tot : 'Votaron ' + tot) + '</div>';
    };
    bind(el, {
      votar() {
        const d = ent(val(el, 'v-d'));
        if (isNaN(d)) return msg(el, 'El DNI tiene que ser un número', 'bad');
        if (d < 1000000 || d > 99999999) return msg(el, 'DNI inválido', 'bad');
        if (votantes.includes(d)) return msg(el, 'El DNI ' + d + ' ya votó', 'bad');
        votantes.push(d); votos[$(el, '.v-o').selectedIndex]++;
        $(el, '.v-d').value = '';
        msg(el, 'Voto registrado. La grilla muestra el DNI pero no la opción: se guardaron <b>por separado</b> (voto secreto).'); draw();
      },
      escrutinio() { mostrar = true; msg(el, ''); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Pádel
  D.padel = el => {
    const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const HORAS = []; for (let h = 8; h <= 22; h++) HORAS.push(String(h));
    const tur = [['Ana', 1, 'Martes', 20], ['Luis', 2, 'Martes', 20], ['Eva', 1, 'Lunes', 9], ['Tomás', 3, 'Martes', 10], ['Rocío', 4, 'Sábado', 18]].map(x => ({ c: x[0], k: x[1], d: x[2], h: x[3] }));
    let shown = [], sel_ = -1;
    shell(el, 'Turnos de pádel', '<div class="ej-row">' + inp('Cliente', 'pd-c', 10) + sel('Cancha', 'pd-k', ['1', '2', '3', '4']) + sel('', 'pd-d', DIAS) + sel('Hora', 'pd-h', HORAS) + btn('Reservar', 'reservar') + '</div>' +
      '<div class="ej-row">' + sel('Ver', 'pd-f', ['Todos'].concat(DIAS)) + btn('Cancelar la elegida', 'cancelar') + '</div>');
    onChange(el, 'pd-f', 'filtro');
    const precio = t => (t.h >= 18 ? 15000 : 12000), orden = t => DIAS.indexOf(t.d) * 100 + t.h;
    const draw = () => {
      const f = $(el, '.pd-f').selectedIndex ? $(el, '.pd-f').value : null;
      shown = tur.filter(t => !f || t.d === f).sort((a, b) => orden(a) - orden(b) || a.k - b.k);
      if (sel_ >= shown.length) sel_ = -1;
      const dia = f || $(el, '.pd-d').value;
      let grid = '<div class="ocup" role="img" aria-label="Ocupación de las canchas el ' + dia + '"><div class="oc-h"><span>' + esc(dia) + '</span>' + HORAS.map(h => '<span>' + h + '</span>').join('') + '</div>';
      for (let k = 1; k <= 4; k++) grid += '<div class="oc-r"><span>Cancha ' + k + '</span>' + HORAS.map(h => { const t = tur.find(x => x.k === k && x.d === dia && x.h === +h); return '<span class="' + (t ? 'on' : '') + (+h >= 18 ? ' noche' : '') + '" title="' + (t ? esc(t.c) : 'libre') + '"></span>'; }).join('') + '</div>';
      grid += '</div>';
      $(el, '.ej-dyn').innerHTML = table(['Día', 'Hora', 'Cancha', 'Cliente', 'Precio'], shown.map(t => [t.d, t.h + ' h', t.k, t.c, money(precio(t))]), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + shown.length + ' turnos</b> · Total: ' + money(shown.reduce((a, t) => a + precio(t), 0)) + '</div>' + grid;
    };
    bind(el, {
      reservar() {
        const c = val(el, 'pd-c'), k = +$(el, '.pd-k').value, d = $(el, '.pd-d').value, h = +$(el, '.pd-h').value;
        if (!c) return msg(el, 'Falta el cliente', 'bad');
        if (tur.some(t => t.k === k && t.d === d && t.h === h)) return msg(el, 'La cancha ' + k + ' ya está reservada el ' + d + ' a las ' + h + ' h', 'bad');
        tur.push({ c, k, d, h }); $(el, '.pd-c').value = ''; sel_ = -1;
        msg(el, 'Reservado. Precio: ' + money(precio({ h })) + (h >= 18 ? ' (desde las 18 h)' : '') + '.'); draw();
      },
      cancelar() {
        if (sel_ === -1) return msg(el, 'Elegí una reserva de la tabla', 'bad');
        const t = shown[sel_];
        tur.splice(tur.indexOf(t), 1); sel_ = -1;
        msg(el, 'Se canceló el turno de ' + esc(t.c) + ' (en la ventana real, después de confirmar).'); draw();
      },
      filtro() { sel_ = -1; draw(); },
      row(i) { sel_ = i; draw(); }
    });
    $(el, '.pd-d').addEventListener('change', () => { if (!$(el, '.pd-f').selectedIndex) draw(); });
    draw();
  };

  // ------------------------------------------------------------ utilidades de fecha para las ventanas nuevas
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const masDias = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fecha = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null; const d = new Date(v + 'T12:00:00'); return isNaN(d) || d.toISOString().slice(0, 10) !== v ? null : v; };
  const MAL_FECHA = 'La fecha va como aaaa-mm-dd, por ejemplo 2026-05-16';
  const setv = (el, c, v) => { $(el, '.' + c).value = v; };

  // ------------------------------------------------------------ Rifas
  D.rifas = el => {
    const ven = [[7, 'Ana Pérez', '381-555-0101'], [13, 'Luis Gómez', ''], [21, 'Ana Pérez', '381-555-0101'], [42, 'Sofía Ruiz', '381-555-0177'], [77, 'Juan Díaz', '']].map(x => ({ n: x[0], c: x[1], t: x[2] }));
    let sel_ = -1, gan = null;
    shell(el, 'Venta de rifas', '<div class="ej-row">' + inp('Número', 'rf-n', 3) + inp('Comprador', 'rf-c', 12) + inp('Teléfono', 'rf-t', 10) + btn('Vender', 'vender') + btn('Modificar', 'modificar') + btn('Eliminar', 'eliminar') + '</div>' +
      '<div class="ej-row">' + btn('Sortear', 'sortear') + '</div>');
    const ord = () => ven.sort((a, b) => a.n - b.n);
    const draw = () => {
      ord();
      $(el, '.ej-dyn').innerHTML = table(['Número', 'Comprador', 'Teléfono'], ven.map(v => [v.n, v.c, v.t]), { pick: true, sel: sel_ }) +
        '<div class="ej-label">' + (gan ? gan.map((v, i) => '<b>' + (i + 1) + 'º</b> N.º ' + v.n + ' (' + esc(v.c) + ')').join(' · ') : 'Todavía no se sorteó') + ' <small>· ' + ven.length + ' de 100 números vendidos</small></div>';
    };
    const leer = () => {
      const n = ent(val(el, 'rf-n')), c = val(el, 'rf-c');
      if (isNaN(n)) { msg(el, 'El número tiene que ser un entero', 'bad'); return null; }
      if (n < 1 || n > 100) { msg(el, 'Los números van del 1 al 100', 'bad'); return null; }
      if (!c) { msg(el, 'Falta el comprador', 'bad'); return null; }
      return { n, c, t: val(el, 'rf-t') };
    };
    const limpiar = () => { ['rf-n', 'rf-c', 'rf-t'].forEach(c => setv(el, c, '')); sel_ = -1; };
    bind(el, {
      vender() { const v = leer(); if (!v) return; if (ven.some(x => x.n === v.n)) return msg(el, 'El número ' + v.n + ' ya está vendido', 'bad'); ven.push(v); limpiar(); msg(el, 'Vendido el número ' + v.n + '.'); draw(); },
      modificar() { const v = leer(); if (!v) return; const i = ven.findIndex(x => x.n === v.n); if (i < 0) return msg(el, 'El número ' + v.n + ' no está vendido', 'bad'); ven[i] = v; limpiar(); msg(el, 'Se modificaron los datos del número ' + v.n + '.'); draw(); },
      eliminar() { const n = ent(val(el, 'rf-n')); if (isNaN(n)) return msg(el, 'Elegí una fila o escribí el número', 'bad'); const i = ven.findIndex(x => x.n === n); if (i < 0) return msg(el, 'El número ' + n + ' no está vendido', 'bad'); ven.splice(i, 1); limpiar(); msg(el, 'Se liberó el número ' + n + ' (en la ventana real, después de confirmar).'); draw(); },
      sortear() {
        if (ven.length < 3) return msg(el, 'Para sortear hacen falta al menos 3 números vendidos', 'bad');
        const m = ven.slice(); for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
        gan = m.slice(0, 3); msg(el, 'Se mezcló una copia de la lista (<code>Collections.shuffle</code>) y se tomaron las 3 primeras: no se pueden repetir números.' + (new Set(gan.map(g => g.c)).size < 3 ? ' <b>Ojo:</b> una misma persona ganó dos premios con números distintos.' : '')); draw();
      },
      row(i) { sel_ = i; const v = ven[i]; setv(el, 'rf-n', v.n); setv(el, 'rf-c', v.c); setv(el, 'rf-t', v.t); msg(el, ''); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Servicio técnico
  D.service = el => {
    const ord = [['Ana', 'Notebook Lenovo', 'no prende', 'Fuente quemada', 45000, 'ACEPTADO', true], ['Luis', 'TV Samsung 50"', 'sin imagen', 'Panel roto', 180000, 'RECHAZADO', false], ['Eva', 'Celular Moto G', 'pantalla rota', 'Cambio de módulo', 60000, 'PRESUPUESTADO', false], ['Juan', 'Impresora HP', 'atasca hojas', '', 0, 'INGRESADO', false]]
      .map((x, i) => ({ id: i + 1, c: x[0], e: x[1], f: x[2], d: x[3], p: x[4], s: x[5], pg: x[6] }));
    let shown = [], sel_ = -1;
    shell(el, 'Servicio técnico',
      '<fieldset class="ej-fs"><legend>Nuevo equipo</legend><div class="ej-row">' + inp('Cliente', 'sv-c', 8) + inp('Equipo', 'sv-e', 10) + inp('Falla', 'sv-f', 10) + btn('Registrar equipo', 'registrar') + '</div></fieldset>' +
      '<fieldset class="ej-fs"><legend>Orden elegida en la tabla</legend><div class="ej-row">' + inp('Diagnóstico', 'sv-d', 12) + inp('$', 'sv-p', 7) + btn('Cargar presupuesto', 'presupuesto') + btn('Aceptó', 'acepta') + btn('Rechazó', 'rechaza') + btn('Registrar pago', 'pagar') + '</div></fieldset>' +
      '<div class="ej-row">' + inp('Buscar', 'sv-b', 8) + sel('', 'sv-x', ['Todas', 'Pendientes de pago', 'Pagadas']) + btn('Listar', 'listar') + '</div>');
    onChange(el, 'sv-x', 'listar');
    const imp = o => (o.s === 'ACEPTADO' ? o.p : o.s === 'RECHAZADO' ? 10000 : 0);
    const draw = () => {
      const t = val(el, 'sv-b').toLowerCase(), x = $(el, '.sv-x').selectedIndex;
      shown = ord.filter(o => (o.c.toLowerCase().includes(t) || o.e.toLowerCase().includes(t)) && (x !== 1 || (imp(o) > 0 && !o.pg)) && (x !== 2 || o.pg));
      if (sel_ >= shown.length) sel_ = -1;
      const tot = shown.reduce((a, o) => a + imp(o), 0), cob = shown.filter(o => o.pg).reduce((a, o) => a + imp(o), 0);
      $(el, '.ej-dyn').innerHTML = table(['N.º', 'Cliente', 'Equipo', 'Diagnóstico', 'Presupuesto', 'Estado', 'A cobrar', 'Pagada'], shown.map(o => [o.id, o.c, o.e, o.d, o.p ? money(o.p) : '', { html: '<small>' + o.s + '</small>' }, imp(o) ? money(imp(o)) : '', o.pg ? 'Sí' : 'No']), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + shown.length + ' órdenes</b> · A cobrar: ' + money(tot) + ' · Cobrado: ' + money(cob) + ' · Pendiente: ' + money(tot - cob) + '</div>';
    };
    const elegida = () => { if (sel_ === -1) { msg(el, 'Elegí una orden de la tabla', 'bad'); return null; } return shown[sel_]; };
    bind(el, {
      registrar() { const c = val(el, 'sv-c'), e = val(el, 'sv-e'); if (!c) return msg(el, 'Falta el cliente', 'bad'); if (!e) return msg(el, 'Falta el equipo', 'bad'); const o = { id: ord.length + 1, c, e, f: val(el, 'sv-f'), d: '', p: 0, s: 'INGRESADO', pg: false }; ord.push(o); ['sv-c', 'sv-e', 'sv-f'].forEach(k => setv(el, k, '')); msg(el, 'Se registró la orden N.º ' + o.id); draw(); },
      presupuesto() { const o = elegida(); if (!o) return; if (o.s !== 'INGRESADO' && o.s !== 'PRESUPUESTADO') return msg(el, 'La orden ' + o.id + ' ya fue ' + o.s.toLowerCase() + ' por el cliente', 'bad'); const d = val(el, 'sv-d'), p = num(val(el, 'sv-p')); if (isNaN(p)) return msg(el, 'El presupuesto tiene que ser un número', 'bad'); if (!d) return msg(el, 'Falta el diagnóstico', 'bad'); if (p <= 0) return msg(el, 'El presupuesto tiene que ser positivo', 'bad'); Object.assign(o, { d, p, s: 'PRESUPUESTADO' }); setv(el, 'sv-d', ''); setv(el, 'sv-p', ''); msg(el, 'Orden ' + o.id + ': PRESUPUESTADO.'); draw(); },
      acepta() { this.resp(true); }, rechaza() { this.resp(false); },
      resp(a) { const o = elegida(); if (!o) return; if (o.s !== 'PRESUPUESTADO') return msg(el, 'La orden ' + o.id + ' no tiene un presupuesto pendiente de respuesta', 'bad'); o.s = a ? 'ACEPTADO' : 'RECHAZADO'; msg(el, 'Orden ' + o.id + ': ' + o.s + '. A cobrar: ' + money(imp(o)) + (a ? ' (el presupuesto).' : ' (el diagnóstico).')); draw(); },
      pagar() { const o = elegida(); if (!o) return; if (!imp(o)) return msg(el, 'La orden ' + o.id + ' todavía no tiene nada para cobrar', 'bad'); if (o.pg) return msg(el, 'La orden ' + o.id + ' ya está pagada', 'bad'); o.pg = true; msg(el, 'Pago registrado: ' + money(imp(o)) + '.'); draw(); },
      listar() { sel_ = -1; msg(el, ''); draw(); },
      row(i) { sel_ = i; draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Quincho
  D.quincho = el => {
    const h = hoy(), y = +h.slice(0, 4), m = h.slice(5, 7);
    const res = [[y + '-' + m + '-05', '3B', true], [y + '-' + m + '-12', '1A', false], [y + '-' + m + '-20', '5C', false], [masDias(h, 35), '1A', false]].map(x => ({ f: x[0], d: x[1], p: x[2] }));
    let sel_ = -1;
    shell(el, 'Quincho de la terraza', '<div class="ej-row">' + inp('Departamento', 'q-d', 4) + inp('Fecha (aaaa-mm-dd)', 'q-f', 9) + chk('Paga ahora', 'q-p') + btn('Reservar', 'reservar') + '</div>' +
      '<div class="ej-row">' + btn('Registrar pago de la elegida', 'pagar') + inp('Deuda del departamento', 'q-x', 4) + btn('Ver deuda', 'deuda') + '</div>');
    setv(el, 'q-f', h);
    const draw = () => {
      res.sort((a, b) => a.f.localeCompare(b.f));
      $(el, '.ej-dyn').innerHTML = table(['Fecha', 'Departamento', 'Importe', 'Estado'], res.map(r => [r.f, r.d, money(100000), { html: r.p ? '<b class="pos">Pagada</b>' : '<b class="neg">Impaga</b>' }]), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + res.length + ' reservas</b> · Impagas: ' + res.filter(r => !r.p).length + '</div>';
    };
    bind(el, {
      reservar() {
        const d = val(el, 'q-d').toUpperCase(), f = fecha(val(el, 'q-f'));
        if (!f) return msg(el, MAL_FECHA, 'bad');
        if (!d) return msg(el, 'Falta el departamento', 'bad');
        if (res.some(r => r.f === f)) return msg(el, 'El quincho ya está reservado el ' + f, 'bad');
        if (res.some(r => r.d === d && r.f.slice(0, 7) === f.slice(0, 7))) return msg(el, 'El departamento ' + d + ' ya alquiló el quincho en ' + (+f.slice(5, 7)) + '/' + f.slice(0, 4), 'bad');
        res.push({ f, d, p: $(el, '.q-p').checked }); setv(el, 'q-d', ''); $(el, '.q-p').checked = false; sel_ = -1; msg(el, 'Reservado el ' + f + ' para el ' + d + '.'); draw();
      },
      pagar() { if (sel_ === -1) return msg(el, 'Elegí una reserva de la tabla', 'bad'); const r = res[sel_]; if (r.p) return msg(el, 'La reserva del ' + r.f + ' ya está pagada', 'bad'); r.p = true; msg(el, 'Pago registrado.'); draw(); },
      deuda() { const d = val(el, 'q-x').toUpperCase(); if (!d) return msg(el, 'Escribí el departamento', 'bad'); const n = res.filter(r => r.d === d && !r.p).length; msg(el, 'El ' + esc(d) + ' debe <b>' + money(n * 100000) + '</b> (' + n + (n === 1 ? ' reserva impaga' : ' reservas impagas') + ' × $100.000).'); },
      row(i) { sel_ = i; draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Biblioteca
  D.biblioteca = el => {
    const h = hoy();
    const pr = [[30111222, 'L-101', masDias(h, -40), masDias(h, -30)], [30111222, 'L-205', masDias(h, -10), null], [30111222, 'L-310', masDias(h, -8), null], [30111222, 'L-412', masDias(h, -2), null], [28999111, 'L-101', masDias(h, -25), masDias(h, -12)], [28999111, 'L-777', masDias(h, -5), null]]
      .map(x => ({ dni: x[0], c: x[1], fp: x[2], fd: x[3] }));
    let shown = [], sel_ = -1;
    shell(el, 'Biblioteca', '<div class="ej-row">' + inp('DNI', 'b-d', 8) + inp('Ejemplar', 'b-c', 6) + inp('Fecha', 'b-f', 9) + btn('Prestar', 'prestar') + btn('Registrar devolución', 'devolver') + btn('Eliminar', 'eliminar') + '</div>' +
      '<div class="ej-row">' + sel('', 'b-l', ['Pendientes de devolución', 'Historial del alumno (DNI)', 'Historial del ejemplar (código)']) + btn('Listar', 'listar') + '</div>');
    setv(el, 'b-f', h); setv(el, 'b-d', '30111222');
    const draw = () => {
      const l = $(el, '.b-l').selectedIndex, dni = ent(val(el, 'b-d')), c = val(el, 'b-c').toUpperCase();
      shown = pr.filter(p => (l === 0 ? !p.fd : l === 1 ? p.dni === dni : p.c === c)).sort((a, b) => a.fp.localeCompare(b.fp));
      if (sel_ >= shown.length) sel_ = -1;
      $(el, '.ej-dyn').innerHTML = table(['DNI', 'Ejemplar', 'Préstamo', 'Devolución'], shown.map(p => [p.dni, p.c, p.fp, { html: p.fd ? esc(p.fd) : '<b class="neg">pendiente</b>' }]), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + shown.length + ' préstamos</b> · ' + $(el, '.b-l').value + '</div>';
    };
    const elegido = () => { if (sel_ === -1) { msg(el, 'Elegí un préstamo de la tabla', 'bad'); return null; } return shown[sel_]; };
    bind(el, {
      prestar() {
        const dni = ent(val(el, 'b-d')), c = val(el, 'b-c').toUpperCase(), f = fecha(val(el, 'b-f'));
        if (isNaN(dni)) return msg(el, 'El DNI tiene que ser un número', 'bad'); if (!f) return msg(el, MAL_FECHA, 'bad'); if (!c) return msg(el, 'Falta el código del ejemplar', 'bad');
        if (pr.some(p => !p.fd && p.c === c)) return msg(el, 'El ejemplar ' + c + ' está prestado y todavía no se devolvió', 'bad');
        const n = pr.filter(p => !p.fd && p.dni === dni).length;
        if (n >= 3) return msg(el, 'El alumno ' + dni + ' ya tiene 3 libros sin devolver', 'bad');
        pr.push({ dni, c, fp: f, fd: null }); setv(el, 'b-c', ''); sel_ = -1; msg(el, 'Préstamo registrado. El alumno tiene ' + (n + 1) + ' de 3 libros sin devolver.'); draw();
      },
      devolver() { const p = elegido(); if (!p) return; const f = fecha(val(el, 'b-f')); if (!f) return msg(el, MAL_FECHA, 'bad'); if (p.fd) return msg(el, 'Ese préstamo ya se devolvió el ' + p.fd, 'bad'); if (f < p.fp) return msg(el, 'La devolución no puede ser anterior al préstamo (' + p.fp + ')', 'bad'); p.fd = f; sel_ = -1; msg(el, 'Devolución registrada (<code>UPDATE … SET fechadevolucion</code>).'); draw(); },
      eliminar() { const p = elegido(); if (!p) return; pr.splice(pr.indexOf(p), 1); sel_ = -1; msg(el, 'Préstamo eliminado (en la ventana real, después de confirmar).'); draw(); },
      listar() { sel_ = -1; if ($(el, '.b-l').selectedIndex === 1 && isNaN(ent(val(el, 'b-d')))) return msg(el, 'Para ver el historial de un alumno, escribí su DNI', 'bad'); msg(el, ''); draw(); },
      row(i) { sel_ = i; draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Estacionamiento por hora
  D.estacionamientoHora = el => {
    const h = hoy(), H = []; for (let i = 0; i <= 23; i++) H.push(String(i));
    const es = [['AB123CD', h, 8, 11], ['AC456EF', h, 9, 9], ['AD789GH', h, 10, null], ['AE321JK', h, 12, null], ['AF654LM', masDias(h, -1), 15, 19]].map(x => ({ p: x[0], f: x[1], i: x[2], e: x[3] }));
    let modo = 'in';
    shell(el, 'Estacionamiento por hora', '<div class="ej-row">' + inp('Patente', 'eh-p', 8) + inp('Fecha', 'eh-f', 9) + sel('Hora', 'eh-h', H) + btn('Registrar ingreso', 'ingreso') + btn('Registrar salida', 'salida') + '</div>' +
      '<div class="ej-row">' + btn('Listar cobro del día', 'cobro') + btn('Listar autos in', 'adentro') + '</div>');
    setv(el, 'eh-f', h); $(el, '.eh-h').value = '13';
    const horas = x => (x.e === null ? 0 : Math.max(1, x.e - x.i));
    const draw = () => {
      const f = fecha(val(el, 'eh-f')) || h;
      const l = modo === 'in' ? es.filter(x => x.e === null) : es.filter(x => x.e !== null && x.f === f);
      $(el, '.ej-dyn').innerHTML = table(['Patente', 'Fecha', 'Ingreso', 'Egreso', 'Horas', 'Importe'], l.map(x => [x.p, x.f, x.i + ' h', x.e === null ? 'adentro' : x.e + ' h', horas(x), money(horas(x) * 1000)])) +
        '<div class="ej-label">' + (modo === 'in' ? '<b>' + l.length + ' autos adentro</b>' : '<b>Cobro del ' + f + ': ' + l.length + ' autos · Total: ' + money(l.reduce((a, x) => a + horas(x) * 1000, 0)) + '</b>') + '</div>';
    };
    const pat = () => val(el, 'eh-p').toUpperCase().replace(/\s/g, '');
    bind(el, {
      ingreso() { const p = pat(), f = fecha(val(el, 'eh-f')), hr = +$(el, '.eh-h').value; if (!f) return msg(el, MAL_FECHA, 'bad'); if (!p) return msg(el, 'Falta la patente', 'bad'); if (es.some(x => x.p === p && x.e === null)) return msg(el, 'El ' + p + ' ya está adentro', 'bad'); es.push({ p, f, i: hr, e: null }); setv(el, 'eh-p', ''); modo = 'in'; msg(el, 'Ingresó el ' + p + ' a las ' + hr + ' h.'); draw(); },
      salida() { const p = pat(), hr = +$(el, '.eh-h').value, x = es.find(y => y.p === p && y.e === null); if (!x) return msg(el, 'No hay ningún auto adentro con la patente ' + esc(p), 'bad'); if (hr < x.i) return msg(el, 'La salida no puede ser antes del ingreso (' + x.i + ' h)', 'bad'); x.e = hr; setv(el, 'eh-p', ''); modo = 'in'; msg(el, x.p + ': ' + horas(x) + ' h, cobrar <b>' + money(horas(x) * 1000) + '</b>' + (hr === x.i ? ' (entró y salió en la misma hora: se cobra 1).' : '.')); draw(); },
      cobro() { if (!fecha(val(el, 'eh-f'))) return msg(el, MAL_FECHA, 'bad'); modo = 'cobro'; msg(el, ''); draw(); },
      adentro() { modo = 'in'; msg(el, 'Si en la playa hay un auto que no figura en esta lista, entró sin registrarse.'); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Turnos médicos
  D.turnosMedicos = el => {
    const MED = ['Dra. Paz', 'Dr. Romero', 'Dra. Salas'], EST = ['RESERVADO', 'CANCELADO', 'PRESENTE', 'ATENDIDO'], HS = [];
    for (let m = 8 * 60; m <= 19 * 60 + 30; m += 30) HS.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00'));
    const h = hoy(), m1 = masDias(h, 1), m2 = masDias(h, 2);
    const tu = [[30111222, 'Ana Pérez', MED[0], m1, '09:00', 'RESERVADO'], [28999111, 'Luis Gómez', MED[0], m1, '09:30', 'RESERVADO'], [35444555, 'Sofía Ruiz', MED[1], m1, '09:00', 'RESERVADO'], [40123456, 'Juan Díaz', MED[0], m2, '10:00', 'CANCELADO'], [33222111, 'Eva Ríos', MED[2], m2, '11:30', 'RESERVADO']]
      .map(x => ({ dni: x[0], n: x[1], m: x[2], f: x[3], h: x[4], s: x[5] }));
    let shown = [], sel_ = -1;
    shell(el, 'Turnos médicos', '<div class="ej-row">' + inp('DNI', 'tm-d', 8) + inp('Paciente', 'tm-n', 10) + sel('', 'tm-m', MED) + inp('Fecha', 'tm-f', 9) + sel('', 'tm-h', HS) + btn('Sacar turno', 'sacar') + '</div>' +
      '<div class="ej-row">' + inp('Día (vacío = todos)', 'tm-xf', 9) + sel('', 'tm-xm', ['Todos'].concat(MED)) + btn('Listar', 'listar') + sel('Turno elegido:', 'tm-s', EST) + btn('Cambiar estado', 'estado') + '</div>');
    setv(el, 'tm-f', m1); onChange(el, 'tm-xm', 'listar');
    const choca = t => tu.find(x => x !== t && x.s !== 'CANCELADO' && x.m === t.m && x.f === t.f && x.h === t.h);
    const draw = () => {
      const f = val(el, 'tm-xf'), m = $(el, '.tm-xm').selectedIndex ? $(el, '.tm-xm').value : null;
      shown = tu.filter(t => (!f || t.f === f) && (!m || t.m === m)).sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h));
      if (sel_ >= shown.length) sel_ = -1;
      $(el, '.ej-dyn').innerHTML = table(['Fecha', 'Hora', 'Médico', 'DNI', 'Paciente', 'Estado'], shown.map(t => [t.f, t.h, t.m, t.dni, t.n, { html: '<small class="' + (t.s === 'CANCELADO' ? 'neg' : t.s === 'ATENDIDO' ? 'pos' : '') + '">' + t.s + '</small>' }]), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + shown.length + ' turnos</b>' + (f ? ' · día ' + esc(f) : '') + (m ? ' · ' + esc(m) : '') + '</div>';
    };
    bind(el, {
      sacar() {
        const dni = ent(val(el, 'tm-d')), n = val(el, 'tm-n'), f = fecha(val(el, 'tm-f'));
        if (isNaN(dni)) return msg(el, 'El DNI tiene que ser un número', 'bad'); if (!f) return msg(el, MAL_FECHA, 'bad');
        if (dni < 1000000 || dni > 99999999) return msg(el, 'El DNI tiene que tener 7 u 8 dígitos', 'bad'); if (!n) return msg(el, 'Falta el nombre del paciente', 'bad');
        if (f < h) return msg(el, 'No se pueden dar turnos en fechas pasadas', 'bad');
        const t = { dni, n, m: $(el, '.tm-m').value, f, h: $(el, '.tm-h').value, s: 'RESERVADO' };
        if (choca(t)) return msg(el, t.m + ' ya tiene un turno el ' + f + ' a las ' + t.h, 'bad');
        tu.push(t); setv(el, 'tm-d', ''); setv(el, 'tm-n', ''); sel_ = -1; msg(el, 'Turno grabado.'); draw();
      },
      estado() {
        if (sel_ === -1) return msg(el, 'Elegí un turno de la tabla', 'bad');
        const t = shown[sel_], s = $(el, '.tm-s').value;
        if (t.s === 'CANCELADO' && s !== 'CANCELADO' && choca(t)) return msg(el, t.m + ' ya tiene otro turno el ' + t.f + ' a las ' + t.h + ': no se puede reactivar', 'bad');
        t.s = s; msg(el, 'Estado: ' + s + (s === 'CANCELADO' ? '. El horario queda libre para otro paciente.' : '.')); draw();
      },
      listar() { if (val(el, 'tm-xf') && !fecha(val(el, 'tm-xf'))) return msg(el, 'La fecha del filtro va como aaaa-mm-dd', 'bad'); sel_ = -1; msg(el, ''); draw(); },
      row(i) { sel_ = i; draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Inmuebles
  D.inmuebles = el => {
    const TIP = ['Casa', 'Departamento', 'PH', 'Terreno', 'Local'], OPE = ['Venta', 'Alquiler'], ZON = ['San Miguel de Tucumán', 'Yerba Buena', 'Tafí Viejo', 'Banda del Río Salí'];
    const inm = [['Departamento', 'Alquiler', ZON[0], 'Muñecas 450', 2, 750000], ['Departamento', 'Alquiler', ZON[1], 'Aconquija 1200', 2, 800000], ['Departamento', 'Alquiler', ZON[0], 'Laprida 80', 2, 900000], ['Departamento', 'Alquiler', ZON[0], 'Mate de Luna 2100', 3, 600000],
      ['Departamento', 'Venta', ZON[0], 'Córdoba 700', 2, 70000000], ['Casa', 'Venta', ZON[1], 'Perú 300', 3, 140000000], ['Casa', 'Venta', ZON[1], 'Solano Vera 900', 4, 150000000], ['Casa', 'Venta', ZON[1], 'Aconquija 3100', 4, 180000000],
      ['Casa', 'Venta', ZON[0], 'Avellaneda 50', 3, 90000000], ['Casa', 'Alquiler', ZON[1], 'Las Rosas 15', 3, 1200000], ['Terreno', 'Venta', ZON[2], 'Ruta 315 km 4', 0, 25000000]].map(x => ({ t: x[0], o: x[1], z: x[2], d: x[3], dr: x[4], p: x[5] }));
    let shown = inm.slice(), det = 'todos los inmuebles';
    const C = ['Cualquiera'];
    shell(el, 'Inmobiliaria',
      '<fieldset class="ej-fs"><legend>Buscar (lo que quede en Cualquiera o vacío no filtra)</legend><div class="ej-row">' + sel('', 'im-t', C.concat(TIP)) + sel('', 'im-o', C.concat(OPE)) + sel('', 'im-z', C.concat(ZON)) + sel('Dorm.', 'im-d', C.concat(['0', '1', '2', '3', '4', '5'])) + inp('Hasta $', 'im-p', 9) + btn('Buscar', 'buscar') + btn('Ver todos', 'todos') + '</div>' +
      '<div class="ej-row">' + btn('Ejemplo 1 del enunciado', 'ej1') + btn('Ejemplo 2 del enunciado', 'ej2') + '</div></fieldset>' +
      '<fieldset class="ej-fs"><legend>Nuevo inmueble</legend><div class="ej-row">' + sel('', 'in-t', TIP) + sel('', 'in-o', OPE) + sel('', 'in-z', ZON) + inp('Dirección', 'in-a', 10) + inp('Dorm.', 'in-d', 2) + inp('Precio', 'in-p', 9) + btn('Registrar', 'registrar') + '</div></fieldset>');
    const draw = () => {
      $(el, '.ej-dyn').innerHTML = table(['Tipo', 'Operación', 'Zona', 'Dirección', 'Dorm.', 'Precio'], shown.map(i => [i.t, i.o, i.z, i.d, i.dr, money(i.p)])) +
        '<div class="ej-label"><b>' + shown.length + ' resultados</b> (' + esc(det) + ')</div>';
    };
    const pick = c => ($(el, '.' + c).selectedIndex ? $(el, '.' + c).value : null);
    bind(el, {
      buscar() {
        const t = pick('im-t'), o = pick('im-o'), z = pick('im-z'), dr = pick('im-d'), pt = val(el, 'im-p'), p = pt ? num(pt) : 0;
        if (isNaN(p)) return msg(el, 'El precio máximo tiene que ser un número', 'bad');
        shown = inm.filter(i => (!t || i.t === t) && (!o || i.o === o) && (!z || i.z === z) && (dr === null || i.dr === +dr) && (!p || i.p <= p)).sort((a, b) => a.p - b.p);
        const w = [t && "tipo = '" + t + "'", o && "operacion = '" + o + "'", z && "zona = '" + z + "'", dr !== null && 'dormitorios = ' + dr, p && 'precio <= ' + p].filter(Boolean);
        det = w.length + ' criterios';
        msg(el, 'En la resolución 2 se ejecutaría: <code>SELECT * FROM inmuebles WHERE 1 = 1' + w.map(x => ' AND ' + esc(x)).join('') + ' ORDER BY precio</code> (con <code>?</code> en lugar de los valores).'); draw();
      },
      todos() { shown = inm.slice(); det = 'todos los inmuebles'; msg(el, ''); draw(); },
      ej1() { $(el, '.im-t').value = 'Departamento'; $(el, '.im-o').value = 'Alquiler'; $(el, '.im-z').value = 'Cualquiera'; $(el, '.im-d').value = '2'; setv(el, 'im-p', '800000'); this.buscar(); },
      ej2() { $(el, '.im-t').value = 'Casa'; $(el, '.im-o').value = 'Venta'; $(el, '.im-z').value = 'Yerba Buena'; $(el, '.im-d').value = 'Cualquiera'; setv(el, 'im-p', '150000000'); this.buscar(); },
      registrar() {
        const d = val(el, 'in-a'), dr = ent(val(el, 'in-d')), p = num(val(el, 'in-p'));
        if (isNaN(dr) || isNaN(p)) return msg(el, 'Dormitorios y precio tienen que ser números', 'bad'); if (!d) return msg(el, 'Falta la dirección', 'bad');
        if (dr < 0) return msg(el, 'Los dormitorios no pueden ser negativos', 'bad'); if (p <= 0) return msg(el, 'El precio tiene que ser positivo', 'bad');
        inm.push({ t: $(el, '.in-t').value, o: $(el, '.in-o').value, z: $(el, '.in-z').value, d, dr, p }); ['in-a', 'in-d', 'in-p'].forEach(c => setv(el, c, ''));
        shown = inm.slice(); det = 'todos los inmuebles'; msg(el, 'Inmueble registrado.'); draw();
      }
    });
    draw();
  };

  // ------------------------------------------------------------ Turnero
  D.turnero = el => {
    let tu = [], id = 0;
    const ahora = () => new Date().toTimeString().slice(0, 8);
    shell(el, 'Turnero: carga', '<div class="ej-row">' + inp('DNI', 'tn-d', 9) + inp('Nombre', 'tn-n', 12) + btn('Grabar turno', 'grabar') + btn('Cargar el ejemplo (Juan, Pedro, Luis)', 'ejemplo') + '</div>');
    const draw = () => {
      const cola = tu.filter(t => !t.a);
      $(el, '.ej-dyn').innerHTML = '<div class="jframe ej-frame ej-tv"><div class="jf-bar"><span class="jf-ico" aria-hidden="true">📺</span><span>Turnero: pantalla</span><span class="jf-ctl" aria-hidden="true">–&nbsp;▢&nbsp;✕</span></div><div class="jf-body col">' +
        '<div class="tv-actual"><small>Turno actual</small><strong>' + (cola.length ? esc(cola[0].n) : '—') + '</strong></div>' +
        table(['Siguientes'], cola.slice(1).map(t => [t.n])) +
        '<button type="button" class="jf-btn tv-sig" data-act="siguiente">SIGUIENTE</button></div></div>' +
        '<p class="muted" style="margin:6px 0 0;font-size:.8rem">Tabla <code>turnos</code>: ' + (tu.length ? tu.map(t => esc(t.n) + ' (' + t.h + ', ' + (t.a ? 'atendido' : 'en cola') + ')').join(' · ') : 'vacía') + '</p>';
    };
    const grabar = (dni, n) => {
      if (isNaN(dni)) return msg(el, 'El DNI tiene que ser un número', 'bad');
      if (!n) return msg(el, 'Falta el nombre', 'bad');
      if (tu.some(t => !t.a && t.dni === dni)) return msg(el, n + ' ya está en la cola', 'bad');
      tu.push({ id: ++id, dni, n, h: ahora(), a: false }); msg(el, 'Turno grabado: ' + esc(n) + ' (' + tu[tu.length - 1].h + '). El monitor se actualiza.'); return true;
    };
    bind(el, {
      grabar() { if (grabar(ent(val(el, 'tn-d')), val(el, 'tn-n')) === true) { setv(el, 'tn-d', ''); setv(el, 'tn-n', ''); } draw(); },
      ejemplo() { tu = []; id = 0; grabar(20111222, 'Juan'); grabar(30222333, 'Pedro'); grabar(40333444, 'Luis'); msg(el, 'Llegaron Juan, Pedro y Luis, en ese orden.'); draw(); },
      siguiente() { const c = tu.filter(t => !t.a); if (!c.length) return msg(el, 'No hay nadie esperando', 'bad'); c[0].a = true; msg(el, c[0].n + ' quedó atendido (<code>UPDATE turnos SET atendido = TRUE</code>).'); draw(); }
    });
    draw();
  };

  // ------------------------------------------------------------ Empanadas
  D.empanadas = el => {
    const h = hoy();
    const precio = n => Math.floor(n / 12) * 10000 + (n % 12) * 1000;
    const calc = p => { const s = precio(p.ca) + precio(p.po), e = s > 20000 ? 0 : 2000; return { s, e, t: s + e }; };
    let id = 0;
    const ped = [['Ana', h, 30, 6], ['Luis', h, 12, 0], ['Eva', h, 6, 6], ['Juan', masDias(h, -1), 24, 0]].map(x => ({ id: ++id, c: x[0], f: x[1], ca: x[2], po: x[3] }));
    let shown = [], sel_ = -1, filtro = h;
    shell(el, 'Venta de empanadas', '<div class="ej-row">' + inp('Cliente', 'em-c', 10) + inp('Fecha', 'em-f', 9) + inp('Carne', 'em-ca', 3) + inp('Pollo', 'em-po', 3) + btn('Agregar', 'agregar') + btn('Modificar', 'modificar') + btn('Eliminar', 'eliminar') + '</div>' +
      '<div class="ej-row">' + inp('Fecha', 'em-x', 9) + btn('Listar el día', 'dia') + btn('Ver todos', 'todos') + '</div>');
    setv(el, 'em-f', h); setv(el, 'em-x', h);
    const draw = () => {
      shown = ped.filter(p => !filtro || p.f === filtro);
      if (sel_ >= shown.length) sel_ = -1;
      $(el, '.ej-dyn').innerHTML = table(['N.º', 'Fecha', 'Cliente', 'Carne', 'Pollo', 'Empanadas', 'Envío', 'Total'], shown.map(p => { const k = calc(p); return [p.id, p.f, p.c, p.ca, p.po, money(k.s), k.e ? money(k.e) : { html: '<small class="pos">gratis</small>' }, money(k.t)]; }), { pick: true, sel: sel_ }) +
        '<div class="ej-label"><b>' + shown.length + ' pedidos · ' + (filtro ? 'Ventas del ' + filtro : 'Total') + ': ' + money(shown.reduce((a, p) => a + calc(p).t, 0)) + '</b></div>';
    };
    const leer = () => {
      const c = val(el, 'em-c'), f = fecha(val(el, 'em-f')), ca = val(el, 'em-ca') === '' ? 0 : ent(val(el, 'em-ca')), po = val(el, 'em-po') === '' ? 0 : ent(val(el, 'em-po'));
      if (isNaN(ca) || isNaN(po)) { msg(el, 'Las cantidades tienen que ser números enteros', 'bad'); return null; }
      if (!f) { msg(el, MAL_FECHA, 'bad'); return null; }
      if (!c) { msg(el, 'Falta el cliente', 'bad'); return null; }
      if (ca < 0 || po < 0) { msg(el, 'Las cantidades no pueden ser negativas', 'bad'); return null; }
      if (ca + po === 0) { msg(el, 'El pedido tiene que tener al menos una empanada', 'bad'); return null; }
      return { c, f, ca, po };
    };
    const detalle = p => { const k = calc(p), d = n => Math.floor(n / 12) + ' doc. + ' + (n % 12) + ' sueltas = ' + money(precio(n)); return 'Carne: ' + d(p.ca) + ' · Pollo: ' + d(p.po) + ' · Empanadas ' + money(k.s) + (k.e ? ' + envío ' + money(k.e) : ' (más de $20.000: envío gratis)') + ' → <b>' + money(k.t) + '</b>'; };
    const limpiar = () => { ['em-c', 'em-ca', 'em-po'].forEach(c => setv(el, c, '')); sel_ = -1; };
    bind(el, {
      agregar() { const p = leer(); if (!p) return; p.id = ++id; ped.push(p); limpiar(); msg(el, 'Pedido N.º ' + p.id + '. ' + detalle(p)); draw(); },
      modificar() { if (sel_ === -1) return msg(el, 'Elegí un pedido de la tabla', 'bad'); const p = leer(); if (!p) return; const o = shown[sel_]; Object.assign(o, p); limpiar(); msg(el, 'Pedido N.º ' + o.id + ' modificado. ' + detalle(o)); draw(); },
      eliminar() { if (sel_ === -1) return msg(el, 'Elegí un pedido de la tabla', 'bad'); const o = shown[sel_]; ped.splice(ped.indexOf(o), 1); limpiar(); msg(el, 'Se eliminó el pedido de ' + esc(o.c) + ' (en la ventana real, después de confirmar).'); draw(); },
      dia() { const f = fecha(val(el, 'em-x')); if (!f) return msg(el, MAL_FECHA, 'bad'); filtro = f; sel_ = -1; msg(el, ''); draw(); },
      todos() { filtro = null; sel_ = -1; msg(el, ''); draw(); },
      row(i) { sel_ = i; const p = shown[i]; setv(el, 'em-c', p.c); setv(el, 'em-f', p.f); setv(el, 'em-ca', p.ca); setv(el, 'em-po', p.po); msg(el, detalle(p)); draw(); }
    });
    draw();
  };

  window.EJ_DEMOS = D;
  LABS.ejdemo = {
    hidden: true, title: 'Ventana del ejercicio', sec: 'objetos', desc: '',
    mount(el, arg) { if (D[arg]) D[arg](el); }
  };
})();
