// No celular cada célula mostra o nome da coluna (tabelas viram cartões)
(function () {
  function rotular() {
    document.querySelectorAll('.data-table').forEach(function (t) {
      var th = [].map.call(t.querySelectorAll('thead th'), function (x) { return x.textContent.trim(); });
      t.querySelectorAll('tbody tr').forEach(function (tr) {
        [].forEach.call(tr.children, function (td, i) { if (!td.colSpan || td.colSpan === 1) if (th[i]) td.setAttribute('data-label', th[i]); });
      });
    });
  }
  new MutationObserver(rotular).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', rotular);
})();
