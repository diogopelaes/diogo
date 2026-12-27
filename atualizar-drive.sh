#!/usr/bin/env bash
# Gera js/arquivos.json a partir da pasta pública do Google Drive (sem API e sem chave),
# e faz commit + push somente desse arquivo, sem perguntar nada.
# Requisitos: bash, curl, perl, git.   Uso: ./atualizar-drive.sh
set -euo pipefail

PASTA_RAIZ='1v49uuV6QQ6FwDaeGJteNiSJul7sp7wti'
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SAIDA="$RAIZ/js/arquivos.json"
export GIT_TERMINAL_PROMPT=0

# Lê uma pasta e imprime linhas "tipo<TAB>id<TAB>nome<TAB>url" (tipo: P = pasta, A = arquivo)
ler_pasta() {
  local html
  html="$(curl -fsSL --retry 3 --max-time 30 "https://drive.google.com/embeddedfolderview?id=$1")"
  printf '%s' "$html" | perl -0777 -CSDA -ne '
    use utf8;
    sub dec { my $s = shift;
      $s =~ s/&#(\d+);/chr($1)/ge; $s =~ s/&#x([0-9a-fA-F]+);/chr(hex($1))/ge;
      $s =~ s/&lt;/</g; $s =~ s/&gt;/>/g; $s =~ s/&quot;/"/g; $s =~ s/&#39;/\x27/g; $s =~ s/&amp;/&/g; return $s; }
    while (m{<div class="flip-entry" id="entry-([^"]+)".*?<a href="([^"]+)".*?<div class="flip-entry-title">(.*?)</div>}sg) {
      my ($id, $url, $nome) = ($1, dec($2), dec($3)); $nome =~ s/^\s+|\s+$//g;
      print(($url =~ m{/folders/} ? "P" : "A"), "\t$id\t$nome\t$url\n");
    }'
}

# Ordenação natural (Lista 2 antes de Lista 10) pela 3ª coluna (nome)
ordenar() {
  perl -CSDA -e '
    use utf8;
    my @l = <STDIN>;
    sub k { my $n = (split /\t/, shift)[2]; $n =~ s/(\d+)/sprintf("%010d",$1)/ge; lc $n }
    print sort { k($a) cmp k($b) } @l;'
}

json_str() { perl -CSDA -e 'use utf8; my $s = shift; $s =~ s/(["\\])/\\$1/g; $s =~ s/\t/\\t/g; print "\"$s\""' -- "$1"; }

pastas_json=""
while IFS=$'\t' read -r _ id nome _; do
  echo "Pasta: $nome"
  subs_json=""
  while IFS=$'\t' read -r _ sid snome _; do
    arqs_json=""; n=0
    while IFS=$'\t' read -r _ _ anome aurl; do
      item="            { \"nome\": $(json_str "$anome"), \"url\": $(json_str "$aurl") }"
      arqs_json+="${arqs_json:+,
}$item"; n=$((n+1))
    done < <(ler_pasta "$sid" | awk -F'\t' '$1=="A"' | ordenar)
    echo "  $snome: $n arquivo(s)"
    sub="        { \"nome\": $(json_str "$snome"), \"arquivos\": [
$arqs_json
        ] }"
    subs_json+="${subs_json:+,
}$sub"
  done < <(ler_pasta "$id" | awk -F'\t' '$1=="P"' | ordenar)
  pasta="    { \"nome\": $(json_str "$nome"), \"subpastas\": [
$subs_json
    ] }"
  pastas_json+="${pastas_json:+,
}$pasta"
done < <(ler_pasta "$PASTA_RAIZ" | awk -F'\t' '$1=="P"' | ordenar)

printf '{\n  "pastas": [\n%s\n  ]\n}\n' "$pastas_json" > "$SAIDA"
echo "js/arquivos.json atualizado."

# ---- Commit e push apenas do js/arquivos.json (não interativo) ----
cd "$RAIZ"
git add -- js/arquivos.json
if git diff --cached --quiet -- js/arquivos.json; then
  echo "Sem mudanças no Drive. Nada para enviar."
else
  git commit --only -m 'Atualiza lista de arquivos do Drive' -- js/arquivos.json >/dev/null
  if ! git push >/dev/null 2>&1; then
    git pull --rebase --autostash >/dev/null 2>&1 || true
    git push >/dev/null 2>&1 || { echo "Commit feito, mas o push falhou. Verifique conexão/credenciais."; exit 1; }
  fi
  echo "Commit e push de js/arquivos.json concluídos."
fi
