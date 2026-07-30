/* Shared header / bottom-tab-bar injection, no build step.
   Tab pages:  <body data-nav="tabs" data-active="home|pricing|history|about">
   Flow pages: <body data-nav="flow" data-title="Show us the problem" data-back="index.html">
   Each page must include an empty <header id="site-header"></header> where it
   wants the bar to render, and (tab pages only) an empty <nav id="site-tabbar"></nav>
   near the end of <body>. */
(function () {
  var TABS = [
    { key: 'home', href: 'index.html', label: 'Home', icon: 'home' },
    { key: 'pricing', href: 'pricing.html', label: 'Pricing', icon: 'tag' },
    { key: 'history', href: 'history.html', label: 'History', icon: 'history' },
    { key: 'about', href: 'about.html', label: 'About', icon: 'user' }
  ];

  function renderTabsHeader(active) {
    var header = document.getElementById('site-header');
    if (!header) return;
    header.className = 'nav';
    header.innerHTML =
      '<a class="nav-brand" href="index.html">PINGCLINIC239</a>' +
      '<div class="nav-links">' +
      TABS.map(function (t) {
        return '<a href="' + t.href + '"' + (t.key === active ? ' aria-current="page"' : '') + '>' + t.label + '</a>';
      }).join('') +
      '</div>' +
      '<a class="btn btn-icon btn-secondary" href="history.html" aria-label="History">' +
      '<i class="icon icon-sm" data-icon="bell"></i></a>';
  }

  function renderTabBar(active) {
    var bar = document.getElementById('site-tabbar');
    if (!bar) return;
    document.body.classList.add('has-tab-bar');
    bar.className = 'tab-bar';
    bar.innerHTML = '<div class="tab-bar-inner">' +
      TABS.map(function (t) {
        return '<a class="tab-item' + (t.key === active ? ' is-active' : '') + '" href="' + t.href + '"' +
          (t.key === active ? ' aria-current="page"' : '') + '>' +
          '<i class="icon icon-md" data-icon="' + t.icon + '"></i><span>' + t.label + '</span></a>';
      }).join('') + '</div>';
  }

  function renderFlowHeader(title, back) {
    var header = document.getElementById('site-header');
    if (!header) return;
    header.className = 'nav';
    header.innerHTML =
      '<a class="nav-back" href="' + (back || 'index.html') + '" aria-label="Back">' +
      '<i class="icon icon-md" data-icon="chevron-left"></i></a>' +
      '<span class="nav-title">' + title + '</span>';
  }

  function renderFooter() {
    var footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.innerHTML =
      '<div class="container row-between mt-8" style="padding-top:var(--space-6);padding-bottom:var(--space-6);border-top:1px solid var(--color-divider);font-size:12px;">' +
      '<span class="text-muted">&copy; ' + new Date().getFullYear() + ' PingClinic239</span>' +
      '<span class="row" style="gap:var(--space-3);">' +
      '<a href="privacy.html">Privacy</a><a href="terms.html">Terms</a>' +
      '</span></div>';
  }

  var body = document.body;
  var mode = body.getAttribute('data-nav');
  if (mode === 'tabs') {
    var active = body.getAttribute('data-active') || 'home';
    renderTabsHeader(active);
    renderTabBar(active);
  } else if (mode === 'flow') {
    renderFlowHeader(body.getAttribute('data-title') || '', body.getAttribute('data-back'));
  }
  renderFooter();

  if (window.PingClinicIcons) window.PingClinicIcons.render(document);

  // Exposed so pages with in-page step changes (e.g. diagnose.js) can
  // re-render the flow header's title/back-target without a page navigation.
  window.PingClinicNav = {
    setFlowHeader: function (title, back) {
      renderFlowHeader(title, back);
      if (window.PingClinicIcons) window.PingClinicIcons.render(document.getElementById('site-header'));
    }
  };
})();
