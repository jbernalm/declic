/* Déclic · ce que disent Malo et Zélie.
   Règle 1 : la grammaire d'abord, claire et sérieuse ; la pique ensuite, en une phrase courte.
   Règle 2 : on se moque du temps, du français, de soi ou de l'autre oiseau, jamais de l'élève.
   Chaque liste a une version « neutre », utilisée quand l'ironie est coupée. {n} est remplacé par un nombre. */
'use strict';
const Repliques = (() => {
const R = {
malo: {
  bravo: ["Une lettre de plus. Mon bec n'en demandait pas tant.", "Je range ma tête de mauvais jour.", "Je vais devoir sourire. Voilà, c'est fait.", "Même la pluie s'est arrêtée. Non, elle reprend.", "J'avais préparé une consolation. Je la garde pour moi.", "J'avais parié un hareng sur toi. Je mange ce soir.", "L'Académie prend note. Elle répondra dans dix ans.", "Le français a tendu un piège. Il est vexé.", "Zélie dit que c'est grâce à elle.", "Je le note sur un formulaire, en trois exemplaires.", "On pourrait presque croire que cette langue est logique.", "Le vent a tourné. Ça ne durera pas, mais profitons-en.", "Je suis très ému. Ça ne se voit pas : c'est le plumage.", "Rien à redire. C'est agaçant."],
  oups: ["Le français a plus d'exceptions que la Bretagne n'a d'averses.", "Adieu, courrier. Il volait mal, de toute façon.", "C'est la langue. Elle est comme ça avec tout le monde.", "Je note : se plaindre à l'Académie. Encore.", "Zélie se trompe aussi. Elle appelle ça du style.", "La règle a mille ans et mauvais caractère.", "Elle reviendra demain. Les règles reviennent toujours.", "Il pleut, mais il pleuvait déjà.", "J'ai vu pire. J'ai vu Zélie lire une carte.", "Les lettres sont à l'eau. Les poissons vont se cultiver.", "Une règle, trois exceptions, et on appelle ça une grammaire.", "Ça arrive à tout le monde. Moi, c'était mardi."],
  tournee: ["Quatre lettres ! Tournée terminée. Je demande une prime en sardines.", "Bec plein. Je livre, et personne ne me dit merci.", "Livraison faite. Un chien m'a poursuivi. La routine.", "Tournée finie. J'ai même souri à un client. Un petit.", "Tout est livré, sauf une carte. Elle était trop belle."],
  carte: ["Bonjour. Enfin, il fait gris.", "Je surveille la mer. Elle ne bouge pas. Enfin, si.", "Zélie dit qu'on y est presque. Elle le dit depuis Marseille.", "Mon ciré est jaune pour qu'on me retrouve. On ne m'a jamais cherché.", "Un macareux, pas un pingouin. Je le dis une fois par jour, au cas où.", "Continue, je te suis. Lentement.", "Les Pyrénées ? Très bien. Un peu en pente."],
  valiseVide: ["Termine une étape et tu gagneras son autocollant. Zélie appelle ça « le suspense »."],
  aColler: ["Fais-le glisser où tu veux. Zélie a déjà un avis.", "Il se colle où tu veux. Je n'ai rien dit pour l'écharpe."],
  colle: ["Bien collé ! Zélie annonce dix minutes de vol. Hier aussi, elle disait dix minutes.", "Bien collé. La valise pèse le même poids. J'ai vérifié."],
  valise: ["Touche un autocollant pour le tourner. Moi, je porte. C'est mon rôle.", "Zélie appelle ça une petite valise.", "Tout est rangé par ordre de pluie."],
  voyages: ["Douze étapes, et tu en veux déjà d'autres. J'admire. De loin."],
  pause: ["Pars tranquille, je garde la place. Il pleut, mais je garde la place."],
  rien: ["Rien à revoir aujourd'hui. Profites-en, c'est rare."],
  posee: ["La carte est complète. Retourne-la : elle a pris ses couleurs. Moi, j'ai pris la pluie."],
  vide: ["Bec vide. Adieu, courrier."],
  consigne: ["Une lettre par bonne réponse. Je ne les mange pas.", "Une lettre par bonne réponse. À quatre, je livre."],
  train: ["Parti à l'heure. Je n'y crois pas non plus.", "Le train est complet. Personne ne m'a gardé de place.", "Départ immédiat. Le contrôleur a l'air surpris."],
  deraille: ["Les wagons sont dans le désordre. Comme un vendredi de départ.", "Ce train ira quelque part. Mais pas là."],
  gareHaut: ["Aucun retard. On va nous demander des explications.", "{n} trains bien aiguillés. Je rends ma casquette, tu es meilleur chef de gare que moi."],
  gareBas: ["Trois trains en rase campagne. Les voyageurs font connaissance.", "Le quai est plein, tout le monde soupire. Une gare normale."]
},
zelie: {
  finHaut: ["Quel vol ! Enfin, quelle séance. Je parlais de moi.", "Magnifique ! J'en perds presque mon écharpe. Presque.", "Un sans-faute, ou presque. J'ai bien fait de nous entraîner."],
  finMoyen: ["Un très bon vol, avec deux ou trois nuages.", "Je me suis perdue quatre fois aujourd'hui. Toi, beaucoup moins.", "Petit vent de face. Les héros en ont toujours un."],
  finBas: ["Turbulences ! J'en traverse tous les jours, et regarde cette allure.", "Atterrissage un peu vif. Ce sont les meilleurs souvenirs.", "Un jour, j'ai raté Bordeaux. C'est pourtant grand, Bordeaux."],
  carte: ["À vol d'oiseau, c'est tout près. Je suis l'oiseau.", "J'ai un sens de l'orientation unique. Personne n'a le même.", "Le raccourci passe par la Belgique. Fais-moi confiance."],
  valiseVide: ["Une valise toute nue. C'est élégant, mais ça manque de moi."],
  valise: ["{n} ! Sans me vanter, j'ai tout fait.", "Ces couleurs vont très bien avec mon écharpe.", "J'ai choisi la valise. Malo a choisi de la porter. Enfin, je crois."],
  serie: ["{n} jours de suite ! Bientôt, je marcherai sur mon écharpe."],
  aColler: ["Un nouvel autocollant ! Place-le près de moi, il sera flatté."],
  colle: ["Avec ces lunettes, je ne vois rien. Mais quel style !"],
  complet: ["Tout est complet ! Je vais devoir inventer un pays."],
  reste: ["Il reste la carte à écrire. Zélie attend. Patiemment, dit-elle."]
} };
const N = {
malo: {
  tournee: ["Quatre bonnes réponses de suite : trois points de plus."], carte: ["Touche une étape pour la choisir."],
  valiseVide: ["Termine une étape et tu gagneras son autocollant."], aColler: ["Fais glisser l'autocollant sur la valise."], colle: ["Bien collé ! Touche-le pour le tourner."], valise: ["Touche un autocollant pour le tourner, ou déplace-le."],
  voyages: ["D'autres voyages pourront s'ajouter ici."], pause: ["Ta séance reste enregistrée."], rien: ["Rien à revoir aujourd'hui."], posee: ["La carte est complète. Retourne-la : elle a pris ses couleurs."], vide: ["Le bec est vide. On recommence."], consigne: ["Une lettre par bonne réponse."],
  gareHaut: ["{n} trains bien aiguillés."], gareBas: ["Relis la fiche d'Annecy, puis réessaie."]
},
zelie: {
  finHaut: ["Très belle séance."], finMoyen: ["Bonne séance. Tes erreurs reviendront dans la révision."], finBas: ["Relis la fiche, puis refais les questions manquées."],
  carte: ["Touche une étape pour la choisir."], valiseVide: ["La valise attend ses autocollants."], valise: ["{n} : bravo !"], serie: ["{n} jours de suite !"], aColler: ["Un nouvel autocollant !"], colle: ["Très joli."], complet: ["Le voyage est complet. Bravo !"], reste: ["Il reste la carte à écrire."]
} };
const recentes = [];
/* Une réplique au hasard, en évitant les dernières dites. Sans ironie, la version neutre, ou rien. */
function dire(qui, quoi, { ironie = true, n = '', autres = [], propres = null } = {}) {
  const l = ironie ? [...(propres || R[qui][quoi] || []), ...autres] : N[qui][quoi] || []; if (!l.length) return '';
  const f = l.filter(x => !recentes.includes(x)), c = f.length ? f : l, x = c[Math.floor(Math.random() * c.length)];
  recentes.push(x); if (recentes.length > 10) recentes.shift();
  return x.replace(/\{n\}/g, n);
}
return { dire, R, N };
})();
