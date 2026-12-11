# Pedido de exportação do SketchUp

Só é preciso quando o modelo não está aberto no SketchUp desta máquina. Com o SketchUp aberto aqui, a skill exporta o modelo, a câmera e os materiais sozinha (passo 1, caminho A).

Mensagem para enviar a quem tem o modelo no SketchUp. Copie o bloco abaixo.

```text
Oi! Vou renderizar o projeto no Blender a partir do modelo do SketchUp. Para isso preciso de quatro coisas:

1. O modelo em GLB
No SketchUp Pro, ir em Arquivo > Exportar > Modelo 3D (File > Export > 3D Model) e escolher o tipo glTF Binary (.glb).
Antes de exportar:
- Esconder tudo que não deve aparecer no render e deixar visível tudo que deve.
- Limpar os itens não usados em Janela > Informações do modelo > Estatísticas, no botão Purge Unused.
- Nas opções da exportação, deixar a exportação de texturas ligada.
Se a sua versão não tiver a opção glTF, pode exportar em FBX com as texturas. Só não use Collada (.dae), porque o Blender atual não abre mais esse formato.

2. A câmera de cada vista
Para cada vista que você quer renderizada: deixar a vista na tela, abrir Janela > Console Ruby (Window > Ruby Console), colar a linha abaixo, apertar Enter e me mandar o texto que aparecer. Uma linha por vista, dizendo qual é qual.

c = Sketchup.active_model.active_view.camera; v = Sketchup.active_model.active_view; puts "eye=#{c.eye.to_a.inspect} target=#{c.target.to_a.inspect} up=#{c.up.to_a.inspect} fov=#{c.fov} fov_is_height=#{c.fov_is_height?} view=#{v.vpwidth}x#{v.vpheight}"

Se puder, mande também uma imagem exportada de cada vista (File > Export > 2D Graphic). Ajuda a conferir o enquadramento.

3. A especificação dos materiais
Para cada superfície que aparece na vista: o material, o acabamento e a cor. Por exemplo: painel em Carvalho Freijó, piso porcelanato 90x90 acetinado branco, sofá em linho cinza.
Se tiver os arquivos de textura ou o link da página do produto, melhor ainda.

4. A iluminação
- Quais luminárias e fitas de LED existem no projeto e a temperatura de cor de cada uma (2700K, 3000K ou outra).
- Para que lado a janela está virada (norte, sul, leste ou oeste) e o que tem do lado de fora.
- Se as cortinas são de voil ou blackout, e se ficam abertas ou fechadas na imagem.

Pode mandar tudo junto em uma pasta compactada ou em um link do Drive. Agradeço desde já!
```

## O que fazer com a resposta

- **A linha do console.** `eye` e `target` vêm em polegadas, e são os valores de `eye_in` e `target_in` no script da cena. `fov` é `fov_v_deg` quando `fov_is_height=true`. `view` é a resolução (`res`).
- **O modelo.** Vai para `render/<projeto>/`, que o git ignora. Não commitar.
- **A especificação.** Vai para o cabeçalho do script da cena, e é ela que vale quando o modelo diz outra coisa.
