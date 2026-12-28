#!/usr/bin/env bash
# Script temporário para o primeiro deploy de diogo.mat.br no VPS.
# Pré-requisitos já prontos no VPS:
#   - Acesso ao GitHub configurado
#   - Caddyfile já atualizado
#   - /etc/systemd/system/diogo-drive.service já criado
#
# Local no VPS: /var/www/primeiro_deploy_diogo.sh
# Uso no VPS: chmod +x /var/www/primeiro_deploy_diogo.sh && /var/www/primeiro_deploy_diogo.sh && rm /var/www/primeiro_deploy_diogo.sh
set -euo pipefail

APP_DIR="/var/www/diogo"
REPO_URL="git@github.com:diogopelaes/diogo.git"
BRANCH="master"
SERVICE="diogo-drive"

echo "==> 1. Verificando Python 3 no VPS..."
python3 --version

echo "==> 2. Preparando diretório $APP_DIR..."
sudo mkdir -p /var/www
if [ ! -d "$APP_DIR/.git" ]; then
  sudo mkdir -p "$APP_DIR"
  sudo chown "$USER:$USER" "$APP_DIR"
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
else
  echo "Repositório já existe em $APP_DIR. Atualizando..."
  git -C "$APP_DIR" checkout -- js/arquivos.json 2>/dev/null || true
  git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
fi

echo "==> 3. Ajustando permissões..."
chmod +x "$APP_DIR/deploy.sh"
sudo chown -R www-data:www-data "$APP_DIR/js"
sudo chmod -R u+rwX,g+rwX,o+rX "$APP_DIR/js"

echo "==> 4. Garantindo diretório de log do Caddy..."
sudo mkdir -p /var/log/caddy
sudo chown -R caddy:caddy /var/log/caddy 2>/dev/null || true

echo "==> 5. Ativando e iniciando serviço $SERVICE..."
sudo systemctl daemon-reload
sudo systemctl enable --now "$SERVICE"
sudo systemctl restart "$SERVICE"

echo "==> 6. Recarregando Caddy..."
sudo systemctl reload caddy

echo "==> 7. Validando serviço na porta 9007..."
sleep 1
sudo systemctl is-active --quiet "$SERVICE" && echo "Serviço $SERVICE: ATIVO"
echo -n "Healthcheck: "
curl -fsS http://127.0.0.1:9007/health
echo ""

echo "Sincronizando lista inicial do Google Drive..."
curl -fsS "http://127.0.0.1:9007/js/arquivos.json?atualizar=1" >/dev/null
echo "Sincronização OK! Arquivo $APP_DIR/js/arquivos.json atualizado."

echo ""
echo "Primeiro deploy concluído com sucesso!"
echo "Você já pode apagar este script temporário e usar $APP_DIR/deploy.sh nas próximas atualizações."
