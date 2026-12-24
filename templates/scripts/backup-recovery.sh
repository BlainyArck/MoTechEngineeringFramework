#!/bin/sh
# MoTech Engineering Framework (MEF) — Template de Backup e Recuperação Idempotente
# Compatível com POSIX sh. Destinado a automação R4 (Reliability/Rollback).
# 
# Uso: backup-recovery.sh [comando] [argumentos]
# Comandos:
#   backup  --source <dir> --dest <dir> [--tier <daily|weekly|monthly>] [--id <id>] [--force]
#   restore --backup <dir> --target <dir> [--yes] [--replace-target]
#   verify  --backup <dir>
#   prune   --dest <dir> --tier <tier> --keep <n> [--dry-run|--apply --yes]
#
# Regras de Negócio: idempotência SHA-256, metadados JSON, snapshot pré-restauração.
# Restrição: Proibida execução direta em produção sem aprovação humana e backup verificado.

set -e

# Segurança: umask 077 garante permissões restritas (700/600) para novos arquivos e diretórios.
umask 077

# --- Configurações Iniciais ---
VERSION="1.1.0"
LOG_FILE="${BACKUP_LOG_FILE:-/tmp/mef-backup-recovery.log}"
TIMESTAMP=$(date -u +'%Y-%m-%dT%H:%M:%SZ')
TIMESTAMP_FILE=$(date -u +'%Y%m%dT%H%M%SZ')

# --- Funções Utilitárias (POSIX) ---
log() {
    printf "[%s] %s\n" "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$1" | tee -a "$LOG_FILE"
}

fail() { log "ERRO: $1"; exit 1; }

check_binary() {
    command -v "$1" >/dev/null 2>&1 || fail "Binário não encontrado: $1"
}

check_binary "sha256sum" || check_binary "shasum" # Tratar ambiente macOS vs Linux

get_checksum() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | cut -d ' ' -f 1
    else
        shasum -a 256 "$1" | cut -d ' ' -f 1
    fi
}

get_metadata_field() {
    # Extrai valor de campo string simples de metadata.json (POSIX, sem jq).
    [ -f "$2" ] || return 1
    grep -E "^[[:space:]]*\"$1\"[[:space:]]*:" "$2" | head -n 1 |
        sed 's/.*:[[:space:]]*"\([^"]*\)".*/\1/'
}

normalize_timestamp() {
    # Normaliza ISO-8601 (2026-12-24T12:00:00Z) ou compacto (20261224T120000Z) para ordenação léxica.
    printf '%s' "$1" | tr -d ':-' | tr '[:lower:]' '[:upper:]'
}

# --- Lógica de Negócio ---

do_verify() {
    local bkp_dir="$1"
    [ -d "$bkp_dir" ] || fail "Diretório de backup não existe: $bkp_dir"
    [ -f "$bkp_dir/data.tar.gz" ] || fail "Payload ausente: $bkp_dir/data.tar.gz"
    [ -f "$bkp_dir/checksum.sha256" ] || fail "Checksum ausente: $bkp_dir/checksum.sha256"
    [ -f "$bkp_dir/metadata.json" ] || fail "Metadados ausentes: $bkp_dir/metadata.json"

    local expected=$(cat "$bkp_dir/checksum.sha256")
    local actual=$(get_checksum "$bkp_dir/data.tar.gz")

    if [ "$expected" != "$actual" ]; then
        fail "Integridade violada! Esperado $expected, obtido $actual"
    fi
    log "Verificação concluída: Integridade íntegra."
}

do_backup() {
    local source="" dest="" tier="daily" id="" force=0
    # Parsing simplificado para POSIX sh
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --source) source="$2"; shift 2 ;;
            --dest) dest="$2"; shift 2 ;;
            --tier) tier="$2"; shift 2 ;;
            --id) id="$2"; shift 2 ;;
            --force) force=1; shift 1 ;;
            *) shift 1 ;;
        esac
    done

    [ -d "$source" ] || fail "Fonte inválida: $source"
    [ -n "$dest" ] || fail "Destino não especificado."
    [ -d "$dest" ] || mkdir -p "$dest"

    # Nome do artefato: idempotência por ID ou timestamp
    [ -n "$id" ] || id="${tier}_${TIMESTAMP_FILE}"
    local bkp_path="$dest/$id"

    if [ -d "$bkp_path" ] && [ "$force" -eq 0 ]; then
        log "Atenção: Backup '$id' já existe. Verificando integridade..."
        do_verify "$bkp_path" && { log "Idempotência: Backup existente é íntegro. No-op."; return 0; }
        fail "Backup existente corrompido. Use --force para substituir (Cuidado: R4)."
    fi

    log "Iniciando backup [$tier]: $source -> $bkp_path"
    local tmp_dir="/tmp/mef-bkp-$TIMESTAMP_FILE"
    mkdir -p "$tmp_dir"

    # Captura de Payload (Substituir para BDs: pg_dump, gcloud, etc.)
    tar -czf "$tmp_dir/data.tar.gz" -C "$source" .
    
    local csum=$(get_checksum "$tmp_dir/data.tar.gz")
    echo "$csum" > "$tmp_dir/checksum.sha256"
    
    cat > "$tmp_dir/metadata.json" <<EOF
{
  "id": "$id",
  "timestamp": "$TIMESTAMP",
  "source": "$source",
  "checksum": "$csum",
  "version": "$VERSION",
  "environment": "${ENV:-unknown}",
  "tier": "$tier",
  "script": "backup-recovery.sh"
}
EOF

    # Promoção Atômica
    [ -d "$bkp_path" ] && rm -rf "$bkp_path"
    mv "$tmp_dir" "$bkp_path"
    chmod 700 "$bkp_path" && chmod 600 "$bkp_path"/*
    
    log "Backup concluído: $bkp_path (SHA256: $csum)"
}

do_restore() {
    local bkp_dir="" target="" confirmed=0 replace=0
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --backup) bkp_dir="$2"; shift 2 ;;
            --target) target="$2"; shift 2 ;;
            --yes) confirmed=1; shift 1 ;;
            --replace-target) replace=1; shift 1 ;;
            *) shift 1 ;;
        esac
    done

    [ -d "$bkp_dir" ] || fail "Diretório de backup não encontrado: $bkp_dir"
    [ -n "$target" ] || fail "Alvo não especificado."
    [ "$confirmed" -eq 1 ] || fail "Restauração exige confirmação explícita (--yes). Operação R4."

    # 1. Verificação Fail-Closed
    do_verify "$bkp_dir"

    # 2. Snapshot pré-restauração (Obrigatório R4)
    if [ -d "$target" ] && [ "$(ls -A "$target")" ]; then
        [ "$replace" -eq 1 ] || fail "Alvo não vazio. Use --replace-target para prosseguir. Snapshot prévio será gerado."
        log "Realizando snapshot pré-restauração de $target..."
        do_backup --source "$target" --dest "/tmp/mef-pre-restore" --tier "snapshot" --id "pre-restore-$TIMESTAMP_FILE"
    fi

    # 3. Restauração
    log "Restaurando de $bkp_dir para $target..."
    mkdir -p "$target"
    [ "$replace" -eq 1 ] && rm -rf "$target"/*
    tar -xzf "$bkp_dir/data.tar.gz" -C "$target"
    
    log "Restauração concluída com sucesso em $target"
}

do_prune() {
    local dest="" tier="" keep="" apply=0 confirmed=0
    local bkp_path base meta meta_tier meta_ts name_matches conflict matches
    local suffix key idx=0 total=0 excess=0 removed=0 mode="DRY-RUN"
    local TAB
    TAB=$(printf '\t')

    while [ "$#" -gt 0 ]; do
        case "$1" in
            --dest|--tier|--keep)
                [ "$#" -ge 2 ] || fail "Opção $1 requer um valor."
                case "$1" in
                    --dest) dest="$2" ;;
                    --tier) tier="$2" ;;
                    --keep) keep="$2" ;;
                esac
                shift 2 ;;
            --dry-run) apply=0; shift 1 ;;
            --apply) apply=1; shift 1 ;;
            --yes) confirmed=1; shift 1 ;;
            *) fail "Opção desconhecida em prune: $1" ;;
        esac
    done

    [ -n "$dest" ] || fail "Destino não especificado em prune."
    [ -d "$dest" ] || fail "Diretório de destino não existe: $dest"
    [ -n "$tier" ] || fail "Tier não especificado em prune."
    case "$keep" in
        ''|*[!0-9]*) fail "Retenção inválida (--keep): $keep" ;;
    esac
    [ "$keep" -ge 1 ] || fail "Retenção mínima deve ser pelo menos 1 (--keep)."
    if [ "$apply" -eq 1 ] && [ "$confirmed" -ne 1 ]; then
        fail "Remoção exige confirmação explícita (--apply --yes). Operação R4."
    fi
    if [ "$confirmed" -eq 1 ] && [ "$apply" -ne 1 ]; then
        fail "--yes somente é válido com --apply."
    fi
    if [ "$apply" -eq 1 ]; then mode="APPLY (R4)"; fi

    if command -v mktemp >/dev/null 2>&1; then
        tmp_list=$(mktemp "${TMPDIR:-/tmp}/mef-prune-list.XXXXXX") || fail "Falha ao criar arquivo temporário."
        tmp_sorted=$(mktemp "${TMPDIR:-/tmp}/mef-prune-sorted.XXXXXX") || fail "Falha ao criar arquivo temporário."
        tmp_remove=$(mktemp "${TMPDIR:-/tmp}/mef-prune-remove.XXXXXX") || fail "Falha ao criar arquivo temporário."
    else
        tmp_list="${TMPDIR:-/tmp}/mef-prune-list.$$"
        tmp_sorted="${TMPDIR:-/tmp}/mef-prune-sorted.$$"
        tmp_remove="${TMPDIR:-/tmp}/mef-prune-remove.$$"
        : > "$tmp_list" || fail "Falha ao criar arquivo temporário."
        : > "$tmp_sorted" || fail "Falha ao criar arquivo temporário."
        : > "$tmp_remove" || fail "Falha ao criar arquivo temporário."
    fi
    trap 'rm -f "$tmp_list" "$tmp_sorted" "$tmp_remove"' 0 1 2 3 15

    log "PRUNE iniciado [modo=$mode]: dest=$dest tier=$tier keep=$keep"

    # Descoberta: correspondência por metadados OU pelo prefixo do tier no nome do diretório.
    # Em caso de conflito entre metadados e prefixo de outro tier, o backup é preservado (fail-closed).
    for bkp_path in "$dest"/*; do
        [ -d "$bkp_path" ] || continue
        [ -L "$bkp_path" ] && continue
        base=${bkp_path##*/}

        meta="$bkp_path/metadata.json"
        meta_tier=""
        meta_ts=""
        if [ -f "$meta" ]; then
            meta_tier=$(get_metadata_field tier "$meta" || true)
            meta_ts=$(get_metadata_field timestamp "$meta" || true)
        fi

        case "$base" in
            "${tier}_"*|"${tier}-"*) name_matches=1 ;;
            *) name_matches=0 ;;
        esac

        conflict=0
        if [ "$name_matches" -eq 0 ]; then
            case "$base" in
                daily_*|weekly_*|monthly_*|snapshot_*) conflict=1 ;;
            esac
        fi

        matches=0
        if [ -n "$meta_tier" ]; then
            if [ "$meta_tier" = "$tier" ] && [ "$conflict" -eq 0 ]; then
                matches=1
            fi
        elif [ "$name_matches" -eq 1 ]; then
            matches=1
        fi
        [ "$matches" -eq 1 ] || continue

        # Chave de ordenação: timestamp dos metadados ou, na ausência, derivado do nome.
        if [ -n "$meta_ts" ]; then
            key=$(normalize_timestamp "$meta_ts")
        else
            suffix=$base
            case "$base" in
                "${tier}_"*) suffix=${base#${tier}_} ;;
                "${tier}-"*) suffix=${base#${tier}-} ;;
            esac
            case "$suffix" in
                [0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]*) key=$(normalize_timestamp "$suffix") ;;
                *) key="$base" ;;
            esac
        fi
        [ -n "$key" ] || key="$base"

        printf '%s%s%s\n' "$key" "$TAB" "$bkp_path" >> "$tmp_list"
        total=$((total + 1))
    done

    if [ "$total" -eq 0 ]; then
        log "PRUNE: Nenhum backup do tier '$tier' encontrado em $dest."
        return 0
    fi

    # Ordenação decrescente (mais recente primeiro), determinística sob LC_ALL=C.
    LC_ALL=C sort -r -t "$TAB" -k1,1 -k2,2 "$tmp_list" > "$tmp_sorted"

    while IFS="$TAB" read -r key bkp_path; do
        [ -n "$bkp_path" ] || continue
        idx=$((idx + 1))
        if [ "$idx" -le "$keep" ]; then
            log "PRUNE preservar ($idx/$keep): $bkp_path [timestamp=$key]"
        else
            printf '%s%s%s\n' "$key" "$TAB" "$bkp_path" >> "$tmp_remove"
        fi
    done < "$tmp_sorted"

    excess=$((total - keep))
    if [ "$excess" -le 0 ]; then
        log "PRUNE concluído: $total backup(s) do tier '$tier'; retenção ($keep) atendida, nada a remover."
        return 0
    fi

    log "PRUNE: $excess backup(s) excedente(s) do tier '$tier' identificado(s)."

    while IFS="$TAB" read -r key bkp_path; do
        [ -n "$bkp_path" ] || continue
        # Revalidação fail-closed imediatamente antes da exclusão R4.
        case "$bkp_path" in
            "$dest"/*) ;;
            *) fail "PRUNE abortado: caminho fora do destino: $bkp_path" ;;
        esac
        [ -d "$bkp_path" ] && [ ! -L "$bkp_path" ] || fail "PRUNE abortado: alvo inválido: $bkp_path"

        if [ -f "$bkp_path/metadata.json" ]; then
            meta_tier=$(get_metadata_field tier "$bkp_path/metadata.json" || true)
            if [ -n "$meta_tier" ] && [ "$meta_tier" != "$tier" ]; then
                fail "PRUNE abortado: tier divergente em $bkp_path ($meta_tier != $tier)"
            fi
        fi

        if [ "$apply" -eq 1 ]; then
            log "PRUNE [R4/APPLY] removendo: $bkp_path [timestamp=$key]"
            rm -rf -- "$bkp_path" || fail "Falha ao remover backup: $bkp_path"
            removed=$((removed + 1))
        else
            log "PRUNE [DRY-RUN] seria removido: $bkp_path [timestamp=$key]"
            removed=$((removed + 1))
        fi
    done < "$tmp_remove"

    if [ "$apply" -eq 1 ]; then
        log "PRUNE concluído [R4/APPLY]: $removed removido(s), $keep preservado(s), tier=$tier, dest=$dest."
    else
        log "PRUNE concluído [DRY-RUN]: $removed seria(m) removido(s), $keep preservado(s). Use --apply --yes para executar (R4)."
    fi
}

# --- Entrypoint ---

case "$1" in
    backup) shift; do_backup "$@" ;;
    restore) shift; do_restore "$@" ;;
    verify) shift; do_verify "$1" ;;
    prune) shift; do_prune "$@" ;;
    *) echo "Uso: $0 {backup|restore|verify|prune} [opções]"; exit 1 ;;
esac
