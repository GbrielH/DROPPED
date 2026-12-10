// Tecidos da Dropped, mostrados na seção "Tecidos" da página inicial.
// Para cada tecido:
//   nome      — como aparece no site
//   categoria — etiqueta pequena (ex.: 'Esportivo'). Deixe '' para não mostrar.
//   descricao — uma frase curta
//   foto      — imagem em assets/tecidos/ (ex.: 'assets/tecidos/dry-sport-liso.webp').
//               Enquanto estiver '', aparece uma textura com "Foto em breve".
//   foto2     — segunda foto (opcional), aparece ao passar o mouse.
//   aviso     — recado curto no card (opcional), ex.: 'Consulte disponibilidade'.
window.DROPPED_TECIDOS = [
  { nome: 'Dry Sport liso', categoria: 'Esportivo', foto: 'assets/tecidos/dry-sport-liso-1.webp', foto2: 'assets/tecidos/dry-sport-liso-2.webp',
    descricao: 'Leve, respirável e de secagem rápida. O clássico do fardamento esportivo e do interclasse.' },
  { nome: 'Dry elastano', categoria: 'Esportivo', foto: 'assets/tecidos/dry-elastano-1.webp', foto2: 'assets/tecidos/dry-elastano-2.webp',
    descricao: 'Dry com elastano: estica e acompanha o movimento. Veste mais justo, ótimo para jogo e treino.' },
  { nome: 'Colmeia', categoria: 'Esportivo', foto: 'assets/tecidos/colmeia-1.webp', foto2: 'assets/tecidos/colmeia-2.webp',
    descricao: 'Trama em furinhos, como uma colmeia, que deixa o ar passar. Fresca e leve para jogo e treino.', aviso: 'Consulte disponibilidade' },
  { nome: 'Manchester', categoria: 'Esportivo', foto: 'assets/tecidos/manchester-1.webp', foto2: 'assets/tecidos/manchester-2.webp',
    descricao: 'Malha com furinhos miúdos em toda a peça. Ventila bem e dá à camisa um visual de uniforme profissional.' },
  { nome: 'Jacquard', categoria: 'Esportivo', foto: 'assets/tecidos/jacquard-1.webp', foto2: 'assets/tecidos/jacquard-2.webp',
    descricao: 'Desenho em relevo tecido no próprio pano. Cara de camisa oficial, com detalhe que aparece de perto.', aviso: 'Consulte modelo disponível' },
  { nome: 'Aero Dry elastano', categoria: 'Esportivo', foto: 'assets/tecidos/aero-dry-elastano-1.webp', foto2: 'assets/tecidos/aero-dry-elastano-2.webp',
    descricao: 'Microfuros que deixam o ar circular, com elastano para acompanhar o movimento. Fresco e leve para dias quentes e jogos intensos.' },
  { nome: 'NBA', categoria: 'Esportivo', foto: 'assets/tecidos/nba-1.webp', foto2: 'assets/tecidos/nba-2.webp',
    descricao: 'Faixas de tela furada intercaladas com malha lisa, na pegada das regatas de basquete. Ventilado e com cara de quadra.' },
  { nome: 'Ribana', categoria: 'Acabamento de gola', foto: 'assets/tecidos/ribana-1.webp', foto2: 'assets/tecidos/ribana-2.webp',
    descricao: 'Malha canelada e elástica usada em golas e punhos. Dá firmeza e o acabamento da peça.' },
  { nome: 'Chimpa felpado', categoria: 'Esportivo', foto: 'assets/tecidos/chimpa-felpado-1.webp', foto2: 'assets/tecidos/chimpa-felpado-2.webp',
    descricao: 'Liso por fora e felpudo por dentro. Mais quentinho, ótimo para agasalhos, blusas e dias frios.' },
  { nome: 'Tactel bandeira', categoria: 'Esportivo', foto: '',
    descricao: 'Tactel leve e de secagem rápida, muito usado em calções e bermudas de jogo.' },
  { nome: 'Tactel elastano', categoria: 'Esportivo', foto: 'assets/tecidos/tactel-elastano-1.webp', foto2: 'assets/tecidos/tactel-elastano-2.webp',
    descricao: 'Tactel com elastano: mais elasticidade e liberdade de movimento em bermudas e shorts.' },
  { nome: 'Corta-vento', categoria: 'Jaquetas', foto: 'assets/tecidos/corta-vento-1.webp', foto2: 'assets/tecidos/corta-vento-2.webp',
    descricao: 'Tecido leve e liso que protege do vento. Feito para jaquetas e agasalhos de time.' },
  { nome: 'Nylon bolsa', categoria: 'Bolsas', foto: 'assets/tecidos/nylon-bolsa-1.webp', foto2: 'assets/tecidos/nylon-bolsa-2.webp',
    descricao: 'Nylon grosso e resistente, feito para aguentar o peso do dia a dia em bolsas e mochilas.' },
  { nome: 'Suplex Impact', categoria: 'Fitness', foto: 'assets/tecidos/suplex-impact-1.webp', foto2: 'assets/tecidos/suplex-impact-2.webp',
    descricao: 'Suplex encorpado e elástico, que segura bem no corpo. Ideal para leggings, shorts e tops de treino.' }
];
