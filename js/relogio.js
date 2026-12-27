/* Orquestra o relógio: renderização, sincronização e módulos auxiliares. */
(function () {
  'use strict';

  const TZ = 'America/Sao_Paulo';
  const elHora = document.getElementById('hora');
  const elData = document.getElementById('data');
  const elStatus = document.getElementById('status');

  const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const fmtData = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  let ultimaData = '';

  function desenhar() {
    const agora = HoraSP.agora();
    const [h, m, s] = fmtHora.format(agora).split(':');
    elHora.innerHTML = `${h}<span class="dois-pontos">:</span>${m}<span class="seg">${s}</span>`;
    const bruta = fmtData.format(agora);
    const data = bruta.charAt(0).toUpperCase() + bruta.slice(1); // só a 1ª letra maiúscula
    if (data !== ultimaData) { elData.textContent = data; ultimaData = data; }
    // alinha ao próximo segundo real
    setTimeout(desenhar, 1000 - (agora.getTime() % 1000) + 5);
  }

  let retry;
  HoraSP.aoSincronizar((r) => {
    clearTimeout(retry);
    if (!r.ok) retry = setTimeout(HoraSP.sincronizar, 20000);
    elStatus.className = 'status ' + (r.ok ? 'ok' : 'erro');
    elStatus.lastElementChild.textContent = r.ok
      ? `Hora certa (${r.fonte})`
      : 'Sem conexão com a API — usando relógio do dispositivo';
  });

  HoraSP.sincronizar();
  setInterval(HoraSP.sincronizar, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) HoraSP.sincronizar(); });

  desenhar();
  FundoAleatorio.iniciar(document.getElementById('fundo'));
  Controles.iniciar();
})();
