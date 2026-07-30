(function () {
  var params = new URLSearchParams(window.location.search);
  var id = params.get('case');
  var token = params.get('token');

  var loading = document.getElementById('report-loading');
  var errorEl = document.getElementById('report-error');
  var pending = document.getElementById('report-pending');
  var ready = document.getElementById('report-ready');

  function showOnly(el) {
    [loading, errorEl, pending, ready].forEach(function (e) { e.style.display = e === el ? '' : 'none'; });
  }

  if (!id || !token) {
    showOnly(errorEl);
    return;
  }

  fetch('/api/get-case?id=' + encodeURIComponent(id) + '&token=' + encodeURIComponent(token))
    .then(function (r) { if (!r.ok) throw new Error('not found'); return r.json(); })
    .then(function (data) {
      if (window.PingClinicRecent) {
        window.PingClinicRecent.addOrUpdateCase({
          id: data.id, token: token, type: data.type, game: data.game,
          status: data.status, primaryCause: data.primaryCause, severity: data.severity
        });
      }
      if (data.status !== 'delivered') {
        showOnly(pending);
        return;
      }
      renderReport(data);
      showOnly(ready);
    })
    .catch(function () { showOnly(errorEl); });

  var CATEGORY_TAG_CLASS = { Network: 'tag-accent', Hardware: 'tag-accent-2', Software: 'tag-teal' };
  var SEVERITY_TAG_CLASS = { Low: 'tag-severity-low', Medium: 'tag-severity-medium', High: 'tag-severity-high' };

  function renderReport(data) {
    document.getElementById('r-cause').textContent = data.primaryCause || 'Pending';
    var sev = document.getElementById('r-severity');
    sev.textContent = (data.severity || 'Unspecified') + ' severity';
    sev.className = 'tag ' + (SEVERITY_TAG_CLASS[data.severity] || 'tag-outline');

    var confidence = data.confidence || { network: 0, hardware: 0, software: 0 };
    document.getElementById('bar-network').style.width = confidence.network + '%';
    document.getElementById('bar-hardware').style.width = confidence.hardware + '%';
    document.getElementById('bar-software').style.width = confidence.software + '%';
    document.getElementById('pct-network').textContent = confidence.network + '%';
    document.getElementById('pct-hardware').textContent = confidence.hardware + '%';
    document.getElementById('pct-software').textContent = confidence.software + '%';

    var findings = data.findings || [];
    var list = document.getElementById('findings-list');
    list.innerHTML = findings.length ? findings.map(function (f) {
      var tagClass = CATEGORY_TAG_CLASS[f.category] || 'tag-neutral';
      return (
        '<div class="card stack">' +
        '<span class="tag ' + tagClass + '" style="align-self:flex-start;">' + escapeHtml(f.category || '') + '</span>' +
        '<p class="card-title">' + escapeHtml(f.title || '') + '</p>' +
        '<p class="card-body">' + escapeHtml(f.body || '') + '</p>' +
        '</div>'
      );
    }).join('') : '<p class="text-muted" style="font-size:13px;">No findings written up yet.</p>';
    if (window.PingClinicIcons) window.PingClinicIcons.render(list);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();
