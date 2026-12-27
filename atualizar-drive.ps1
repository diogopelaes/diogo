# Gera js/arquivos.json a partir da pasta pública do Google Drive (sem API e sem chave).
# Estrutura esperada: pastas principais -> subpastas -> arquivos.
# Uso: .\atualizar-drive.ps1   (depois publique o js/arquivos.json no GitHub)
$ErrorActionPreference = 'Stop'
$PastaRaiz = '1v49uuV6QQ6FwDaeGJteNiSJul7sp7wti'
$raiz = $PSScriptRoot

function Ler-Pasta([string]$id) {
    $url = "https://drive.google.com/embeddedfolderview?id=$id"
    $html = $null
    foreach ($t in 1..3) {
        try { $html = (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 30).Content; break }
        catch { if ($t -eq 3) { throw "Falha ao ler a pasta $id : $($_.Exception.Message)" }; Start-Sleep 2 }
    }
    $itens = @()
    $rx = [regex]'(?s)<div class="flip-entry" id="entry-([^"]+)".*?<a href="([^"]+)".*?<div class="flip-entry-title">(.*?)</div>'
    foreach ($m in $rx.Matches($html)) {
        $itens += [pscustomobject]@{
            id    = $m.Groups[1].Value
            nome  = [System.Net.WebUtility]::HtmlDecode($m.Groups[3].Value).Trim()
            pasta = $m.Groups[2].Value -match '/folders/'
            url   = [System.Net.WebUtility]::HtmlDecode($m.Groups[2].Value)
        }
    }
    return $itens
}

# Ordenação natural (Lista 2 antes de Lista 10)
function Ordenar($lista) { $lista | Sort-Object { [regex]::Replace($_.nome, '\d+', { param($x) $x.Value.PadLeft(10, '0') }) } }

$pastas = @()
foreach ($p in Ordenar (Ler-Pasta $PastaRaiz | Where-Object pasta)) {
    Write-Host "Pasta: $($p.nome)" -ForegroundColor Cyan
    $subs = @()
    foreach ($s in Ordenar (Ler-Pasta $p.id | Where-Object pasta)) {
        $arqs = @(Ordenar (Ler-Pasta $s.id | Where-Object { -not $_.pasta }) | ForEach-Object {
            [ordered]@{ nome = $_.nome; url = $_.url }
        })
        Write-Host "  $($s.nome): $($arqs.Count) arquivo(s)"
        $subs += [ordered]@{ nome = $s.nome; arquivos = $arqs }
    }
    $pastas += [ordered]@{ nome = $p.nome; subpastas = $subs }
}

$saida = [ordered]@{ atualizado = (Get-Date).ToString('s'); pastas = $pastas }
$json = $saida | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText((Join-Path $raiz 'js\arquivos.json'), $json, (New-Object System.Text.UTF8Encoding $false))
Write-Host "js/arquivos.json atualizado." -ForegroundColor Green
