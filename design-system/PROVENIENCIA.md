# Proveniência do recorte público

Este diretório é o recorte limpo do sistema de design "Iniciativa VIA" (versão de 11/12/2026). A cópia integral fica no repositório privado do Observatório VIA, junto com o registro de quem a coletou e como.

- **Origem dos tokens:** `styles.css`, `assets/theme.css` e `assets/theme.js` deste repositório, em `main@eeafc2e` (ver `tokens.json` → `meta`).
- **Recorte:** ficaram de fora o material de trabalho não revisado, uma captura de tela com marcas de terceiros e os metadados internos da plataforma onde o sistema foi editado.
- **Adaptados:** `manifest.json`, `README.md` e `api/assets/Logos.md` perderam as referências aos arquivos excluídos. `assets/Logos/selo-la31.png` é o mesmo PNG embutido em `assets/brand/selo-la31.svg`, byte a byte.
- **INFERIDO:** `api/`, `manifest.json` e `tokens.css` podem estar defasados em relação a `Destaque`, `GuiaDeLeitura`, `Bastidores*` e `bastidores.md`, que entraram depois do último salvamento na plataforma.
- **Integridade:** `SHA256SUMS` cobre só os arquivos deste diretório.
