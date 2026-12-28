# Contexto do Projeto — Site Prof. Diogo Pelaes

## Visão Geral
Site estático (HTML5, CSS3 e JavaScript puro, sem frameworks pesados ou build steps obrigatórios) para disponibilizar materiais de Matemática do Ensino Médio (1ª, 2ª e 3ª Série) e ferramentas de sala de aula.
O site é hospedado em servidor estático (GitHub Pages com arquivo `CNAME`).

## Estrutura de Pastas Existente
- `css/` — arquivos CSS (usar variáveis do guia de estilos em `.agents/rules/style-guide-dark-orange.md`).
- `js/` — scripts JavaScript e eventuais arquivos JSON de índice.
- `img/` — imagens gerais, ícones e favicon.
- `relogio/` — ferramenta de relógio do próprio site.
  - `relogio/img/` — contém as imagens `01.png` até `18.png`.

## Arquitetura da Página Inicial (`index.html`)
Layout limpo, responsivo (mobile-first) e direto ao ponto, contendo **3 cards principais**:

1. **Card 1 — Aulas**
   - Links/botões para `1ª Série`, `2ª Série` e `3ª Série`.
   - Ao acessar uma série, exibir a lista ordenada (alfabética/numérica) dos arquivos presentes na respectiva pasta (`docs/aulas/1_serie/`, etc.) com opção de abrir/baixar o PDF.

2. **Card 2 — Listas**
   - Links/botões para `1ª Série`, `2ª Série` e `3ª Série`.
   - Ao acessar uma série, exibir a lista ordenada dos arquivos presentes na respectiva pasta (`docs/listas/1_serie/`, etc.).

3. **Card 3 — Ferramentas**
   - **Relógio**: link interno para a página do relógio (`/relogio/` ou `relogio/index.html`).
   - **Sorteio Pokémon**: link externo para `https://avalix.diogo.mat.br/sorteio/` (abrir em nova aba com `target="_blank" rel="noopener noreferrer"`).

## Regras Técnicas Importantes
- **Listagem de arquivos em site estático**: Como o GitHub Pages não permite listar diretórios diretamente pelo navegador, utilize um arquivo manifesto (ex.: `js/arquivos.json`) para armazenar os nomes dos PDFs de cada pasta, acompanhado de um pequeno script PowerShell para atualizar esse JSON automaticamente sempre que novos PDFs forem adicionados.
- **Ordenação**: Sempre ordenar os arquivos usando ordenação natural (`localeCompare` com `{ numeric: true }`) para que `Lista 2` venha antes de `Lista 10`.
- **Identidade Visual**: Seguir rigorosamente o tema escuro com acentos em laranja definido em `.agents/rules/style-guide-dark-orange.md`.
- **Idioma**: Toda a interface, textos, comentários e mensagens ao usuário devem estar em **Português do Brasil (pt-BR)**.
- **Acessibilidade e Performance**: HTML semântico, alto contraste, carregamento rápido e navegação simples tanto no celular quanto em projetores de sala de aula.

## Ícones e Fontes
- **Ícones**: usar sempre **Lucide** (CDN `https://unpkg.com/lucide@latest/dist/umd/lucide.min.js`) com `<i data-lucide="nome"></i>` e `lucide.createIcons()`. Não usar emojis nem SVGs inline avulsos como ícones.
- **Fontes**: **Google Fonts** — Plus Jakarta Sans (site) e Space Grotesk (números do relógio), definidas em `--fonte` e `--fonte-numeros` em `css/base.css`.

## Conteúdo via Google Drive (substitui a pasta docs/)
- Pasta pública raiz: `https://drive.google.com/drive/folders/1v49uuV6QQ6FwDaeGJteNiSJul7sp7wti`. **Sem API/chave**: `servidor_drive.py` (rodando via `systemd` na porta `9007`, atrás do Caddy em `/js/arquivos.json`) lê as pastas em paralelo com cache curto (30s) e fallback em disco (`js/arquivos.json`); `js/drive.js` e `js/index.js` montam a interface a partir dele.
- Pasta principal = card; subpasta = botão; arquivos = links com ícone Lucide por extensão. Nomes vêm do Drive. A pasta `docs/` foi removida.
