/* Fonte A−/A+, tela cheia e ocultar controles por inatividade. */
(function (global) {
  'use strict';

  const MIN = 0.5, MAX = 2.0, PASSO = 0.1, CHAVE = 'relogio-escala';

  function iniciar() {
    const raiz = document.documentElement;
    let escala = parseFloat(localStorage.getItem(CHAVE)) || 1;

    const aplicar = () => {
      escala = Math.min(MAX, Math.max(MIN, Math.round(escala * 10) / 10));
      raiz.style.setProperty('--escala', escala);
      localStorage.setItem(CHAVE, escala);
    };
    aplicar();

    document.getElementById('mais').addEventListener('click', () => { escala += PASSO; aplicar(); });
    document.getElementById('menos').addEventListener('click', () => { escala -= PASSO; aplicar(); });

    const alternarTela = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else raiz.requestFullscreen?.().catch(() => {});
    };
    const btnTela = document.getElementById('tela-cheia');
    btnTela.addEventListener('click', alternarTela);
    document.addEventListener('fullscreenchange', () => {
      const nome = document.fullscreenElement ? 'minimize' : 'maximize';
      btnTela.innerHTML = '<i data-lucide="' + nome + '" aria-hidden="true"></i>';
      window.lucide?.createIcons();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'f' || e.key === 'F') alternarTela();
      else if (e.key === '+' || e.key === '=') { escala += PASSO; aplicar(); }
      else if (e.key === '-') { escala -= PASSO; aplicar(); }
    });

    // Esconde controles após 4s sem movimento
    let timer;
    const acordar = () => {
      document.body.classList.remove('ocioso');
      clearTimeout(timer);
      timer = setTimeout(() => document.body.classList.add('ocioso'), 4000);
    };
    ['mousemove', 'touchstart', 'keydown', 'click'].forEach((ev) => document.addEventListener(ev, acordar, { passive: true }));
    acordar();
    window.lucide?.createIcons();
  }

  global.Controles = { iniciar };
})(window);
