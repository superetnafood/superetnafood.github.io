/* Banner dei cookie iubenda. Google Analytics e il pixel di Meta partono solo dopo il consenso:
   se iubenda non si carica (per esempio oltre il limite di visite del piano gratuito) restano spenti. */
(function () {
  if (window.SEFiubenda) return;
  window.SEFiubenda = true;
  var scelte = null, partiti = {};
  function cancella(nomi) {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!nomi.test(n)) return;
      ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }
  /* Google Consent Mode v2: tutto negato in partenza, poi aggiornato con la scelta del visitatore. */
  window.dataLayer = window.dataLayer || [];
  function consenso() { window.dataLayer.push(arguments); }
  consenso('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
  function applica() {
    var f = window.SEFconsenso || {};
    if (!scelte) return;
    var ann = scelte['5'] ? 'granted' : 'denied';
    consenso('consent', 'update', { ad_storage: ann, ad_user_data: ann, ad_personalization: ann, analytics_storage: scelte['4'] ? 'granted' : 'denied' });
    if ((partiti.misura && !scelte['4']) || (partiti.annunci && !scelte['5'])) {
      if (!scelte['4']) cancella(/^_ga/);
      if (!scelte['5']) cancella(/^_fb/);
      location.reload();
      return;
    }
    if (scelte['4'] && f.misura && !partiti.misura) { partiti.misura = true; f.misura(); }
    if (scelte['5'] && f.annunci && !partiti.annunci) { partiti.annunci = true; f.annunci(); }
  }
  window.SEFapplicaConsenso = applica;
  try { localStorage.removeItem('sef-consenso-2'); localStorage.removeItem('sef-consenso-analytics'); } catch (e) {}
  window._iub = window._iub || [];
  _iub.csConfiguration = {
    siteId: 4816947, cookiePolicyId: 64645088, lang: 'it',
    storage: { useSiteId: true }, perPurposeConsent: true, purposes: '1,4,5',
    floatingPreferencesButtonDisplay: false,
    banner: { acceptButtonDisplay: true, rejectButtonDisplay: true, customizeButtonDisplay: true, closeButtonDisplay: false, explicitWithdrawal: true, position: 'float-bottom-center' },
    callback: { onPreferenceExpressed: function (p) { if (p && p.purposes) { scelte = p.purposes; applica(); } } }
  };
  function carica(u, poi) {
    var s = document.createElement('script');
    s.src = u; s.async = true; s.charset = 'UTF-8';
    if (poi) s.onload = poi;
    document.head.appendChild(s);
  }
  carica('https://cs.iubenda.com/sync/4816947.js', function () { carica('https://cdn.iubenda.com/cs/iubenda_cs.js'); });
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('.preferenze-cookie') : null;
    if (!a) return;
    ev.preventDefault();
    try { _iub.cs.api.openPreferences(); } catch (e) { location.href = 'https://www.iubenda.com/privacy-policy/64645088/cookie-policy'; }
  });
})();
