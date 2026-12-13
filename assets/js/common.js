$(document).ready(function () {
  // add toggle functionality to abstract, award and bibtex buttons:
  // one panel open per entry, with aria-expanded kept in sync for screen readers.
  var panelNames = ['abstract', 'award', 'bibtex'];
  panelNames.forEach(function (name) {
    $('a.' + name + ', button.' + name).click(function () {
      var $entry = $(this).parent().parent();
      panelNames.forEach(function (other) {
        var $panel = $entry.find('.' + other + '.hidden');
        if (other === name) {
          $panel.toggleClass('open');
        } else {
          $panel.removeClass('open');
        }
        var isOpen = $panel.hasClass('open');
        $entry.find('a.' + other + ', button.' + other).attr('aria-expanded', isOpen ? 'true' : 'false');
      });
    });
  });
  $('a').removeClass('waves-effect waves-light');

  // bootstrap-toc
  if ($('#toc-sidebar').length) {
    // remove related publications years from the TOC
    $('.publications h2').each(function () {
      $(this).attr('data-toc-skip', '');
    });
    var navSelector = '#toc-sidebar';
    var $myNav = $(navSelector);
    Toc.init($myNav);
    $('body').scrollspy({
      target: navSelector,
    });
  }

  // add css to jupyter notebooks
  const cssLink = document.createElement('link');
  cssLink.href = '../css/jupyter.css';
  cssLink.rel = 'stylesheet';
  cssLink.type = 'text/css';

  let jupyterTheme = determineComputedTheme();

  $('.jupyter-notebook-iframe-container iframe').each(function () {
    $(this).contents().find('head').append(cssLink);

    if (jupyterTheme == 'dark') {
      $(this).bind('load', function () {
        $(this).contents().find('body').attr({
          'data-jp-theme-light': 'false',
          'data-jp-theme-name': 'JupyterLab Dark',
        });
      });
    }
  });

  // trigger popovers
  $('[data-toggle="popover"]').popover({
    trigger: 'hover',
  });
});
