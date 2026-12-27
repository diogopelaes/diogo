/* Hora certa de São Paulo via API, com fallback e ressincronização.
   Guarda o desvio (servidor − relógio local) e usa performance.now() para
   continuar preciso mesmo se o relógio do computador estiver errado. */
(function (global) {
  'use strict';

  // Várias fontes, na ordem de preferência (todas com CORS liberado).
  const FONTES = [
    {
      nome: 'timeapi.io',
      url: 'https://timeapi.io/api/Time/current/zone?timeZone=America/Sao_Paulo',
      // Hora local de SP (UTC-3, sem horário de verão desde 2019)
      ler: (j) => {
        const [base, frac = '0'] = j.dateTime.split('.');
        return Date.parse(base + '-03:00') + Number(frac.slice(0, 3).padEnd(3, '0'));
      },
    },
    {
      nome: 'timeapi.io v1',
      url: 'https://timeapi.io/api/v1/timezone/zone?timeZone=America/Sao_Paulo',
      ler: (j) => Date.parse(j.local_time.replace(/(\.\d{3})\d+/, '$1')),
    },
    {
      nome: 'Cloudflare',
      url: 'https://www.cloudflare.com/cdn-cgi/trace',
      texto: true,
      // Precisão de 1 s; usada apenas como reserva
      ler: (t) => Number(/ts=([\d.]+)/.exec(t)[1]) * 1000 + 500,
    },
  ];

  let desvio = 0;          // ms
  let sincronizado = false;
  let ouvinte = () => {};

  async function buscar(fonte) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const inicio = performance.now();
    try {
      const resp = await fetch(fonte.url, { cache: 'no-store', signal: ctrl.signal });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const servidor = fonte.ler((fonte.texto ? await resp.text() : await resp.json()));
      if (!Number.isFinite(servidor)) throw new Error('Resposta inválida');
      const latencia = (performance.now() - inicio) / 2; // compensa metade do trajeto
      return servidor + latencia - Date.now();
    } finally {
      clearTimeout(t);
    }
  }

  async function sincronizar() {
    for (const fonte of FONTES) {
      try {
        desvio = await buscar(fonte);
        sincronizado = true;
        ouvinte({ ok: true, fonte: fonte.nome, desvio });
        return;
      } catch (_) { /* tenta a próxima */ }
    }
    ouvinte({ ok: false, fonte: null, desvio });
  }

  const agora = () => new Date(Date.now() + desvio);

  global.HoraSP = {
    agora,
    sincronizar,
    aoSincronizar: (fn) => (ouvinte = fn),
    estaSincronizado: () => sincronizado,
  };
})(window);
