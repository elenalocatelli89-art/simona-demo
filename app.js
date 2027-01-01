// Percorso: comparsa scorrendo, pulsante fisso, richiesta di contatto.
(function () {
  // 1. Comparsa dolce degli elementi quando entrano nello schermo
  var els = document.querySelectorAll('.rivela');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (v.isIntersecting) { v.target.classList.add('vista'); io.unobserve(v.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('vista'); });
  }

  // 2. Pulsante fisso in basso, sul telefono, dopo l'apertura
  var fisso = document.querySelector('.btn-fisso');
  var contatto = document.getElementById('contatto');
  function aggiornaFisso() {
    var sotto = window.scrollY > window.innerHeight * 0.7;
    var r = contatto.getBoundingClientRect();
    var inVista = r.top < window.innerHeight && r.bottom > 0;
    fisso.classList.toggle('visibile', sotto && !inVista);
  }
  window.addEventListener('scroll', aggiornaFisso, { passive: true });
  aggiornaFisso();

  // 3. Richiesta di contatto: prepara il messaggio nell'app di posta di chi scrive
  var modulo = document.querySelector('.modulo');
  var fatto = document.querySelector('.fatto');
  modulo.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = new FormData(modulo);
    var bottone = modulo.querySelector('button[type=submit]');
    var invio = modulo.dataset.invio;
    function mostraFatto(posta, errore) {
      fatto.querySelector('.fatto-posta').hidden = !posta;
      fatto.querySelector('.fatto-errore').hidden = !errore;
      modulo.hidden = true;
      fatto.hidden = false;
      fatto.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Invio al foglio Google: la risposta non si può leggere (no-cors), basta che la richiesta parta
    if (invio) {
      var dati = new URLSearchParams();
      ['nome', 'tel', 'modo', 'quando', 'consenso', 'sito'].forEach(function (k) { dati.append(k, d.get(k) || ''); });
      dati.append('motivi', d.getAll('motivo').join(', '));
      // L'apostrofo dice al foglio che il telefono è un testo: così non perde lo zero iniziale
      dati.set('tel', "'" + (d.get('tel') || ''));
      bottone.disabled = true;
      fetch(invio, { method: 'POST', mode: 'no-cors', body: dati })
        .then(function () {
          modulo.reset();
          document.querySelectorAll('.area-conta').forEach(function (c) { c.hidden = true; });
          mostraFatto(false, false);
        })
        .catch(function () { mostraFatto(false, true); })
        .then(function () { bottone.disabled = false; });
      return;
    }

    // Senza foglio: mail già scritta nell'app di posta di chi scrive
    var righe = [
      'Ciao Simona, vorrei un incontro.', '',
      'Nome: ' + d.get('nome'),
      'Telefono: ' + d.get('tel'),
      'Per: ' + (d.getAll('motivo').join(', ') || 'da definire'),
      'Dove preferisco: ' + (d.get('modo') || 'da definire'),
      'Quando richiamarmi: ' + (d.get('quando') || 'quando vuoi'),
      '', 'Ho letto l\'informativa privacy e acconsento al trattamento dei miei dati.'
    ];
    var link = document.createElement('a');
    link.href = 'mailto:' + modulo.dataset.email +
      '?subject=' + encodeURIComponent('Richiesta di incontro dal sito') +
      '&body=' + encodeURIComponent(righe.join('\r\n'));
    document.body.appendChild(link);
    link.click();
    link.remove();
    mostraFatto(true, false);
  });
  document.querySelector('.indietro').addEventListener('click', function () { fatto.hidden = true; modulo.hidden = false; });

  // 4. Bio: aperta scorre intera, il "Chiudi" sta in fondo
  var storia = document.querySelector('.storia');
  storia.querySelector('.storia-chiudi').addEventListener('click', function () {
    storia.open = false;
    document.querySelector('.chi-testo').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();

// 5. Recensioni: filtro bambini / adulti, frecce, testo intero in una finestra
(function () {
  var sez = document.querySelector('.recensioni');
  if (!sez) return;
  var fila = sez.querySelector('.rec-fila');
  var biglietti = sez.querySelectorAll('.biglietto');
  var filtri = sez.querySelectorAll('.rec-filtro');
  filtri.forEach(function (f) {
    f.addEventListener('click', function () {
      filtri.forEach(function (x) { x.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
      var per = f.dataset.per, n = 0;
      biglietti.forEach(function (b) {
        var si = !per || b.dataset.per === per;
        b.hidden = !si;
        if (si) b.style.setProperty('--i', n++);
      });
      // i biglietti rimasti ondeggiano di nuovo
      fila.classList.remove('vista'); void fila.offsetWidth; fila.classList.add('vista');
      fila.scrollTo({ left: 0, behavior: 'smooth' });
    });
  });
  sez.querySelectorAll('.rec-frecce .freccia').forEach(function (b) {
    b.addEventListener('click', function () {
      var passo = (biglietti[0].offsetWidth + 22) * (window.innerWidth > 1000 ? 2 : 1);
      fila.scrollBy({ left: passo * Number(b.dataset.vai), behavior: 'smooth' });
    });
  });
  var dlg = sez.querySelector('.rec-dialogo');
  sez.querySelectorAll('.rec-leggi').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var b = btn.closest('.biglietto');
      dlg.querySelector('.rec-d-tema').textContent = b.querySelector('small').textContent;
      dlg.querySelector('.rec-d-testo').innerHTML = b.querySelector('.rec-tutta').innerHTML;
      dlg.querySelector('.rec-d-nome').textContent = b.querySelector('.biglietto-piede b').textContent;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
  });
  dlg.querySelector('.rec-chiudi').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (ev) { // tocco fuori dalla finestra
    var r = dlg.getBoundingClientRect();
    if (ev.target === dlg && (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)) dlg.close();
  });
})();

// 6. Contatto: si sceglie l'area (gravidanza, bambini, adulti) e compaiono le sue voci.
//    Le voci scelte restano anche cambiando area; sul riquadro dell'area si vede quante sono.
(function () {
  var aree = document.querySelectorAll('.area');
  if (!aree.length) return;
  var nota = document.querySelector('.aree-nota');
  aree.forEach(function (a) {
    a.addEventListener('click', function () {
      aree.forEach(function (x) {
        var si = x === a;
        x.setAttribute('aria-selected', si ? 'true' : 'false');
        document.getElementById(x.getAttribute('aria-controls')).hidden = !si;
      });
      nota.textContent = 'Puoi sceglierne più di una, anche in aree diverse.';
    });
  });
  document.querySelectorAll('.voci').forEach(function (pannello) {
    pannello.addEventListener('change', function () {
      var n = pannello.querySelectorAll('input:checked').length;
      var conta = document.getElementById(pannello.getAttribute('aria-labelledby')).querySelector('.area-conta');
      conta.textContent = n; conta.hidden = !n;
    });
  });
})();

// 7. Eventi con una data: il giorno dopo l'evento la riga sparisce da sola
document.querySelectorAll('.riga[data-fino]').forEach(function (r) {
  if (new Date() > new Date(r.dataset.fino + 'T23:59:59')) r.remove();
});

// 8. Locandina di un evento: si apre sopra la pagina; senza finestre (browser vecchi) si apre l'immagine
document.querySelectorAll('.riga[data-locandina]').forEach(function (r) {
  var dlg = document.getElementById(r.dataset.locandina);
  if (!dlg || !dlg.showModal) return;
  r.addEventListener('click', function (ev) { ev.preventDefault(); dlg.showModal(); dlg.scrollTop = 0; });
  dlg.querySelector('.rec-chiudi').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); }); // tocco fuori
});
