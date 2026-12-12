# Destaque

O grifo dos bastidores: marca um trecho já publicado com uma das quatro camadas de leitura do autor.

`VIA.Destaque` · Bastidores

## Use

```jsx
<VIA.Destaque tipo="clinica" numero>margem de decisão</VIA.Destaque>
```

```html
<x-import component-from-global-scope="VIA.Destaque" tipo="clinica">…</x-import>
```

## Props (DestaqueProps)

| prop | type | note |
| --- | --- | --- |
| `tipo` | `'formal' \| 'clinica' \| 'governanca' \| 'etica'` | formal (grifo âmbar) · clinica (grifo ciano) · governanca (sublinhado verde) · etica (grifo navy). |
| `numero` | `boolean` | Mostra o número da camada (01–04) em sobrescrito. |
| `children` | `React.ReactNode` | O trecho exato, sem reescrever. |

## More

Long-form usage: `components/Destaque/README.md`. Toda peça com `Destaque` leva um `GuiaDeLeitura` acima do texto.
