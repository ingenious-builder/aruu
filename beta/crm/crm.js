// /aruu/crm/?b=<slug> → /aruu/?crm=<slug> (кабинет откроет «мою CRM» после входа). Чужое в адресе не переносим.
(function () {
  var b = (new URLSearchParams(location.search).get('b') || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(b)) b = '1';
  location.replace('../?crm=' + encodeURIComponent(b));
})();
