---
layout: page
permalink: /presentations/
title: Presentations
description: Invited talks, contributed talks, and posters at international conferences and workshops.
nav: true
nav_order: 3
---

<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>

<div class="presentations">

{% if site.data.presentations and site.data.presentations != empty %}
{% assign total_talks = site.data.presentations | size %}
{% assign invited_talks = site.data.presentations | where: "type", "invited" | size %}
{% assign contributed_talks = site.data.presentations | where: "type", "contributed" | size %}
{% assign poster_talks = site.data.presentations | where: "type", "poster" | size %}

<div class="talk-kpis">
  <div class="talk-kpi">
    <span class="icon-squircle icon-squircle--sm icon-squircle--blue" aria-hidden="true"><i class="ti ti-world"></i></span>
    <div>
      <div class="talk-kpi-value">{{ total_talks }}</div>
      <div class="talk-kpi-label">Total</div>
    </div>
  </div>
  <div class="talk-kpi">
    <span class="icon-squircle icon-squircle--sm icon-squircle--indigo" aria-hidden="true"><i class="ti ti-microphone-2"></i></span>
    <div>
      <div class="talk-kpi-value">{{ invited_talks }}</div>
      <div class="talk-kpi-label">Invited</div>
    </div>
  </div>
  <div class="talk-kpi">
    <span class="icon-squircle icon-squircle--sm icon-squircle--teal" aria-hidden="true"><i class="ti ti-presentation"></i></span>
    <div>
      <div class="talk-kpi-value">{{ contributed_talks }}</div>
      <div class="talk-kpi-label">Contributed</div>
    </div>
  </div>
  <div class="talk-kpi">
    <span class="icon-squircle icon-squircle--sm icon-squircle--orange" aria-hidden="true"><i class="ti ti-photo"></i></span>
    <div>
      <div class="talk-kpi-value">{{ poster_talks }}</div>
      <div class="talk-kpi-label">Posters</div>
    </div>
  </div>
</div>

<div class="map-card">
  <div class="map-shell">
    <div id="presentations-map" role="region" aria-label="Map of presentation locations">
      <p class="map-fallback">The map could not load. Every talk is listed below.</p>
    </div>
  </div>
  <div class="map-footer-bar">
    <ul class="map-legend" aria-label="Map legend">
      <li><span class="dot dot-invited" aria-hidden="true"></span>Invited talk</li>
      <li><span class="dot dot-contributed" aria-hidden="true"></span>Contributed talk</li>
      <li><span class="dot dot-poster" aria-hidden="true"></span>Poster</li>
    </ul>

    <div class="segmented-control talk-filter-wrap" id="talk-filters" role="group" aria-label="Filter presentations by type">
      <span class="segmented-thumb" aria-hidden="true"></span>
      <button type="button" class="segmented-btn talk-filter active" aria-pressed="true" data-talk-filter="all">All <span class="count">{{ total_talks }}</span></button>
      <button type="button" class="segmented-btn talk-filter" aria-pressed="false" data-talk-filter="invited">Invited <span class="count">{{ invited_talks }}</span></button>
      <button type="button" class="segmented-btn talk-filter" aria-pressed="false" data-talk-filter="contributed">Contributed <span class="count">{{ contributed_talks }}</span></button>
      <button type="button" class="segmented-btn talk-filter" aria-pressed="false" data-talk-filter="poster">Poster <span class="count">{{ poster_talks }}</span></button>
    </div>
  </div>
</div>

<script>
(function () {
  const data = {{ site.data.presentations | jsonify }};
  const mapEl = document.getElementById('presentations-map');
  if (typeof L !== 'undefined' && mapEl) {
    const fallback = mapEl.querySelector('.map-fallback');
    if (fallback) fallback.remove();
    const map = L.map(mapEl, { scrollWheelZoom: false }).setView([20, 10], 2);
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    map.on('mouseout', function () { map.scrollWheelZoom.disable(); });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    const css = getComputedStyle(document.documentElement);
    const token = function (name, fallbackValue) { return css.getPropertyValue(name).trim() || fallbackValue; };
    const colorMap = {
      invited: token('--color-map-invited', '#004494'),
      contributed: token('--color-map-contributed', '#0071e3'),
      poster: token('--color-map-poster', '#6e6e73')
    };
    const typeLabel = { invited: 'Invited talk', contributed: 'Contributed talk', poster: 'Poster' };
    const typeClass = {
      invited: 'map-popup-type--invited',
      contributed: 'map-popup-type--contributed',
      poster: 'map-popup-type--poster'
    };
    const typeRank = { invited: 0, contributed: 1, poster: 2 };

    function pinIcon(color, count) {
      const gid = 'g-' + color.replace('#', '');
      let svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 40" width="28" height="40">' +
          '<defs>' +
            '<radialGradient id="' + gid + '" cx="50%" cy="35%" r="65%">' +
              '<stop offset="0%" stop-color="white" stop-opacity="0.45"/>' +
              '<stop offset="55%" stop-color="' + color + '" stop-opacity="0"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<path d="M14 1.5C7.649 1.5 2.5 6.649 2.5 13c0 4.79 3.63 10.4 7.1 14.49 1.77 2.08 3.54 3.82 4.4 4.63.86-.81 2.63-2.55 4.4-4.63C21.87 23.4 25.5 17.79 25.5 13c0-6.351-5.149-11.5-11.5-11.5z" ' +
            'fill="' + color + '" stroke="white" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M14 1.5C7.649 1.5 2.5 6.649 2.5 13c0 4.79 3.63 10.4 7.1 14.49 1.77 2.08 3.54 3.82 4.4 4.63.86-.81 2.63-2.55 4.4-4.63C21.87 23.4 25.5 17.79 25.5 13c0-6.351-5.149-11.5-11.5-11.5z" ' +
            'fill="url(#' + gid + ')"/>' +
          '<circle cx="14" cy="13" r="4.2" fill="white"/>';
      if (count > 1) {
        svg +=
          '<circle cx="22" cy="6" r="6" fill="white" stroke="' + color + '" stroke-width="1.5"/>' +
          '<text x="22" y="8.6" text-anchor="middle" font-family="-apple-system,Arial,sans-serif" font-size="8" font-weight="700" fill="' + color + '">' + count + '</text>';
      }
      svg += '</svg>';
      return L.divIcon({
        html: svg,
        className: 'pin-marker',
        iconSize: [28, 40],
        iconAnchor: [14, 38],
        popupAnchor: [0, -34]
      });
    }

    const groups = {};
    data.forEach(function (t) {
      if (t.lat == null || t.lng == null) return;
      const key = t.lat.toFixed(3) + ',' + t.lng.toFixed(3);
      if (!groups[key]) groups[key] = { lat: t.lat, lng: t.lng, items: [] };
      groups[key].items.push(t);
    });
    const bounds = [];
    Object.keys(groups).forEach(function (key) {
      const g = groups[key];
      g.items.sort(function (a, b) {
        const r = (typeRank[a.type] ?? 9) - (typeRank[b.type] ?? 9);
        if (r !== 0) return r;
        return (b.date || '').toString().localeCompare((a.date || '').toString());
      });
      const dominant = g.items[0].type;
      const color = colorMap[dominant] || colorMap.contributed;
      const marker = L.marker([g.lat, g.lng], {
        icon: pinIcon(color, g.items.length),
        title: g.items[0].location,
        alt: g.items[0].location
      }).addTo(map);
      let html = '<div class="map-popup">';
      if (g.items.length > 1) {
        html += '<div class="map-popup-head">' + g.items[0].location + ' &middot; ' + g.items.length + ' presentations</div>';
      }
      g.items.forEach(function (t) {
        const dateStr = (t.date || '').toString().substring(0, 7);
        html +=
          '<div class="map-popup-item">' +
            '<span class="map-popup-type ' + (typeClass[t.type] || typeClass.contributed) + '">' + (typeLabel[t.type] || typeLabel.contributed) + '</span>' +
            '<span class="map-popup-date">' + dateStr + '</span>' +
            '<span class="map-popup-title">' + t.title + '</span>' +
            '<span class="map-popup-venue">' + t.conference + '</span>' +
          '</div>';
      });
      html += '</div>';
      marker.bindPopup(html, { maxWidth: 320 });
      bounds.push([g.lat, g.lng]);
    });
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 5 });
    }
  }

  // Interactive segmented talk filter
  document.addEventListener('DOMContentLoaded', function () {
    const filterButtons = Array.prototype.slice.call(document.querySelectorAll('.talk-filter'));
    const talkCards = Array.prototype.slice.call(document.querySelectorAll('.talk'));
    const yearGroups = Array.prototype.slice.call(document.querySelectorAll('.talk-year-group'));

    function applyTalkFilter(type) {
      talkCards.forEach(function (card) {
        const match = type === 'all' || card.getAttribute('data-talk-type') === type;
        card.style.display = match ? '' : 'none';
      });
      yearGroups.forEach(function (group) {
        const hasVisible = Array.prototype.some.call(group.querySelectorAll('.talk'), function (c) {
          return c.style.display !== 'none';
        });
        group.style.display = hasVisible ? '' : 'none';
        const heading = group.previousElementSibling;
        if (heading && heading.classList.contains('year-heading')) {
          heading.style.display = hasVisible ? '' : 'none';
        }
      });
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterButtons.forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        applyTalkFilter(btn.getAttribute('data-talk-filter'));
        if (window.updateSegmentedControls) window.updateSegmentedControls();
      });
    });
  });
})();
</script>

{% assign sorted = site.data.presentations | sort: "date" | reverse %}
{% assign years = sorted | map: "year" | uniq %}

{% for year in years %}
  <h2 class="year-heading"><i class="ti ti-calendar" aria-hidden="true"></i>{{ year }}</h2>
  <div class="talk-year-group">
    {% assign items = sorted | where: "year", year %}
    {% for t in items %}
      <div class="talk {% if t.type == 'invited' %}talk-invited{% endif %}" data-talk-type="{{ t.type }}">
        <div class="talk-top-row">
          <span class="badge-type badge-{{ t.type }}">
            {% if t.type == 'invited' %}
              <i class="ti ti-microphone-2" aria-hidden="true"></i>Invited talk
            {% elsif t.type == 'poster' %}
              <i class="ti ti-photo" aria-hidden="true"></i>Poster
            {% else %}
              <i class="ti ti-presentation" aria-hidden="true"></i>Contributed talk
            {% endif %}
          </span>
          <span class="talk-date-pill">
            <i class="ti ti-calendar" aria-hidden="true"></i>{{ t.date | date: "%b %Y" }}
          </span>
        </div>
        <div class="talk-title">{{ t.title }}</div>
        {% if t.authors %}<div class="talk-authors">{{ t.authors | replace: "Xin Wu", "<u>Xin Wu</u>" }}</div>{% endif %}
        <div class="talk-meta">
          <span class="talk-meta-item">
            <i class="ti ti-building-bank" aria-hidden="true"></i>
            {% if t.url %}<a href="{{ t.url }}" target="_blank" rel="noopener"><em>{{ t.conference }}</em></a>{% else %}<em>{{ t.conference }}</em>{% endif %}
          </span>
          <span class="talk-meta-item">
            <i class="ti ti-map-pin" aria-hidden="true"></i>
            <span>{{ t.location }}</span>
          </span>
        </div>
        {% if t.abstract %}<div class="talk-abstract"><em>{{ t.abstract }}</em></div>{% endif %}
        {% if t.slides %}
          <div class="talk-links">
            <a class="chip" href="{{ t.slides | relative_url }}" target="_blank" rel="noopener"><i class="ti ti-presentation" aria-hidden="true"></i>Slides</a>
          </div>
        {% endif %}
      </div>
    {% endfor %}
  </div>
{% endfor %}
{% else %}
<p><em>No presentations to display yet.</em></p>
{% endif %}

</div>
