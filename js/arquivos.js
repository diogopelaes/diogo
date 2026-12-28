/* Lista os arquivos de uma subpasta: arquivos.html?pasta=Aulas&sub=1ª%20Série */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const nomePasta = params.get('pasta') || '';
  const nomeSub = params.get('sub') || '';
  const ul = document.getElementById('lista');

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function icone(nome) {
    const i = document.createElement('i');
    i.setAttribute('data-lucide', nome);
    i.setAttribute('aria-hidden', 'true');
    return i;
  }
  const aviso = (t) => { ul.replaceChildren(el('li', 'vazio', t)); ul.style.display = 'block'; };

  function mostrarCarregando() {
    const status = el('li', 'carregando-lista');
    status.setAttribute('role', 'status');
    const spinner = icone('loader-2');
    spinner.classList.add('girar');
    status.append(spinner, el('span', null, 'Carregando arquivos…'));

    const itens = [status];
    for (let i = 0; i < 3; i += 1) {
      const sk = el('li', 'esqueleto-item');
      sk.setAttribute('aria-hidden', 'true');
      itens.push(sk);
    }
    ul.replaceChildren(...itens);
    window.lucide?.createIcons();
  }

  async function iniciar() {
    document.getElementById('pasta').textContent = nomePasta;
    document.getElementById('titulo').textContent = nomeSub || 'Arquivos';
    document.title = `${nomeSub} — ${nomePasta} — Prof. Diogo Pelaes`;

    mostrarCarregando();

    try {
      const dados = await Drive.carregar();
      const sub = dados.pastas.find((p) => p.nome === nomePasta)?.subpastas.find((s) => s.nome === nomeSub);
      if (!sub) aviso('Pasta não encontrada.');
      else if (!sub.arquivos.length) aviso('Nenhum arquivo nesta pasta.');
      else {
        ul.replaceChildren();
        sub.arquivos.forEach((arq, n) => {
          const li = el('li');
          const a = el('a');
          a.href = Drive.linkDownload(arq);
          a.setAttribute('download', arq.nome);
          a.style.animationDelay = Math.min(n, 20) * 25 + 'ms';
          a.appendChild(icone(Drive.iconeDe(arq)));
          a.appendChild(el('span', 'nome', Drive.semExtensao(arq)));
          const ext = Drive.extensao(arq.nome);
          if (ext) a.appendChild(el('span', 'ext', ext));
          li.appendChild(a);
          ul.appendChild(li);
        });
      }
    } catch (e) {
      aviso('Não foi possível carregar os materiais.');
    }
    window.lucide?.createIcons();
  }

  window.lucide?.createIcons();
  iniciar();
})();
