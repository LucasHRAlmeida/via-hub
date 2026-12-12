# GuiaDeLeitura

A legenda dos bastidores: diz o que cada grifo significa, com o número e a forma de cada camada do `Destaque`.

`VIA.GuiaDeLeitura` · Bastidores

## Use

```jsx
<VIA.GuiaDeLeitura nomes={{ formal: 'Fundamento formal (Shannon e entropia)' }} />
```

```html
<x-import component-from-global-scope="VIA.GuiaDeLeitura"></x-import>
```

## Props (GuiaDeLeituraProps)

| prop | type | note |
| --- | --- | --- |
| `titulo` | `string` | Padrão: "Bastidores · guia de leitura". |
| `nomes` | `Partial<Record<'formal' \| 'clinica' \| 'governanca' \| 'etica', string>>` | Rótulo de cada camada para a peça. A ordem e os números 01–04 não mudam. |

## More

Long-form usage: `components/GuiaDeLeitura/README.md`. Vai acima do texto grifado, uma vez por peça.
