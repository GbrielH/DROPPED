// Filtro de marcas registradas e categorias extras da Dropped (usado pelos scripts de catálogo).

export const norm = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Nada de marca registrada no catálogo: artes cujo nome cita marca esportiva, marca comercial,
// clube, seleção, liga, personagem licenciado ou pessoa famosa ficam de fora.
// O que o nome não entrega (ex.: um "swoosh" no peito) sai pela lista revisada à mão em tools/bloqueados.json.
export const TRADEMARK = new RegExp('\\b(' + [
  // marcas esportivas e de moda
  'nike', 'adidas', 'puma logo', 'umbro', 'kappa', 'topper', 'penalty', 'under armour', 'new balance', 'mizuno', 'olympikus',
  'lacoste', 'jordan', 'air jordan', 'reebok', 'fila', 'asics', 'oakley', 'lotto', 'diadora', 'joma', 'hummel', 'le coq',
  'castore', 'champion', 'supreme', 'vans', 'converse', 'gucci', 'louis vuitton', 'chanel', 'prada', 'versace', 'balenciaga',
  'dior', 'armani', 'tommy', 'hilfiger', 'calvin klein', 'ralph lauren', 'hollister', 'abercrombie', 'quiksilver', 'billabong',
  'rip curl', 'hurley', 'cyclone', 'mormaii', 'fox racing', 'monster energy', 'red ?bull', 'redbull', 'kings league',
  // bebidas, carros, máquinas, tecnologia
  'coca ?cola', 'pepsi', 'heineken', 'budweiser', 'corona', 'brahma', 'skol', 'bavaria', 'stella artois', 'amstel', 'itaipava',
  'antarctica', 'jack daniel', 'johnnie walker', 'ferrari', 'porsche', 'bmw', 'mercedes', 'audi', 'lamborghini', 'honda',
  'yamaha', 'kawasaki', 'suzuki', 'ktm', 'harley', 'ford', 'chevrolet', 'volkswagen', 'toyota', 'scania', 'volvo',
  'john deere', 'massey', 'new holland', 'valtra', 'case ih', 'stihl', 'husqvarna', 'caterpillar', 'mcdonald', 'burger king',
  'playstation', 'xbox', 'nintendo', 'apple', 'google', 'spotify', 'netflix', 'ifood', 'mercado livre', 'petrobras',
  // ligas e entidades
  'nba', 'nfl', 'mlb', 'nhl', 'fifa', 'uefa', 'conmebol', 'cbf', 'libertadores', 'champions league', 'premier league',
  'brasileirao', 'lakers', 'bulls', 'celtics', 'warriors', 'knicks', 'heat', 'spurs', 'nets', 'cavaliers', 'raptors',
  // clubes e seleções
  'flamengo', 'mengao', 'corinthians', 'timao', 'palmeiras', 'verdao', 'spfc', 'sao paulo fc', 'tricolor paulista',
  'santos fc', 'vasco', 'gremio', 'internacional', 'inter miami', 'cruzeiro', 'atletico mineiro', 'atletico mg', 'galo doido',
  'botafogo', 'fluminense', 'ec bahia', 'esporte clube bahia', 'sport recife', 'ceara sc', 'fortaleza ec', 'juventude',
  'coritiba', 'athletico', 'goias', 'chapecoense', 'avai', 'figueirense', 'ponte preta', 'bragantino', 'cuiaba',
  'america mineiro', 'barcelona', 'barca', 'real madrid', 'psg', 'paris saint', 'juventus', 'milan', 'chelsea', 'arsenal',
  'liverpool', 'manchester', 'bayern', 'borussia', 'dortmund', 'boca juniors', 'river plate', 'ajax', 'benfica', 'fc porto',
  'sporting', 'napoli', 'lazio', 'atletico de madrid', 'tottenham', 'al nassr', 'al hilal', 'marseille', 'olympique',
  'home kit', 'away kit', 'third kit', 'kit home', 'kit away', 'selecao', 'copa do mundo', 'world cup', 'copa america',
  'eurocopa', 'torcedor', 'versao jogador', 'time bahia', 'time santos', 'inter de milao', 'movistar', 'nuggets',
  'fortaleza goleiro', 'rugby titular', '(sao paulo|santos) (titular|reserva|goleiro|terceira)',
  '(brasil|argentina|alemanha|inglaterra|mexico|portugal|espanha|franca|italia|holanda|uruguai|japao) (titular|reserva|goleiro|terceira)',
  // personagens licenciados
  'hello kitty', 'kitty', 'sanrio', 'deadpool', 'pink panther', 'pantera cor de rosa', 'pantera rosa', 'pernalonga',
  'looney', 'piu piu', 'taz', 'patolino', 'frajola', 'mickey', 'minnie', 'pato donald', 'pateta', 'disney', 'pixar',
  'marvel', 'dc comics', 'batman', 'superman', 'super homem', 'mulher maravilha', 'homem aranha', 'spider', 'venom', 'hulk',
  'thor', 'capitao america', 'homem de ferro', 'iron man', 'wolverine', 'coringa', 'joker', 'arlequina', 'harley quinn',
  'vingadores', 'avengers', 'naruto', 'sasuke', 'itachi', 'akatsuki', 'goku', 'dragon ball', 'vegeta', 'one piece',
  'luffy', 'pokemon', 'pikachu', 'bob esponja', 'spongebob', 'simpsons', 'scooby', 'stitch', 'minions?', 'sonic', 'super mario',
  'mario bros', 'zelda', 'fortnite', 'free fire', 'minecraft', 'roblox', 'among us', 'gta', 'rick and morty', 'rick e morty',
  'demon slayer', 'tanjiro', 'jujutsu', 'attack on titan', 'bleach', 'cavaleiros do zodiaco', 'tom e jerry', 'pica pau',
  'snoopy', 'garfield', 'smurfs?', 'barbie', 'frozen', 'toy story', 'star wars', 'darth vader', 'yoda', 'mandalorian',
  'harry potter', 'stranger things', 'round 6', 'squid game', 'chucky', 'freddy', 'pennywise', 'annabelle', 'patrulha canina',
  'peppa', 'galinha pintadinha', 'turma da monica', 'chaves', 'chapolin', 'shrek', 'madagascar', 'rei leao', 'lilo',
  'ursinho pooh', 'pooh', 'care bears', 'ursinhos carinhosos', 'mortal kombat', 'street fighter', 'pac ?man', 'angry birds',
  'peaky blinders', 'la casa de papel', 'tropa de elite', 'pantera negra wakanda', 'wakanda', 'dragon ball z', 'kuromi',
  'my melody', 'homer', 'cinnamoroll', 'pochacco', 'labubu', 'stitch', 'grinch', 'jack skellington',
  'gengar', 'banguela', 'furia d[ae] luz', 'sub ?zero', 'jasmine', 'aladdin', 'tio patinhas', 'bart', 'dexter', 'pinky e o cerebro',
  'papa ?leguas', 'mcqueen', 'kick buttowski', 'motoqueiro fantasma', 'ghost rider', 'perry o ornitorrinco', 'masha e o urso',
  'branca de neve', 'mulher aranha', 'godzilla', 'la casa d[eo]', 'sansao', 'lola bunny', 'interclasse lola', 'einstein', 'dumbo',
  // pessoas famosas (direito de imagem)
  'neymar', 'messi', 'cristiano ronaldo', 'cr7', 'ronaldinho', 'pele rei', 'mbappe', 'vini jr', 'vinicius jr', 'lebron', 'kobe',
  'bob marley', 'tupac', 'mc ', 'racionais', 'senna', 'airton senna', 'ayrton',
].join('|') + ')\\b');

// Categorias de estilo da Dropped, tiradas do nome da arte (somam-se às categorias de origem).
const STYLE = [
  ['Caveiras & Dark', /\b(caveira|caveiras|skull|cranio|ceifador|morte|demonio|diabo|dark|gotic[oa]|terror|zumbi|vampiro|corvo|samurai|ronin|guerreiro|viking|espartano|gladiador)\b/],
  ['Feras', /\b(dragao|dragoes|lobo|lobos|tigre|leao|leoa|onca|pantera|aguia|falcao|escorpiao|pit ?bull|tubarao|cobra|serpente|touro|urso|gorila|rinoceronte|jacare|crocodilo|coruja|fenix|cavalo|pitbull|rottweiler|hiena|lince|puma|javali|bufalo)\b/],
  ['Chamas & Tribal', /\b(chama|chamas|fogo|tribal|raio|raios|trovao|eletric[oa]|neon|fumaca|fogo)\b/],
];

export function recategorize(item) {
  const t = norm(item.name);
  const cats = [...item.categories];
  for (const [cat, re] of STYLE) if (re.test(t) && !cats.includes(cat)) cats.push(cat);
  return { ...item, categories: cats };
}
