/* Monta os cards da página inicial a partir de js/arquivos.json:
   pasta principal → card | subpasta → botão (link para arquivos.html). */
(function () {
  'use strict';

  const grade = document.getElementById('principal');
  const ancora = document.getElementById('ferramentas'); // cards entram antes dele
  const icones = () => window.lucide?.createIcons();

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
  const aviso = (texto) => el('p', 'vazio', texto);

  function montarCarregando() {
    const card = el('section', 'card card-carregando');
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    const cabecalho = el('div', 'carregando-cabecalho');
    const spinner = icone('loader-2');
    spinner.classList.add('girar');
    cabecalho.append(spinner, el('span', null, 'Atualizando materiais…'));

    const botoes = el('div', 'series');
    botoes.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i += 1) {
      botoes.appendChild(el('span', 'esqueleto'));
    }

    card.append(cabecalho, botoes);
    return card;
  }

  function montarCard(pasta) {
    const card = el('section', 'card card-dinamico');
    const titulo = el('h2');
    titulo.appendChild(icone('folder-open'));
    titulo.appendChild(document.createTextNode(pasta.nome));
    const botoes = el('div', 'series');
    card.append(titulo, botoes);
    grade.insertBefore(card, ancora);

    if (!pasta.subpastas.length) botoes.replaceWith(aviso('Nenhuma pasta aqui ainda.'));
    pasta.subpastas.forEach((sub) => {
      const q = new URLSearchParams({ pasta: pasta.nome, sub: sub.nome });
      const a = el('a', 'btn', sub.nome);
      a.href = 'arquivos.html?' + q;
      botoes.appendChild(a);
    });
  }

  async function iniciar() {
    const carregando = montarCarregando();
    grade.insertBefore(carregando, ancora);
    icones();

    try {
      const dados = await Drive.carregar();
      carregando.remove();
      dados.pastas.forEach(montarCard);
    } catch (e) {
      carregando.remove();
      const card = el('section', 'card card-dinamico');
      card.appendChild(aviso('Não foi possível carregar os materiais.'));
      grade.insertBefore(card, ancora);
    }
    icones();
  }

  iniciar();
})();
