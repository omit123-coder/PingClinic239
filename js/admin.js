(function () {
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---- admin/index.html: login + case list ---- */
  var loginSection = document.getElementById('login-section');
  var casesSection = document.getElementById('cases-section');
  if (loginSection && casesSection) {
    function loadCases() {
      fetch('/api/admin-list-cases')
        .then(function (r) {
          if (!r.ok) { loginSection.style.display = ''; casesSection.style.display = 'none'; return null; }
          return r.json();
        })
        .then(function (cases) {
          if (!cases) return;
          loginSection.style.display = 'none';
          casesSection.style.display = '';
          var tbody = document.getElementById('cases-tbody');
          tbody.innerHTML = cases.map(function (c) {
            return (
              '<tr>' +
              '<td>' + new Date(c.createdAt).toLocaleString() + '</td>' +
              '<td>' + escapeHtml(c.type) + '</td>' +
              '<td>' + escapeHtml(c.name) + '</td>' +
              '<td>' + escapeHtml(c.game) + '</td>' +
              '<td>' + escapeHtml(c.status) + '</td>' +
              '<td><a href="case.html?id=' + encodeURIComponent(c.id) + '">Open</a></td>' +
              '</tr>'
            );
          }).join('');
        })
        .catch(function () { loginSection.style.display = ''; casesSection.style.display = 'none'; });
    }

    document.getElementById('admin-login-btn').addEventListener('click', function () {
      var password = document.getElementById('admin-password').value;
      var errorEl = document.getElementById('login-error');
      fetch('/api/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: password }) })
        .then(function (r) {
          if (!r.ok) { errorEl.textContent = 'Incorrect password.'; errorEl.style.display = ''; return; }
          errorEl.style.display = 'none';
          loadCases();
        });
    });

    loadCases();
  }

  /* ---- admin/case.html: case detail + diagnosis authoring ---- */
  var detailEl = document.getElementById('case-detail');
  if (detailEl) {
    var id = new URLSearchParams(window.location.search).get('id');
    var findings = [];

    function renderFindings() {
      var editor = document.getElementById('findings-editor');
      editor.innerHTML = findings.map(function (f, i) {
        return (
          '<div class="card stack" data-idx="' + i + '">' +
          '<div class="row" style="gap:var(--space-2);">' +
          '<select class="input finding-category" style="flex:0 0 140px;">' +
          ['Network', 'Hardware', 'Software'].map(function (opt) {
            return '<option' + (f.category === opt ? ' selected' : '') + '>' + opt + '</option>';
          }).join('') +
          '</select>' +
          '<input class="input finding-title" placeholder="Short title" value="' + escapeHtml(f.title) + '" style="flex:1;">' +
          '<button type="button" class="btn btn-icon btn-ghost remove-finding" aria-label="Remove"><i class="icon icon-sm" data-icon="x"></i></button>' +
          '</div>' +
          '<textarea class="input finding-body" placeholder="Explanation">' + escapeHtml(f.body) + '</textarea>' +
          '</div>'
        );
      }).join('');
      if (window.PingClinicIcons) window.PingClinicIcons.render(editor);

      editor.querySelectorAll('[data-idx]').forEach(function (row) {
        var idx = Number(row.getAttribute('data-idx'));
        row.querySelector('.finding-category').addEventListener('change', function (e) { findings[idx].category = e.target.value; });
        row.querySelector('.finding-title').addEventListener('input', function (e) { findings[idx].title = e.target.value; });
        row.querySelector('.finding-body').addEventListener('input', function (e) { findings[idx].body = e.target.value; });
        row.querySelector('.remove-finding').addEventListener('click', function () { findings.splice(idx, 1); renderFindings(); });
      });
    }

    document.getElementById('add-finding').addEventListener('click', function () {
      findings.push({ category: 'Network', title: '', body: '' });
      renderFindings();
    });

    function load() {
      fetch('/api/get-case?id=' + encodeURIComponent(id))
        .then(function (r) {
          if (r.status === 401 || r.status === 403) { window.location.href = 'index.html'; return null; }
          return r.json();
        })
        .then(function (data) {
          if (!data) return;
          document.getElementById('case-loading').style.display = 'none';
          detailEl.style.display = '';

          document.getElementById('c-name').textContent = data.name;
          document.getElementById('c-email').textContent = data.email;
          document.getElementById('c-contact').textContent = data.contact;
          document.getElementById('c-slot').textContent = data.preferredSlot || '—';
          document.getElementById('c-platform').textContent = data.platform || '—';
          document.getElementById('c-game').textContent = data.game || '—';
          document.getElementById('c-isp').textContent = data.isp || '—';
          document.getElementById('c-router').textContent = data.router || '—';
          document.getElementById('c-specs').textContent = data.specs || '—';
          document.getElementById('c-connection').textContent = data.connection || '—';
          document.getElementById('c-symptoms').textContent = (data.symptoms || []).join(', ') || '—';
          document.getElementById('c-files').innerHTML = (data.fileUrls || []).map(function (u) {
            return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>';
          }).join('') || '<span class="text-muted">No files</span>';

          if (data.primaryCause) document.getElementById('f-cause').value = data.primaryCause;
          if (data.severity) document.getElementById('f-severity').value = data.severity;
          var c = data.confidence || {};
          document.getElementById('f-conf-network').value = c.network || 0;
          document.getElementById('f-conf-hardware').value = c.hardware || 0;
          document.getElementById('f-conf-software').value = c.software || 0;
          findings = (data.findings && data.findings.length) ? data.findings : [];
          renderFindings();
        })
        .catch(function () {
          document.getElementById('case-loading').textContent = 'Failed to load this case.';
        });
    }

    function collectPayload(markDelivered) {
      return {
        id: id,
        primaryCause: document.getElementById('f-cause').value,
        severity: document.getElementById('f-severity').value,
        confidence: {
          network: Number(document.getElementById('f-conf-network').value) || 0,
          hardware: Number(document.getElementById('f-conf-hardware').value) || 0,
          software: Number(document.getElementById('f-conf-software').value) || 0
        },
        findings: findings,
        markDelivered: !!markDelivered
      };
    }

    function save(markDelivered) {
      var status = document.getElementById('save-status');
      status.textContent = 'Saving…';
      fetch('/api/admin-update-case', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(collectPayload(markDelivered)) })
        .then(function (r) { return r.json(); })
        .then(function () { status.textContent = markDelivered ? 'Saved and client notified.' : 'Draft saved.'; })
        .catch(function () { status.textContent = 'Failed to save.'; });
    }

    document.getElementById('save-draft').addEventListener('click', function () { save(false); });
    document.getElementById('mark-delivered').addEventListener('click', function () { save(true); });

    load();
  }
})();
