#!/usr/bin/env bash
# Deploy padrão de diogo.mat.br no VPS.
# Local no VPS: /var/www/diogo/deploy.sh
# Uso no VPS: chmod +x /var/www/diogo/deploy.sh && /var/www/diogo/deploy.sh
set -euo pipefail

APP_DIR="/var/www/diogo"
BRANCH="master"
SERVICE="diogo-drive"

cd "$APP_DIR"

echo "==> 1. Atualizando código (branch $BRANCH)..."
# Descarta alterações locais do cache em disco antes do pull
git checkout -- js/arquivos.json 2>/dev/null || true
git pull --ff-only origin "$BRANCH"

echo "==> 2. Garantindo permissões..."
chmod +x "$APP_DIR/deploy.sh"
sudo chown -R www-data:www-data "$APP_DIR/js"
sudo chmod -R u+rwX,g+rwX,o+rX "$APP_DIR/js"

echo "==> 3. Reiniciando serviço $SERVICE..."
sudo systemctl restart "$SERVICE"

echo "==> 4. Validando serviço..."
sleep 1
sudo systemctl is-active --quiet "$SERVICE" && echo "Serviço $SERVICE: ATIVO"
echo -n "Healthcheck: "
curl -fsS http://127.0.0.1:9007/health
echo ""

echo "Forçando atualização do Drive..."
curl -fsS "http://127.0.0.1:9007/js/arquivos.json?atualizar=1" >/dev/null

echo "Deploy concluído com sucesso!"
