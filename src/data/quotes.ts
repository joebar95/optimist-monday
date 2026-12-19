import type { Quote, QuoteTheme } from '../models/types';

/**
 * Bibliothèque de citations.
 * Règle éditoriale : l'auteur n'est renseigné que pour des citations dont
 * l'attribution est solidement documentée. Toutes les autres sont des
 * formulations originales de la collection OptiMIST (author = null) :
 * aucune attribution n'est inventée.
 */
type Raw = [QuoteTheme, string, string?, string?];

const RAW: Raw[] = [
  // Innovation
  ['Innovation', "La meilleure façon de prédire l'avenir, c'est de l'inventer.", 'Alan Kay'],
  ['Innovation', "On résiste à l'invasion des armées ; on ne résiste pas à l'invasion des idées.", 'Victor Hugo', "Histoire d'un crime"],
  ['Innovation', "Innover, c'est oser regarder un problème familier avec des yeux neufs."],
  ['Innovation', "Une idée ne vaut rien tant qu'elle n'a pas rencontré le terrain."],
  ['Innovation', "Chaque irritant du quotidien est une innovation qui attend d'être révélée."],
  ['Innovation', "L'innovation commence souvent par une question que personne n'osait poser."],
  ['Innovation', "Tester petit, apprendre vite, réussir grand."],
  ['Innovation', "Le prototype imparfait d'aujourd'hui vaut mieux que le projet parfait de demain."],
  ['Innovation', "Innover, ce n'est pas tout changer : c'est changer ce qui compte."],
  ['Innovation', "Les meilleures idées naissent souvent à la frontière entre deux métiers."],
  // Change Management
  ['Change Management', "Pour ce qui est de l'avenir, il ne s'agit pas de le prévoir, mais de le rendre possible.", 'Antoine de Saint-Exupéry', 'Citadelle'],
  ['Change Management', "La phrase la plus dangereuse est : « On a toujours fait comme ça. »", 'Grace Hopper'],
  ['Change Management', "Le changement se décrète rarement ; il se construit avec ceux qui le vivent."],
  ['Change Management', "Expliquer le pourquoi rend le comment beaucoup plus léger."],
  ['Change Management', "Une résistance au changement est souvent une question qui n'a pas encore reçu de réponse."],
  ['Change Management', "Le changement durable avance au rythme de la confiance."],
  ['Change Management', "Célébrer les petites victoires donne de l'élan aux grandes transformations."],
  ['Change Management', "Changer, c'est d'abord accepter de ne pas tout savoir."],
  ['Change Management', "On adopte plus facilement ce que l'on a contribué à construire."],
  ['Change Management', "Le changement fait moins peur quand on le traverse ensemble."],
  // Digital Transformation
  ['Digital Transformation', "La transformation digitale est d'abord une transformation humaine."],
  ['Digital Transformation', "Un outil numérique réussi se fait oublier au profit de l'usage."],
  ['Digital Transformation', "Digitaliser un processus inefficace, c'est accélérer l'inefficacité."],
  ['Digital Transformation', "Le numérique n'est pas une destination, c'est une manière de voyager."],
  ['Digital Transformation', "Partir de l'utilisateur final, c'est le meilleur cahier des charges."],
  ['Digital Transformation', "Chaque ressaisie évitée libère du temps pour réfléchir."],
  ['Digital Transformation', "Une transformation réussie se mesure aux habitudes qu'elle change."],
  ['Digital Transformation', "Le digital rapproche l'information de ceux qui en ont besoin."],
  ['Digital Transformation', "Commencer simple, livrer souvent, améliorer toujours."],
  ['Digital Transformation', "La technologie ouvre des portes ; ce sont les équipes qui les franchissent."],
  // Data
  ['Data', "Une donnée fiable vaut mieux que dix opinions convaincues."],
  ['Data', "La donnée ne parle que si l'on sait quelle question lui poser."],
  ['Data', "Mesurer, c'est se donner le droit de progresser."],
  ['Data', "Une donnée partagée devient un langage commun."],
  ['Data', "La qualité de la donnée se décide au moment de sa saisie."],
  ['Data', "Un bon indicateur déclenche une action, pas seulement un commentaire."],
  ['Data', "Derrière chaque chiffre, il y a une réalité de terrain à comprendre."],
  ['Data', "Moins d'indicateurs, mieux choisis, mieux suivis."],
  ['Data', "La donnée éclaire la décision ; elle ne la remplace pas."],
  ['Data', "Rendre la donnée visible, c'est rendre le progrès possible."],
  // Intelligence artificielle
  ['Intelligence artificielle', "L'intelligence artificielle amplifie nos capacités ; le discernement reste humain."],
  ['Intelligence artificielle', "Une IA utile répond à un vrai besoin, pas à une mode."],
  ['Intelligence artificielle', "La meilleure IA est celle qui cite ses sources."],
  ['Intelligence artificielle', "Bien questionner une IA est déjà une compétence métier."],
  ['Intelligence artificielle', "L'IA apprend des données ; nous apprenons de ses erreurs."],
  ['Intelligence artificielle', "Automatiser la recherche pour libérer du temps d'expertise."],
  ['Intelligence artificielle', "La confiance dans l'IA se construit par la transparence et la vérification."],
  ['Intelligence artificielle', "L'IA ne remplace pas l'expert ; elle lui rend du temps."],
  ['Intelligence artificielle', "Avec l'IA, la question devient aussi importante que la réponse."],
  ['Intelligence artificielle', "Expérimenter l'IA en petit, c'est apprendre sans risquer gros."],
  // Lean Management
  ['Lean Management', "La perfection est atteinte, non quand il n'y a plus rien à ajouter, mais quand il n'y a plus rien à retrancher.", 'Antoine de Saint-Exupéry', 'Terre des hommes'],
  ['Lean Management', "Là où il n'y a pas de standard, il ne peut y avoir d'amélioration.", 'Taiichi Ohno'],
  ['Lean Management', "Aller voir sur le terrain évite bien des débats en salle."],
  ['Lean Management', "Chaque gaspillage supprimé est du temps rendu à la valeur."],
  ['Lean Management', "Un problème visible est un problème à moitié résolu."],
  ['Lean Management', "Le flux compte davantage que la vitesse de chacun."],
  ['Lean Management', "Simplifier est l'une des formes les plus exigeantes de l'intelligence."],
  ['Lean Management', "Poser cinq fois « pourquoi » avant de chercher une solution."],
  ['Lean Management', "La valeur se définit du point de vue de celui qui la reçoit."],
  ['Lean Management', "Arrêter de commencer, commencer à finir."],
  // Leadership
  ['Leadership', "Un leader crée les conditions pour que chacun donne le meilleur de lui-même."],
  ['Leadership', "Écouter vraiment est le premier acte de leadership."],
  ['Leadership', "La confiance se gagne en gouttes et se perd en litres."],
  ['Leadership', "Donner du sens, c'est donner de l'énergie."],
  ['Leadership', "Le leadership se mesure à la progression de l'équipe, pas à la place de son leader."],
  ['Leadership', "Montrer l'exemple reste la forme de communication la plus convaincante."],
  ['Leadership', "Décider, c'est aussi accepter de renoncer."],
  ['Leadership', "Un bon cap vaut mieux qu'un plan trop détaillé."],
  ['Leadership', "Reconnaître le travail des autres ne coûte rien et rapporte beaucoup."],
  ['Leadership', "Le courage managérial, c'est dire les choses avec clarté et bienveillance."],
  // Créativité
  ['Créativité', "Dans les champs de l'observation, le hasard ne favorise que les esprits préparés.", 'Louis Pasteur'],
  ['Créativité', "La créativité aime les contraintes : elles l'obligent à inventer."],
  ['Créativité', "Pour avoir une bonne idée, commencez par en avoir beaucoup."],
  ['Créativité', "Une idée folle aujourd'hui peut devenir l'évidence de demain."],
  ['Créativité', "Suspendre son jugement, c'est laisser les idées respirer."],
  ['Créativité', "La curiosité est le carburant de la créativité."],
  ['Créativité', "Changer de point de vue suffit parfois à changer la solution."],
  ['Créativité', "Oser une idée imparfaite, c'est inviter les autres à l'améliorer."],
  ['Créativité', "Le jeu est une façon sérieuse de réfléchir autrement."],
  ['Créativité', "Les idées se multiplient quand on les partage."],
  // Intelligence collective
  ['Intelligence collective', "Ensemble, nous voyons ce qu'aucun de nous ne voit seul."],
  ['Intelligence collective', "La diversité des regards est la richesse d'une équipe."],
  ['Intelligence collective', "La meilleure idée de la réunion peut venir de celui qui ne parle pas encore."],
  ['Intelligence collective', "Une décision partagée est une décision mieux appliquée."],
  ['Intelligence collective', "Construire sur l'idée de l'autre plutôt que la contredire."],
  ['Intelligence collective', "Le savoir partagé grandit ; le savoir gardé s'appauvrit."],
  ['Intelligence collective', "Une équipe forte transforme ses désaccords en meilleures solutions."],
  ['Intelligence collective', "Chacun détient une pièce du puzzle ; la réunion sert à l'assembler."],
  ['Intelligence collective', "Donner la parole, c'est donner une chance à une meilleure idée."],
  ['Intelligence collective', "Le collectif va plus loin quand chacun se sent légitime pour contribuer."],
  // Amélioration continue
  ['Amélioration continue', "Vingt fois sur le métier remettez votre ouvrage.", 'Nicolas Boileau', 'L\'Art poétique'],
  ['Amélioration continue', "Je n'ai fait celle-ci plus longue que parce que je n'ai pas eu le loisir de la faire plus courte.", 'Blaise Pascal', 'Les Provinciales'],
  ['Amélioration continue', "Un petit progrès chaque semaine finit par faire une grande différence."],
  ['Amélioration continue', "L'erreur est une information, pas une faute."],
  ['Amélioration continue', "S'améliorer, c'est rendre demain un peu plus simple qu'aujourd'hui."],
  ['Amélioration continue', "Le retour d'expérience transforme chaque projet en apprentissage."],
  ['Amélioration continue', "Mieux vaut un pas concret qu'un grand plan qui attend."],
  ['Amélioration continue', "Planifier, faire, vérifier, ajuster : et recommencer."],
  ['Amélioration continue', "Ce qui est bien fait aujourd'hui peut être mieux fait demain."],
  ['Amélioration continue', "La régularité bat l'intensité sur la durée."],
  ['Amélioration continue', "Une amélioration non partagée est une amélioration à moitié perdue."],
  ['Innovation', "Une contrainte bien comprise est souvent le point de départ d'une innovation."],
  ['Leadership', "Prendre soin de l'équipe, c'est prendre soin du résultat."],
  ['Data', "Avant de collecter une donnée, demandez-vous qui l'utilisera."],
];

export const QUOTES: Quote[] = RAW.map(([theme, text, author, source], i) => ({
  id: `q${String(i + 1).padStart(3, '0')}`,
  theme,
  text,
  author: author ?? null,
  source,
}));

export const QUOTE_BY_ID = new Map(QUOTES.map((q) => [q.id, q]));
