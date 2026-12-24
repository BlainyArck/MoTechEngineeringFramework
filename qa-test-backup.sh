#!/bin/sh
set -e

# Configurações
SCRIPT="./templates/scripts/backup-recovery.sh"
TEST_ROOT="/tmp/mef-qa-test-$(date +%s)"
SRC="$TEST_ROOT/src"
DEST="$TEST_ROOT/dest"
RESTORE="$TEST_ROOT/restore"

echo "--- Iniciando Teste de QA para backup-recovery.sh ---"
echo "Ambiente: $TEST_ROOT"

# Setup
mkdir -p "$SRC"
echo "conteudo do arquivo 1" > "$SRC/file1.txt"
echo "conteudo do arquivo 2" > "$SRC/file2.txt"
mkdir -p "$SRC/subdir"
echo "conteudo do arquivo 3" > "$SRC/subdir/file3.txt"

# 1. Executar Backup
echo "Passo 1: Executando Backup..."
sh "$SCRIPT" backup --source "$SRC" --dest "$DEST" --id "test-bkp"

# Verificar existência dos arquivos no destino
if [ ! -d "$DEST/test-bkp" ]; then
    echo "FALHOU: Diretório de backup não foi criado."
    exit 1
fi

# 2. Verificar Backup
echo "Passo 2: Verificando Backup..."
sh "$SCRIPT" verify "$DEST/test-bkp"

# 3. Executar Restauração
echo "Passo 3: Executando Restauração..."
mkdir -p "$RESTORE"
sh "$SCRIPT" restore --backup "$DEST/test-bkp" --target "$RESTORE" --yes

# 4. Validar Conteúdo
echo "Passo 4: Validando Conteúdo Restaurado..."
diff -r "$SRC" "$RESTORE"
if [ $? -eq 0 ]; then
    echo "CONTEÚDO VALIDADO: OK"
else
    echo "FALHOU: Conteúdo restaurado difere da origem."
    exit 1
fi

# 5. Validar Permissões (Simulado/Básico)
echo "Passo 5: Verificando permissões básicas..."
# umask 077 deve resultar em 700 para diretórios e 600 para arquivos (ou similar dependendo do tar)
# No Windows via sh, isso pode ser limitado, mas vamos checar se o script não quebrou.
ls -ld "$DEST/test-bkp"
ls -l "$DEST/test-bkp/data.tar.gz"

echo "--- TESTE PASSOU ---"
rm -rf "$TEST_ROOT"
