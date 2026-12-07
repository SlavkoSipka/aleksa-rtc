/* Christmas Sports Agency — ponašanje stranice.
   Tekstovi poruka se čitaju iz data-* atributa forme, pa je ovaj fajl isti za SR i EN. */
(function () {
  'use strict';

  var zaglavlje = document.querySelector('.zaglavlje');
  var uvod = document.querySelector('.uvod');
  var kontakt = document.getElementById('kontakt');
  var traka = document.querySelector('.traka-mob');

  /* 1. Zaglavlje dobija pozadinu posle malo skrola */
  function naSkrol() {
    zaglavlje.classList.toggle('je-skrolovano', window.scrollY > 24);
  }
  naSkrol();
  window.addEventListener('scroll', naSkrol, { passive: true });

  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('[data-otkrij]').forEach(function (el) { el.classList.add('otkriveno'); });
    return poveziFormu();
  }

  /* 2. Otkrivanje elemenata pri skrolu */
  var otkrivac = new IntersectionObserver(function (unosi) {
    unosi.forEach(function (u) {
      if (u.isIntersecting) {
        u.target.classList.add('otkriveno');
        otkrivac.unobserve(u.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-otkrij]').forEach(function (el) { otkrivac.observe(el); });

  /* 3. Aktivni korak u procesu (onaj na sredini ekrana) */
  var koraci = document.querySelectorAll('.korak');
  var posmatracKoraka = new IntersectionObserver(function (unosi) {
    unosi.forEach(function (u) {
      if (u.isIntersecting) {
        koraci.forEach(function (k) { k.classList.toggle('aktivan', k === u.target); });
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  koraci.forEach(function (k) { posmatracKoraka.observe(k); });

  /* 4. Mobilna traka: vidi se kad hero ode, krije se kad je kontakt na ekranu */
  if (traka && uvod && kontakt) {
    var heroVidljiv = true, kontaktVidljiv = false;
    var azuriraj = function () { traka.classList.toggle('vidljiva', !heroVidljiv && !kontaktVidljiv); };
    new IntersectionObserver(function (u) { heroVidljiv = u[0].isIntersecting; azuriraj(); },
      { rootMargin: '0px 0px -60% 0px' }).observe(uvod);
    new IntersectionObserver(function (u) { kontaktVidljiv = u[0].isIntersecting; azuriraj(); })
      .observe(kontakt);
  }

  poveziFormu();

  /* 5. Forma */
  function poveziFormu() {
    var forma = document.querySelector('.forma');
    if (!forma) return;
    var izbor = forma.querySelector('#program');

    // Klik na "Ovo je za mene" kod usluge unapred bira program
    document.querySelectorAll('[data-program]').forEach(function (link) {
      link.addEventListener('click', function () {
        var opcija = izbor && izbor.querySelector('option[data-kljuc="' + link.dataset.program + '"]');
        if (opcija) izbor.value = opcija.value;
      });
    });

    forma.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!forma.reportValidity()) return;

      var dugme = forma.querySelector('button[type="submit"]');
      var podaci = new FormData(forma);

      // Ako se otvara lokalno (file://), odmah ide preko emaila
      if (location.protocol === 'file:') return prekoEmaila(podaci);

      dugme.disabled = true;
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(podaci).toString()
      })
        .then(function (odg) {
          if (!odg.ok) throw new Error(odg.status);
          uspeh();
        })
        .catch(function () { prekoEmaila(podaci); })
        .finally(function () { dugme.disabled = false; });
    });

    function uspeh() {
      forma.classList.add('poslato');
      var poruka = forma.querySelector('.forma__uspeh');
      poruka.hidden = false;
      poruka.focus();
    }

    // Rezerva ako hosting ne prima forme: otvara email sa popunjenim podacima
    function prekoEmaila(podaci) {
      var redovi = [];
      forma.querySelectorAll('input:not([type=hidden]):not([name=bot-polje]), select, textarea').forEach(function (polje) {
        if (polje.type === 'radio' && !polje.checked) return;
        var vrednost = (podaci.get(polje.name) || '').toString().trim();
        if (!vrednost) return;
        var natpis = polje.type === 'radio'
          ? forma.querySelector('legend').textContent
          : (forma.querySelector('label[for="' + polje.id + '"]') || {}).firstChild;
        natpis = natpis ? (natpis.textContent || natpis).toString().trim() : polje.name;
        redovi.push(natpis + ': ' + vrednost);
      });
      var adresa = forma.dataset.email;
      var naslov = forma.dataset.naslovEmaila;
      location.href = 'mailto:' + adresa +
        '?subject=' + encodeURIComponent(naslov) +
        '&body=' + encodeURIComponent(redovi.join('\n'));
      var napomena = forma.querySelector('.forma__napomena');
      if (napomena && forma.dataset.porukaEmail) napomena.textContent = forma.dataset.porukaEmail;
    }
  }
})();
