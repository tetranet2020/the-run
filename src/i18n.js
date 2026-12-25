// ---------- Languages ----------
// English is the source language: the English text is the key. To add a language, add it to LANGS and TEXTS,
// then run `npm run check:translations`.
const LANGS = { en: 'English', fr: 'Français' };
const TEXTS = {
  fr: {
    'French Riviera': 'Côte d’Azur',
    'The Estérel coast road': 'La corniche de l’Estérel',
    Normandy: 'Normandie',
    'The cliffs of Étretat': 'Les falaises d’Étretat',
    'The Alps': 'Les Alpes',
    'Chamonix, at the foot of Mont Blanc': 'Chamonix, au pied du mont Blanc',
    'Bow Lake, in the Rockies': 'Le lac Bow, dans les Rocheuses',
    'The Calanques': 'Les Calanques',
    'Full sun on the sea': 'Plein soleil sur la mer',
    'Lavender Plateau': 'Plateau des Lavandes',
    'The wind is rising': 'Le vent se lève',
    'Russet Forest': 'La Forêt Rousse',
    'Bends under the trees': 'Virages sous les arbres',
    'Snow Pass': 'Col des Neiges',
    'A narrow road between the peaks': 'La route est étroite entre les pics',
    'Last stretch before the quay': 'Dernière ligne avant le quai',
    Clear: 'Soleil',
    Cloudy: 'Nuageux',
    Fog: 'Brouillard',
    Rain: 'Pluie',
    Storm: 'Tempête',
    Snow: 'Neige',
    Blizzard: 'Blizzard',
    'Rear-wheel-drive open roadster, 280 km/h. Fast, but the tail slides if you push it.':
      'Roadster découvert à propulsion, 280 km/h. Rapide, l’arrière glisse si tu forces.',
    'Four-wheel-drive electric SUV, 200 km/h. Strong off the line, safer in rain and snow.':
      'SUV électrique à quatre roues motrices. 200 km/h, démarre fort, plus sûr sous la pluie et la neige.',
    Amber: 'Ambre',
    Lagoon: 'Lagon',
    Ivory: 'Ivoire',
    Night: 'Nuit',
    START: 'DÉPART',
    FINISH: 'ARRIVÉE',
    'Music: on': 'Musique : oui',
    'Music: off': 'Musique : non',
    'Changing weather': 'Météo changeante',
    'From the sun to the far North': 'Du soleil au grand Nord',
    'The lighthouse is yours': 'Le phare est à toi',
    'Time’s up': 'Temps écoulé',
    'You linked all ': 'Tu as relié les ',
    'four regions': 'quatre régions',
    'five stages': 'cinq étapes',
    ' in ': ' en ',
    'You stopped at “': 'Arrêt à l’étape « ',
    '”, ': ' », à ',
    ' km from the finish.': ' km de l’arrivée.',
    'New record!': 'Nouveau record !',
    'Record: ': 'Record : ',
    'Record to beat: ': 'Record à battre : ',
    'Back on the road': 'De retour sur la route',
    'Go!': 'Partez !',
    Drift: 'Dérapage',
    'Car out of action': 'Voiture hors service',
    'The tow truck is coming': 'La dépanneuse arrive',
    'Car repaired': 'Voiture réparée',
    '10 seconds lost': '10 secondes perdues',
    '8 seconds lost': '8 secondes perdues',
    'Have a good drive': 'Bonne route',
    'Head-on': 'Face à face',
    'Near miss': 'Frôlement',
    'Stuck?': 'Coincé ?',
    'Reverse with ↓ or press T': 'Recule avec ↓ ou appuie sur T',
    'Speed camera in ': 'Radar à ',
    'Police: they’re stopping you!': 'Police : elle t’arrête !',
    'Police: you’re losing them': 'Police : tu la sèmes',
    'Police on your tail': 'Police à tes trousses',
    'The game could not start: ': 'Le jeu n’a pas pu démarrer : ',
    'Paint: ': 'Peinture ',
    'Grand Tour: Riviera, Normandy, Alps, Canada': 'Grand Tour : Azur, Normandie, Alpes, Canada',
    'Original route': 'Route d’origine',
    'Loading…': 'Chargement…',
    'Reload the page to switch': 'Recharge la page pour changer',
    'Five stages, one road, the wind at your back. Reach the lighthouse before time runs out, and watch out for speed cameras.':
      'Cinq étapes, une route, le vent dans le dos. Rejoins le phare avant la fin du chrono, et méfie-toi des radars.',
    Changing: 'Changeante',
    Easy: 'Facile',
    Hard: 'Difficile',
    'You hit the police': 'Tu as percuté la police',
    'Flashed at ': 'Flashé à ',
    'Limit ': 'Limite ',
    ', the police are after you': ', la police te prend en chasse',
    'Camera respected': 'Radar respecté',
    'Police backup': 'Renforts de police',
    'Level ': 'Niveau ',
    ', level ': ', niveau ',
    Roadblock: 'Barrage de police',
    'Pass on the left or brake': 'Passe à gauche ou freine',
    'Police lost': 'Police semée',
    'Pulled over': 'Contrôle de police',
    'Fine and 12 seconds lost': 'Amende et 12 secondes perdues',
    '5,000 point fine': 'Amende de 5 000 points',
    'They are after you': 'Elle te prend en chasse',
    'Off the road!': 'Sortie de route !',
    'In the water!': 'À l’eau !',
    'The tow truck pulled you back up': 'La dépanneuse t’a remonté',
    ' seconds': ' secondes',
    seconds: 'secondes',
    'free drive': 'balade',
    'The Run, driving game': 'The Run, jeu de conduite',
    'The wind is rising, building the scenery…': 'Le vent se lève, préparation des décors…',
    'Four real regions, one single road: the French Riviera, Normandy, the Alps and Canada, with their real relief. Watch out for speed cameras.':
      'Quatre vraies régions, une seule route : la Côte d’Azur, la Normandie, les Alpes et le Canada, avec leur vrai relief. Méfie-toi des radars.',
    Route: 'Parcours',
    Language: 'Langue',
    'Against the clock': 'Contre la montre',
    'Free drive, no timer': 'Balade, sans chrono',
    Difficulty: 'Difficulté',
    'Hit the road': 'Prendre la route',
    'Drive (↓: brake, then reverse)': 'Conduire (↓ : frein, puis marche arrière)',
    Shift: 'Maj',
    'Handbrake, drift': 'Frein à main, dérapage',
    Space: 'Espace',
    Boost: 'Souffle',
    'Change view': 'Changer de vue',
    'Change weather': 'Changer la météo',
    'Pause, music, full screen': 'Pause, musique, plein écran',
    Bodywork: 'Carrosserie',
    'Speed limit': 'Limite de vitesse',
    'km/h, gear': 'km/h, vitesse',
    Left: 'Gauche',
    Right: 'Droite',
    Brake: 'Frein',
    Handbrake: 'Frein à main',
    Resume: 'Reprendre',
    'Full screen': 'Plein écran',
    'Back to title': 'Retour au titre',
    'Drive again': 'Repartir',
    'Relief, aerial photos and buildings of France: © IGN (LiDAR HD, RGE ALTI, BD ORTHO, BD TOPO), Licence Ouverte 2.0. Canada: Terrain Tiles (Mapzen, AWS), contains information licensed under the Open Government Licence – Canada; Sentinel-2 cloudless 2016 by EOX IT Services GmbH, CC BY 4.0, contains modified Copernicus Sentinel data 2016 & 2017.':
      'Relief, photos aériennes et bâtiments de France : © IGN (LiDAR HD, RGE ALTI, BD ORTHO, BD TOPO), Licence Ouverte 2.0. Canada : Terrain Tiles (Mapzen, AWS), contient des informations visées par la Licence du gouvernement ouvert – Canada ; Sentinel-2 cloudless 2016 par EOX IT Services GmbH, CC BY 4.0, contient des données Copernicus Sentinel modifiées 2016 et 2017.',
  },
};
const LANG = (() => {
  let saved;
  try {
    saved = localStorage.getItem('therun-lang');
  } catch {}
  const wanted = [saved, ...(navigator.languages || [navigator.language])].map((l) => (l || '').slice(0, 2));
  return wanted.find((l) => LANGS[l]) || 'en';
})();
const tr = (s) => TEXTS[LANG]?.[s] ?? s;
// Translates the texts and labels already in the page
document.documentElement.lang = LANG;
if (TEXTS[LANG]) {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('script') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  while (walk.nextNode()) {
    const n = walk.currentNode,
      s = n.data.trim().replace(/\s+/g, ' ');
    if (TEXTS[LANG][s]) n.data = ' ' + tr(s) + ' ';
  }
  for (const e of document.querySelectorAll('[aria-label]'))
    e.setAttribute('aria-label', tr(e.getAttribute('aria-label')));
}
