/* Lê o manifesto js/arquivos.json (atualizado automaticamente por servidor_drive.py) e fornece utilitários. */
(function (global) {
  'use strict';

  async function carregar() {
    const resp = await fetch('js/arquivos.json', { cache: 'no-cache' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  }

  // ---- Ícones por extensão (nomes Lucide) ----
  const POR_EXTENSAO = {
    pdf: 'file-text', txt: 'file-text', md: 'file-text', rtf: 'file-text',
    doc: 'file-type', docx: 'file-type', odt: 'file-type',
    xls: 'file-spreadsheet', xlsx: 'file-spreadsheet', csv: 'file-spreadsheet', ods: 'file-spreadsheet',
    ppt: 'presentation', pptx: 'presentation', odp: 'presentation', pps: 'presentation', ppsx: 'presentation',
    png: 'file-image', jpg: 'file-image', jpeg: 'file-image', gif: 'file-image', webp: 'file-image', svg: 'file-image',
    mp4: 'file-video', mov: 'file-video', avi: 'file-video', mkv: 'file-video', webm: 'file-video',
    mp3: 'file-audio', wav: 'file-audio', ogg: 'file-audio', m4a: 'file-audio',
    zip: 'file-archive', rar: 'file-archive', '7z': 'file-archive',
    ggb: 'shapes', html: 'file-code', js: 'file-code', json: 'file-code', py: 'file-code',
  };

  function extensao(nome) {
    const i = nome.lastIndexOf('.');
    return i > 0 && i < nome.length - 1 ? nome.slice(i + 1).toLowerCase() : '';
  }
  const iconeDe = (arq) => POR_EXTENSAO[extensao(arq.nome)] || 'file';
  const semExtensao = (arq) => (extensao(arq.nome) ? arq.nome.slice(0, arq.nome.lastIndexOf('.')) : arq.nome);

  // Link de download direto (sem abrir no navegador)
  function linkDownload(arq) {
    const m = /\/d\/([^/?]+)/.exec(arq.url) || /[?&]id=([^&]+)/.exec(arq.url);
    return m ? 'https://drive.google.com/uc?export=download&id=' + m[1] : arq.url;
  }

  global.Drive = { carregar, linkDownload, iconeDe, extensao, semExtensao };
})(window);
