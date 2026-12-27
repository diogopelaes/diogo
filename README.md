# Portal de Matemática — Prof. Diogo Pelaes

Site estático simples e moderno para disponibilizar aulas, listas de exercícios e ferramentas pedagógicas para alunos do Ensino Médio.

## Estrutura do Projeto

```text
.
├── .agents/
│   └── rules/
│       └── style-guide-dark-orange.md   # Guia visual (tema escuro + laranja)
├── css/                                 # Folhas de estilo
├── img/                                 # Imagens gerais do site
├── js/                                  # Scripts JavaScript e arquivos.json (gerado)
├── relogio/
│   └── img/                             # Imagens 01.png a 18.png do relógio
├── atualizar-drive.ps1 / .sh            # Gera js/arquivos.json a partir do Drive e envia ao GitHub
├── CNAME                                # Domínio customizado (GitHub Pages)
├── GEMINI.md                            # Contexto principal para o agente de IA
└── README.md                            # Documentação do projeto
```

## Funcionalidades Principais

O conteúdo vem de uma **pasta pública do Google Drive** (ID em `atualizar-drive.ps1`), **sem API e sem chave**. Um script lê a pasta e gera `js/arquivos.json`, que o site carrega:

- **Pasta principal** → vira um **card** na página inicial (ex.: Aulas, Listas), com o mesmo nome do Drive.
- **Subpasta** → vira um **botão** dentro do card; ao clicar, abre a página `arquivos.html` com a lista de arquivos.
- **Arquivos** → links para o Drive, com ícone Lucide conforme a extensão (pdf, docx, xlsx, pptx, imagens, vídeo, etc.).
- **Ferramentas** (card fixo): **Relógio** (`relogio/`) e **Sorteio Pokémon** ([avalix.diogo.mat.br/sorteio](https://avalix.diogo.mat.br/sorteio/)).

> Estrutura esperada no Drive: pastas principais → subpastas → apenas arquivos. Ordenação natural (`Lista 2` antes de `Lista 10`).

### Atualizar a lista de arquivos
Sempre que mudar algo no Drive, rode na raiz do projeto:

```powershell
.\atualizar-drive.ps1     # Windows (PowerShell)
```
```bash
./atualizar-drive.sh      # Linux/macOS/Git Bash (precisa de curl e perl)
```

O script gera `js/arquivos.json` e faz **commit e push somente desse arquivo**, sem perguntar nada (se não houve mudança, não envia nada). O GitHub Pages publica sozinho em seguida. É preciso ter o `git` já autenticado na máquina.

## Tecnologias de Interface

- **Ícones — [Lucide](https://lucide.dev/)**: toda a iconografia do site (página inicial e relógio) usa a biblioteca Lucide, carregada via CDN (`https://unpkg.com/lucide@latest/dist/umd/lucide.min.js`). Para usar um ícone, basta escrever `<i data-lucide="nome-do-icone"></i>` no HTML; o script `lucide.createIcons()` converte em SVG. Ícones criados dinamicamente via JS devem chamar `lucide.createIcons()` após inserir o elemento. Catálogo de nomes: <https://lucide.dev/icons>.
- **Fontes — [Google Fonts](https://fonts.google.com/)**: carregadas no `<head>` de cada página.
  - **Plus Jakarta Sans** (400–800): fonte principal de todo o site (variável CSS `--fonte`).
  - **Space Grotesk** (500, 700): números do relógio (variável CSS `--fonte-numeros`).
  - Para trocar uma fonte, altere o `<link>` do Google Fonts nas páginas e as variáveis em `css/base.css`.
- **Hora certa (relógio)**: sincronizada via API pública de São Paulo (`timeapi.io`, com reserva na Cloudflare). Ver `js/relogio-hora.js`.
## Publicação

Projeto estático (HTML, CSS e JavaScript puro), hospedado via **GitHub Pages** com domínio próprio configurado no arquivo `CNAME`.
