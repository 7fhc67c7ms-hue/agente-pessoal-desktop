# Modelo 3D do Papai Noel

`santa-claus-rigged.glb` é o modelo realista usado no enquadramento de chamada de vídeo. Ele foi obtido do Grab3D e está sob CC0 1.0. Os avisos de licença e origem estão preservados em `LICENSE.txt` e `manifest.json`.

O carregamento acontece em `src/scenes/workshop.ts` com `GLTFLoader`. Caso o GLB não carregue, o personagem procedural original permanece como fallback. O modelo pode ser substituído por outra versão compatível sem mudar a interface.

Fonte: https://grab3d.com/models/characters/santa-claus/
