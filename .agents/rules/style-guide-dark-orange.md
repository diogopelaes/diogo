---
trigger: always_on
description: Guia de estilos, paleta de cores dark/laranja moderna e padrões visuais do site
---

# Guia de Estilos — Dark Orange Modern

Estética contemporânea em **Dark Mode** baseada em superfícies grafite profundas (nunca preto puro `#000000` no fundo principal), bordas sutis de 1px e acentos vibrantes em laranja.

## 1. Paleta de Cores

| Token CSS | Hex | Uso Principal |
| :--- | :--- | :--- |
| `--bg-base` | `#0B0C0E` | Fundo principal da página |
| `--bg-surface` | `#14161A` | Fundo de cards e containers |
| `--bg-elevated` | `#1C1F26` | Hover de cards, modais e menus |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Bordas padrão de cards e divisores |
| `--border-accent` | `rgba(255, 107, 0, 0.45)` | Bordas em foco ou hover |
| `--accent-primary` | `#FF6B00` | Botões principais, links ativos, ícones |
| `--accent-hover` | `#FF852D` | Estado hover de elementos laranja |
| `--accent-glow` | `rgba(255, 107, 0, 0.18)` | Brilho suave (glow) e badges |
| `--text-primary` | `#F4F5F7` | Títulos e texto principal |
| `--text-secondary` | `#9CA3AF` | Subtítulos, descrições e metadados |
| `--text-muted` | `#6B7280` | Rodapés e textos auxiliares |

## 2. Variáveis CSS (`:root`)

```css
:root {
  --bg-base: #0B0C0E;
  --bg-surface: #14161A;
  --bg-elevated: #1C1F26;

  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-accent: rgba(255, 107, 0, 0.45);

  --accent-primary: #FF6B00;
  --accent-hover: #FF852D;
  --accent-glow: rgba(255, 107, 0, 0.18);

  --text-primary: #F4F5F7;
  --text-secondary: #9CA3AF;
  --text-muted: #6B7280;

  --radius-md: 12px;
  --radius-lg: 18px;
  --transition-fast: 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

## 3. Diretrizes de Componentes
- **Cards**: Fundo `--bg-surface`, borda `1px solid var(--border-subtle)`, `border-radius: var(--radius-lg)`. No hover, elevar levemente (`translateY(-3px)`), mudar borda para `--border-accent` e aplicar sombra suave com `--accent-glow`.
- **Botões / Links de Série**: Visual limpo em pílula ou retângulo arredondado (`--radius-md`), alto contraste e área de toque confortável no celular (`min-height: 44px`).
- **Tipografia**: Fontes sans-serif modernas (`Inter`, `Plus Jakarta Sans` ou `system-ui`). Títulos com `font-weight: 700` e `letter-spacing: -0.02em`.
- **Listas de Arquivos**: Exibir cada PDF como um item clicável de largura total, com ícone de documento, nome legível e feedback visual imediato no hover.
