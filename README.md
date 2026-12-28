# Portal de Matemática — Prof. Diogo Pelaes

Site estático simples e moderno para disponibilizar aulas, listas de exercícios e ferramentas pedagógicas para alunos do Ensino Médio.

## Estrutura do Projeto

```text
.
├── .agents/
│   └── rules/
│       └── style-guide-dark-orange.md   # Guia visual (tema escuro + laranja)
├── css/                                 # Folhas de estilo
├── deploy/
│   ├── Caddyfile.diogo                  # Bloco de configuração para o Caddy
│   └── diogo-drive.service              # Unit systemd do sincronizador
├── img/                                 # Imagens gerais do site
├── js/                                  # Scripts JavaScript e arquivos.json (cache em disco)
├── relogio/
│   └── img/                             # Imagens 01.png a 18.png do relógio
├── servidor_drive.py                    # Micro-serviço Python que atualiza js/arquivos.json sob demanda
├── GEMINI.md                            # Contexto principal para o agente de IA
└── README.md                            # Documentação do projeto
```

## Funcionalidades Principais

O conteúdo vem de uma **pasta pública do Google Drive** (ID em `servidor_drive.py`), **sem API e sem chave**. O micro-serviço `servidor_drive.py` lê a pasta em paralelo, mantém cache curto (30s) com fallback em disco (`js/arquivos.json`) e responde diretamente em `/js/arquivos.json` via Caddy:

- **Pasta principal** → vira um **card** na página inicial (ex.: Aulas, Listas), com o mesmo nome do Drive.
- **Subpasta** → vira um **botão** dentro do card; ao clicar, abre a página `arquivos.html` com a lista de arquivos.
- **Arquivos** → links para o Drive, com ícone Lucide conforme a extensão (pdf, docx, xlsx, pptx, imagens, vídeo, etc.).
- **Ferramentas** (card fixo): **Relógio** (`relogio/`), **Sorteio Pokémon** ([avalix.diogo.mat.br/sorteio](https://avalix.diogo.mat.br/sorteio/)) e **Acervo** ([acervo.diogo.mat.br](https://acervo.diogo.mat.br/)).

> Estrutura esperada no Drive: pastas principais → subpastas → apenas arquivos. Ordenação natural (`Lista 2` antes de `Lista 10`).

### Atualização automática (VPS + Caddy + systemd)
Sempre que alguém acessa o site e o cache de 30s expirou, o Caddy encaminha `/js/arquivos.json` para `servidor_drive.py` (porta `9007`), que sincroniza a pasta do Google Drive em paralelo, atualiza `js/arquivos.json` em disco e devolve a lista atualizada. Para forçar atualização imediata sem aguardar o TTL, acesse `/js/arquivos.json?atualizar=1`.

## Tecnologias de Interface

- **Ícones — [Lucide](https://lucide.dev/)**: toda a iconografia do site (página inicial e relógio) usa a biblioteca Lucide, carregada via CDN (`https://unpkg.com/lucide@latest/dist/umd/lucide.min.js`). Para usar um ícone, basta escrever `<i data-lucide="nome-do-icone"></i>` no HTML; o script `lucide.createIcons()` converte em SVG. Ícones criados dinamicamente via JS devem chamar `lucide.createIcons()` após inserir o elemento. Catálogo de nomes: <https://lucide.dev/icons>.
- **Fontes — [Google Fonts](https://fonts.google.com/)**: carregadas no `<head>` de cada página.
  - **Plus Jakarta Sans** (400–800): fonte principal de todo o site (variável CSS `--fonte`).
  - **Space Grotesk** (500, 700): números do relógio (variável CSS `--fonte-numeros`).
  - Para trocar uma fonte, altere o `<link>` do Google Fonts nas páginas e as variáveis em `css/base.css`.
- **Hora certa (relógio)**: sincronizada via API pública de São Paulo (`timeapi.io`, com reserva na Cloudflare). Ver `js/relogio-hora.js`.
## Publicação

Hospedado em VPS Linux (`/var/www/diogo`) com **Caddy** servindo os arquivos estáticos e fazendo proxy reverso de `/js/arquivos.json` para `servidor_drive.py` (gerenciado por `systemd` em `deploy/diogo-drive.service`).
