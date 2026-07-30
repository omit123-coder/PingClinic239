(function () {
  var state = {
    flowStep: 'upload', // 'upload' | 'questionnaire' | 'booking'
    uploads: [], // { id, kind, name, file, status: 'uploading'|'done'|'error', url }
    qStep: 0,
    platform: 'PC',
    symptoms: [],
    sessionType: 'diagnosis',
    selectedSlot: 'now'
  };
  var uid = 0;

  var el = {
    body: document.getElementById('diagnose-body'),
    stepUpload: document.getElementById('step-upload'),
    stepQuestionnaire: document.getElementById('step-questionnaire'),
    stepBooking: document.getElementById('step-booking'),
    fileInput: document.getElementById('file-input'),
    uploadList: document.getElementById('upload-list'),
    uploadError: document.getElementById('upload-error'),
    stickyCta: document.getElementById('sticky-cta'),
    continueBtn: document.getElementById('continue-btn'),
    qBack: document.getElementById('q-back'),
    qNext: document.getElementById('q-next'),
    specsLabel: document.getElementById('q-specs-label'),
    specsInput: document.getElementById('q-specs'),
    bookingSubmit: document.getElementById('booking-submit'),
    bookingError: document.getElementById('booking-error')
  };

  function show(stepEl) {
    [el.stepUpload, el.stepQuestionnaire, el.stepBooking].forEach(function (s) {
      s.style.display = s === stepEl ? '' : 'none';
    });
  }

  function setFlowStep(step) {
    state.flowStep = step;
    var title = 'Show us the problem';
    if (step === 'upload') {
      show(el.stepUpload);
      el.stickyCta.style.display = '';
      title = 'Show us the problem';
    } else if (step === 'questionnaire') {
      show(el.stepQuestionnaire);
      el.stickyCta.style.display = 'none';
      title = 'Your setup';
    } else if (step === 'booking') {
      show(el.stepBooking);
      el.stickyCta.style.display = 'none';
      title = 'Book a call';
    }
    el.body.setAttribute('data-title', title);
    if (window.PingClinicNav) window.PingClinicNav.setFlowHeader(title, 'index.html');
  }

  /* ---- upload step ---- */
  var pendingKind = 'Screenshot';
  document.querySelectorAll('[data-add-kind]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      pendingKind = btn.getAttribute('data-add-kind');
      el.fileInput.click();
    });
  });

  function renderUploads() {
    el.uploadList.innerHTML = state.uploads.length ? state.uploads.map(function (u) {
      var statusText = u.status === 'uploading' ? 'Uploading…' : u.status === 'error' ? 'Upload failed' : '';
      return (
        '<div class="card row-between" data-upload-id="' + u.id + '">' +
        '<div class="row"><i class="icon icon-sm" data-icon="' + (u.kind === 'Clip' || u.kind === 'Overlay' ? 'video' : 'image') + '"></i>' +
        '<span style="font-size:13px;">' + u.name + '</span>' +
        (statusText ? '<span class="text-muted" style="font-size:11px;margin-left:8px;">' + statusText + '</span>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-icon btn-ghost" data-remove="' + u.id + '" aria-label="Remove"><i class="icon icon-sm" data-icon="x"></i></button>' +
        '</div>'
      );
    }).join('') : '<p class="text-muted" style="font-size:13px;">No files yet — add at least one above.</p>';
    if (window.PingClinicIcons) window.PingClinicIcons.render(el.uploadList);
    updateContinueState();
  }

  function updateContinueState() {
    if (state.flowStep !== 'upload') return;
    el.continueBtn.disabled = state.uploads.length === 0;
  }

  el.uploadList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-remove]');
    if (!btn) return;
    var id = btn.getAttribute('data-remove');
    state.uploads = state.uploads.filter(function (u) { return u.id !== id; });
    renderUploads();
  });

  el.fileInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(el.fileInput.files || []);
    files.forEach(function (file) {
      var entry = { id: 'u' + (++uid), kind: pendingKind, name: file.name, file: file, status: 'uploading', url: null };
      state.uploads.push(entry);
      uploadFile(entry);
    });
    el.fileInput.value = '';
    renderUploads();
  });

  function uploadFile(entry) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload?filename=' + encodeURIComponent(entry.name) + '&kind=' + encodeURIComponent(entry.kind));
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          var res = JSON.parse(xhr.responseText);
          entry.url = res.url;
          entry.status = 'done';
        } catch (e) {
          entry.status = 'error';
        }
      } else {
        entry.status = 'error';
      }
      renderUploads();
    };
    xhr.onerror = function () { entry.status = 'error'; renderUploads(); };
    xhr.send(entry.file);
  }

  el.continueBtn.addEventListener('click', function () {
    if (state.flowStep !== 'upload' || state.uploads.length === 0) return;
    var stillBusy = state.uploads.some(function (u) { return u.status === 'uploading'; });
    if (stillBusy) {
      el.uploadError.textContent = 'Hang on — files are still uploading.';
      el.uploadError.style.display = '';
      return;
    }
    el.uploadError.style.display = 'none';
    state.qStep = 0;
    renderQStep();
    setFlowStep('questionnaire');
  });

  /* ---- questionnaire step ---- */
  document.querySelectorAll('input[name="platform"]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.platform = r.value;
      if (state.platform === 'Console') {
        el.specsLabel.textContent = 'Console model';
        el.specsInput.placeholder = 'e.g. PS5, Xbox Series X';
      } else {
        el.specsLabel.textContent = 'PC specs (GPU / CPU / RAM)';
        el.specsInput.placeholder = 'e.g. RTX 3070, Ryzen 5600X, 16GB';
      }
    });
  });

  document.getElementById('symptom-chips').addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    var s = chip.getAttribute('data-symptom');
    var idx = state.symptoms.indexOf(s);
    if (idx === -1) { state.symptoms.push(s); chip.classList.add('is-selected'); }
    else { state.symptoms.splice(idx, 1); chip.classList.remove('is-selected'); }
  });

  function renderQStep() {
    [0, 1, 2].forEach(function (i) {
      document.getElementById('q-step-' + i).style.display = i === state.qStep ? '' : 'none';
      document.querySelector('.progress-seg[data-seg="' + i + '"]').classList.toggle('is-filled', i <= state.qStep);
    });
    el.qNext.textContent = state.qStep === 2 ? 'Get my diagnosis' : 'Next';
  }

  el.qBack.addEventListener('click', function () {
    if (state.qStep === 0) {
      setFlowStep('upload');
      return;
    }
    state.qStep -= 1;
    renderQStep();
  });

  el.qNext.addEventListener('click', function () {
    if (state.qStep < 2) {
      state.qStep += 1;
      renderQStep();
    } else {
      setFlowStep('booking');
    }
  });

  /* ---- booking step ---- */
  var coachDateInput = document.getElementById('coach-date');
  var coachTimeInput = document.getElementById('coach-time');
  (function () {
    var today = new Date();
    coachDateInput.min = today.toISOString().slice(0, 10);
    var defaultDate = new Date(today.getTime() + 24 * 60 * 60 * 1000); // default to tomorrow
    coachDateInput.value = defaultDate.toISOString().slice(0, 10);
  })();

  function applySessionType(type) {
    state.sessionType = type;
    var isCoaching = type === 'coaching';
    document.getElementById('price-card-diagnosis').style.display = isCoaching ? 'none' : '';
    document.getElementById('price-card-coaching').style.display = isCoaching ? '' : 'none';
    document.getElementById('when-diagnosis').style.display = isCoaching ? 'none' : '';
    document.getElementById('when-coaching').style.display = isCoaching ? '' : 'none';
    document.getElementById('response-chip').style.display = isCoaching ? 'none' : '';
    el.bookingSubmit.textContent = isCoaching ? 'Request coaching session' : 'Start call — $55 flat';
  }

  document.querySelectorAll('input[name="sessionType"]').forEach(function (r) {
    r.addEventListener('change', function () { applySessionType(r.value); });
  });
  document.querySelectorAll('input[name="slot"]').forEach(function (r) {
    r.addEventListener('change', function () { state.selectedSlot = r.value; });
  });

  function formatCoachingSlot() {
    var dateVal = coachDateInput.value;
    if (!dateVal) return '';
    var timeOpt = coachTimeInput.options[coachTimeInput.selectedIndex];
    var timeLabel = timeOpt ? timeOpt.textContent : coachTimeInput.value;
    var d = new Date(dateVal + 'T00:00:00');
    var dateLabel = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    return dateLabel + ' at ' + timeLabel;
  }

  el.bookingSubmit.addEventListener('click', function () {
    var name = document.getElementById('b-name').value.trim();
    var email = document.getElementById('b-email').value.trim();
    var contact = document.getElementById('b-contact').value.trim();
    if (!name || !email || !contact) {
      el.bookingError.textContent = 'Please fill in your name, email, and a way to reach you.';
      el.bookingError.style.display = '';
      return;
    }
    if (state.sessionType === 'coaching' && !coachDateInput.value) {
      el.bookingError.textContent = 'Please pick a date for your coaching session.';
      el.bookingError.style.display = '';
      return;
    }
    el.bookingError.style.display = 'none';
    el.bookingSubmit.disabled = true;
    el.bookingSubmit.textContent = 'Please wait…';

    var payload = {
      type: state.sessionType,
      name: name, email: email, contact: contact,
      preferredSlot: state.sessionType === 'coaching' ? formatCoachingSlot() : state.selectedSlot,
      platform: state.platform,
      game: (document.getElementById('q-game') || {}).value || '',
      isp: (document.getElementById('q-isp') || {}).value || '',
      router: (document.getElementById('q-router') || {}).value || '',
      specs: (document.getElementById('q-specs') || {}).value || '',
      connection: (document.querySelector('input[name="connection"]:checked') || {}).value || '',
      symptoms: state.symptoms,
      fileUrls: state.uploads.filter(function (u) { return u.status === 'done'; }).map(function (u) { return u.url; })
    };

    fetch('/api/create-case', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (window.PingClinicRecent) {
          window.PingClinicRecent.addOrUpdateCase({
            id: data.id, token: data.accessToken, type: state.sessionType,
            game: payload.game, status: state.sessionType === 'coaching' ? 'lead_new' : 'awaiting_payment'
          });
        }
        if (state.sessionType === 'coaching') {
          window.location.href = 'thank-you.html?type=coaching';
          return;
        }
        return fetch('/api/create-checkout-session', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caseId: data.id })
        }).then(function (r) { return r.json(); }).then(function (session) {
          window.location.href = session.url;
        });
      })
      .catch(function () {
        el.bookingError.textContent = 'Something went wrong. Please try again.';
        el.bookingError.style.display = '';
        el.bookingSubmit.disabled = false;
        el.bookingSubmit.textContent = state.sessionType === 'diagnosis' ? 'Start call — $55 flat' : 'Request coaching session';
      });
  });

  /* ---- entry point / deep links ---- */
  function init() {
    var hash = window.location.hash || '';
    if (hash.indexOf('booking') !== -1) {
      if (hash.indexOf('coaching') !== -1) {
        document.querySelector('input[name="sessionType"][value="coaching"]').checked = true;
        applySessionType('coaching');
      }
      setFlowStep('booking');
    } else {
      setFlowStep('upload');
    }
    renderUploads();
    renderQStep();
  }

  init();
})();
