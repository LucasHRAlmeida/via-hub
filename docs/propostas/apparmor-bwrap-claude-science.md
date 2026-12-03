# Proposta: perfil AppArmor mínimo para `/usr/bin/bwrap` (Claude Science)

Estado: **proposta, não aplicada** (2026-12-02). Aplicar exige decisão e `sudo`.

## Base local evidenciada

- Ubuntu 24.04.5 LTS; AppArmor parser 4.0.1; `abi/4.0` presente em `/etc/apparmor.d/abi`.
- `kernel.apparmor_restrict_unprivileged_userns = 1` (não alterado).
- Não existe perfil para bwrap em `/etc/apparmor.d`; `bwrap` falha com
  `setting up uid map: Permission denied`.
- Modelo local: `/etc/apparmor.d/flatpak` (perfil `flags=(unconfined)` com `userns,`
  e `include if exists <local/...>`).

## Perfil proposto

Arquivo de destino: `/etc/apparmor.d/bwrap-claude-science` (cópia em
`docs/propostas/bwrap-claude-science.apparmor`). Escopo: somente o binário
`/usr/bin/bwrap`; concede apenas `userns`; sem sysctl global.

```
abi <abi/4.0>,
include <tunables/global>

profile bwrap-claude-science /usr/bin/bwrap flags=(unconfined) {
  userns,

  include if exists <local/bwrap-claude-science>
}
```

`flags=(unconfined)` mantém o comportamento atual do bwrap (hoje sem perfil) e apenas
libera a criação de user namespace para esse binário. O isolamento do Claude Science
continua sendo o do próprio bwrap.

## Validação (sem aplicar)

```bash
apparmor_parser -QT docs/propostas/bwrap-claude-science.apparmor   # só analisa; não carrega no kernel
```

## Aplicação (após decisão do mantenedor)

```bash
sudo install -m 644 docs/propostas/bwrap-claude-science.apparmor /etc/apparmor.d/bwrap-claude-science
sudo apparmor_parser -r /etc/apparmor.d/bwrap-claude-science
bwrap --ro-bind / / --unshare-user true && echo OK     # deve imprimir OK
claude-science serve --detached --no-browser --no-auto-update
claude-science status
```

## Rollback

```bash
sudo apparmor_parser -R /etc/apparmor.d/bwrap-claude-science
sudo rm /etc/apparmor.d/bwrap-claude-science
sudo aa-status | grep bwrap-claude-science    # sem saída = removido
claude-science stop
```
