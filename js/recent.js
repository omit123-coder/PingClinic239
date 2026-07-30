/* Client-side "History" — no accounts, so each browser remembers its own
   case links (id + access token) in localStorage. The emailed report link
   always works from any device regardless of what's cached here.
   Cached fields (status/primaryCause/severity) are refreshed whenever
   report.js loads a case; this file just renders whatever is cached. */
(function () {
  var KEY = 'pingclinic_cases';
  var MAX = 20;

  function getRefs() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveRefs(refs) {
    try {
      localStorage.setItem(KEY, JSON.stringify(refs.slice(0, MAX)));
    } catch (e) { /* storage unavailable, ignore */ }
  }

  function addOrUpdateCase(ref) {
    var refs = getRefs().filter(function (r) { return r.id !== ref.id; });
    refs.unshift(Object.assign({ createdAt: new Date().toISOString() }, ref));
    saveRefs(refs);
  }

  function updateCaseFields(id, fields) {
    var refs = getRefs();
    var idx = refs.findIndex(function (r) { return r.id === id; });
    if (idx === -1) return;
    refs[idx] = Object.assign({}, refs[idx], fields);
    saveRefs(refs);
  }

  var SEVERITY_TAG_CLASS = { Low: 'tag-severity-low', Medium: 'tag-severity-medium', High: 'tag-severity-high' };
  function severityTagClass(severity) {
    return SEVERITY_TAG_CLASS[severity] || 'tag-outline';
  }

  function statusLabel(ref) {
    if (ref.status === 'delivered') return 'Diagnosed: ' + (ref.primaryCause || '—');
    if (ref.status === 'paid' || ref.status === 'in_review') return 'Reviewing your case';
    return 'Awaiting payment';
  }

  function caseCardHTML(ref) {
    var date = ref.createdAt ? new Date(ref.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
    return (
      '<a class="card blueprint row-between" href="report.html?case=' + encodeURIComponent(ref.id) + '&token=' + encodeURIComponent(ref.token) + '" style="text-decoration:none;color:inherit;">' +
      '<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>' +
      '<div class="stack" style="gap:2px;">' +
      '<span style="font-size:13px;">' + (ref.game || 'Diagnosis') + (date ? ' &middot; ' + date : '') + '</span>' +
      '<span class="text-muted" style="font-size:12px;">' + statusLabel(ref) + '</span>' +
      '</div>' +
      (ref.severity ? '<span class="tag ' + severityTagClass(ref.severity) + '">' + ref.severity + '</span>' : '') +
      '</a>'
    );
  }

  function renderRecent() {
    var slot = document.getElementById('recent-slot');
    if (!slot) return;
    var refs = getRefs();
    if (!refs.length) {
      slot.innerHTML = '<p class="text-muted" style="font-size:13px;">No diagnoses yet.</p>';
      return;
    }
    slot.innerHTML = caseCardHTML(refs[0]);
    if (window.PingClinicIcons) window.PingClinicIcons.render(slot);
  }

  function renderHistory() {
    var slot = document.getElementById('history-slot');
    if (!slot) return;
    var refs = getRefs();
    if (!refs.length) {
      slot.innerHTML = '<p class="text-muted" style="font-size:13px;">No diagnoses yet. <a href="diagnose.html">Start one</a>.</p>';
      return;
    }
    slot.innerHTML = refs.map(caseCardHTML).join('');
    if (window.PingClinicIcons) window.PingClinicIcons.render(slot);
  }

  window.PingClinicRecent = {
    getRefs: getRefs,
    addOrUpdateCase: addOrUpdateCase,
    updateCaseFields: updateCaseFields
  };

  function init() {
    renderRecent();
    renderHistory();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
