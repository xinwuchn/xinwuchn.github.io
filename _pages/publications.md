---
layout: page
permalink: /publications/
title: Publications
description: Publications in computational materials science and nanoscale thermal transport.
nav: true
nav_order: 2
---

<!-- _pages/publications.md -->

{%- assign gs = site.data.scholar_stats -%}

<div class="pub-overview">
  <dl class="pub-stats">
    <div class="pub-stat">
      <div class="pub-stat-top">
        <span class="icon-squircle icon-squircle--sm icon-squircle--blue" aria-hidden="true"><i class="ti ti-books"></i></span>
      </div>
      <div>
        <dd id="pub-total">{% bibliography_count %}</dd>
        <dt>Publications</dt>
      </div>
    </div>

    <div class="pub-stat">
      <div class="pub-stat-top">
        <span class="icon-squircle icon-squircle--sm icon-squircle--orange" aria-hidden="true"><i class="ti ti-quote"></i></span>
        <i class="ti ti-arrow-up-right metric-arrow" aria-hidden="true"></i>
      </div>
      <div>
        <dd>
          <a class="pub-stat-link" href="https://scholar.google.com/citations?user={{ site.scholar_userid }}" target="_blank" rel="noopener" aria-label="{{ gs.citations | default: 'No' }} citations on Google Scholar">{{ gs.citations | default: '–' }}</a>
        </dd>
        <dt>Citations</dt>
      </div>
    </div>

    <div class="pub-stat">
      <div class="pub-stat-top">
        <span class="icon-squircle icon-squircle--sm icon-squircle--indigo" aria-hidden="true"><i class="ti ti-chart-line"></i></span>
      </div>
      <div>
        <dd>{{ gs.h_index | default: '–' }}</dd>
        <dt>h-index</dt>
      </div>
    </div>

    <div class="pub-stat">
      <div class="pub-stat-top">
        <span class="icon-squircle icon-squircle--sm icon-squircle--teal" aria-hidden="true"><i class="ti ti-award"></i></span>
      </div>
      <div>
        <dd>{{ gs.i10_index | default: '–' }}</dd>
        <dt>i10-index</dt>
      </div>
    </div>
  </dl>

  <p class="pub-stats-note">
    {% if gs.updated_at %}Citation metrics synced from Google Scholar · updated {{ gs.updated_at | date: '%b %-d, %Y' }}.{% else %}Citation metrics are temporarily unavailable.{% endif %}
  </p>

  <div class="pub-controls-row">
    <div class="segmented-control pub-filters" id="pub-filters" role="group" aria-label="Filter publications by my authorship role">
      <span class="segmented-thumb" aria-hidden="true"></span>
      <button type="button" class="segmented-btn pub-filter active" aria-pressed="true" data-filter="all">All <span class="count"></span></button>
      <button type="button" class="segmented-btn pub-filter" aria-pressed="false" data-filter="role-first">First author <span class="count"></span></button>
      <button type="button" class="segmented-btn pub-filter" aria-pressed="false" data-filter="role-cofirst">Co-first <span class="count"></span></button>
      <button type="button" class="segmented-btn pub-filter" aria-pressed="false" data-filter="role-corresponding">Corresponding <span class="count"></span></button>
      <button type="button" class="segmented-btn pub-filter" aria-pressed="false" data-filter="role-collaborator">Co-author <span class="count"></span></button>
    </div>

    <p class="pub-legend">
      <span><sup>†</sup>Equal contribution</span>
      <span><sup>*</sup>Corresponding author</span>
    </p>
  </div>
</div>

<div class="publications">
<ol class="bibliography filter-ghosts" aria-hidden="true" inert></ol>

{% bibliography %}

</div>

<script>
  (function () {
    function ready(fn) {
      if (document.readyState !== 'loading') { fn(); }
      else { document.addEventListener('DOMContentLoaded', fn); }
    }

    ready(function () {
      var container = document.querySelector('.publications');
      if (!container) return;
      var entries = Array.prototype.slice.call(container.querySelectorAll('.publication-entry'));
      var lists = Array.prototype.slice.call(container.querySelectorAll('ol.bibliography:not(.filter-ghosts)'));
      // Everything that moves when the filter changes, down to the footer.
      var movers = Array.prototype.slice.call(container.querySelectorAll('h2.bibliography, ol.bibliography > li'));
      movers.push(document.querySelector('footer.site-footer'));

      var roles = ['role-first', 'role-cofirst', 'role-corresponding', 'role-collaborator'];
      var counts = { all: entries.length };
      roles.forEach(function (r) { counts[r] = 0; });
      entries.forEach(function (e) {
        roles.forEach(function (r) {
          if (e.classList.contains(r)) counts[r]++;
        });
      });

      document.querySelectorAll('.pub-filter').forEach(function (btn) {
        var f = btn.getAttribute('data-filter');
        var c = btn.querySelector('.count');
        if (c && counts[f] !== undefined) {
          c.textContent = counts[f];
          if (counts[f] === 0 && f !== 'all') {
            btn.classList.add('empty');
            btn.disabled = true;
          }
        }
      });

      function applyFilter(filter) {
        entries.forEach(function (e) {
          var li = e.closest('li') || e;
          var show = (filter === 'all') || e.classList.contains(filter);
          li.style.display = show ? '' : 'none';
        });
        lists.forEach(function (ol) {
          var anyVisible = Array.prototype.some.call(ol.children, function (li) {
            return li.style.display !== 'none';
          });
          ol.style.display = anyVisible ? '' : 'none';
          var heading = ol.previousElementSibling;
          if (heading && heading.tagName === 'H2') {
            heading.style.display = anyVisible ? '' : 'none';
          }
        });
      }

      document.querySelectorAll('.pub-filter').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('.pub-filter').forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          window.AppleMotion.reflow(container, movers, function () {
            applyFilter(btn.getAttribute('data-filter'));
          });
          if (window.updateSegmentedControls) window.updateSegmentedControls();
        });
      });

      if (window.updateSegmentedControls) window.updateSegmentedControls();
    });
  })();
</script>
