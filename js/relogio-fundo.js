/* Troca aleatória (sem repetir) das imagens de fundo, com transição suave. */
(function (global) {
  'use strict';

  const TOTAL = 18;
  const INTERVALO = 5 * 60 * 1000; // 5 minutos por imagem
  const caminho = (n) => `img/${String(n).padStart(2, '0')}.png`;

  const MAX_L = 720, MAX_A = 480, AMPLIAR = 1.6;

  // Ajusta o tamanho mantendo a proporção original (nunca distorce).
  function ajustar(img, container) {
    if (!img.naturalWidth) return;
    const l = Math.min(MAX_L, container.clientWidth);
    const a = Math.min(MAX_A, container.clientHeight);
    const f = Math.min(l / img.naturalWidth, a / img.naturalHeight, AMPLIAR);
    img.style.width = Math.round(img.naturalWidth * f) + 'px';
    img.style.height = Math.round(img.naturalHeight * f) + 'px';
  }

  function iniciar(container) {
    addEventListener('resize', () => container.querySelectorAll('img').forEach((i) => ajustar(i, container)));
    let fila = [];
    let ultima = 0;

    const proxima = () => {
      if (!fila.length) {
        fila = Array.from({ length: TOTAL }, (_, i) => i + 1);
        for (let i = fila.length - 1; i > 0; i--) {       // Fisher–Yates
          const j = Math.floor(Math.random() * (i + 1));
          [fila[i], fila[j]] = [fila[j], fila[i]];
        }
        if (fila[fila.length - 1] === ultima) fila.unshift(fila.pop()); // evita repetir na virada
      }
      ultima = fila.pop();
      return ultima;
    };

    function trocar() {
      const n = proxima();
      const img = new Image();
      img.alt = '';
      img.onload = () => {
        ajustar(img, container);
        container.appendChild(img);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          img.classList.add('ativa');
          container.querySelectorAll('img.ativa').forEach((el) => {
            if (el !== img) {
              el.classList.remove('ativa');
              setTimeout(() => el.remove(), 2200);
            }
          });
        }));
      };
      img.onerror = () => {};
      img.src = caminho(n);
    }

    trocar();
    setInterval(trocar, INTERVALO);
  }

  global.FundoAleatorio = { iniciar };
})(window);
