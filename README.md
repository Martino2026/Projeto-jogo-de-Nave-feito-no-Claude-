# Vanguarda Estelar

Jogo de nave com rolagem lateral (PWA, paisagem, offline). JavaScript puro, sem dependencias,
arte e sons gerados por codigo.

## Publicar
A PWA precisa ser aberta por HTTPS para instalar e funcionar offline.

1. Envie o conteudo desta pasta para o repositorio.
2. Em Settings > Pages, escolha Deploy from a branch > `main` / `(root)`.
3. Abra o endereco gerado no celular com internet.

## Instalar
- **Android (Chrome):** menu > Instalar app ou Adicionar a tela inicial.
- **iPhone (Safari):** Compartilhar > Adicionar a Tela de Inicio.

## Controles
| Acao | Toque | Teclado |
|---|---|---|
| Pilotar | arrastar o dedo | setas |
| Tiro | automatico | automatico |
| Onda carregada | segurar CARGA e soltar | Espaco |
| Lancar/recolher drone | DRONE | X |
| Pausa | II | P / Esc |

## Desenvolvimento
```sh
npm test
npm run serve
```

Ao alterar arquivos, aumente `VERSION` em `sw.js` para distribuir a atualizacao.