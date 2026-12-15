// Appli Code v2 : démarches pas à pas, conduite, grille de l'examen pratique, voiture à débloquer, badges.
// Faits vérifiés par Claude le 15/12/2026 sur les pages officielles citées dans chaque « src ».
// Profil : Adrien, 34 ans (né en 1992), Paris 11e, En Voiture Simone (pack du 02/04/2021, 20 crédits prolongés au 07/07/2027, pas de NEPH fait par EVS).
window.PERMIS = {
SRC: {
  F2828: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2828",   // permis B : inscription, pièces, épreuve pratique, CEPC, titre (vérifiée le 26/05/2025)
  F33694: "https://www.service-public.gouv.fr/particuliers/vosdroits/F33694", // examen du code : 30 €, opérateurs, 40 questions, 35 pour réussir, 5 ans (vérifiée le 27/04/2026)
  R59785: "https://www.service-public.gouv.fr/particuliers/vosdroits/R59785", // RdvPermis : réservation de l'examen pratique (vérifiée le 15/01/2025)
  F2390: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2390",   // permis probatoire (vérifiée le 15/01/2026)
  SR_B: "https://www.securite-routiere.gouv.fr/les-differents-permis-de-conduire/permis-auto-categorie-b/passer-son-permis-b", // déroulé 32 min, 4 compétences, résultats 48 h
  GUIDE: "https://saone-et-loire.gouv.fr/contenu/telechargement/11264/135367/file/guide_b_version_1er_janvier_2018.pdf" // guide d'évaluation DSCR (grille, 20 points minimum)
},
// ---- démarches, dans l'ordre. b = badge, xp = gain, quand = date cible du plan (aaaa-mm-jj)
etapes: [
 {id:"photo",titre:"Photo-signature numérique",b:"Tête d'affiche",xp:60,quand:"2026-12-19",
  pourquoi:"La demande de permis en ligne demande une photo d'identité ou une photo-signature numérique.",
  comment:["Va chez un photographe ou dans une cabine qui délivre la photo-signature numérique (e-photo) pour l'ANTS.","Garde le code à 22 caractères du ticket : c'est lui que tu saisis dans la demande."],
  docs:["Ticket avec le code e-photo"],src:"F2828"},
 {id:"pieces",titre:"Scanner tes justificatifs",b:"Dossier béton",xp:40,quand:"2026-12-19",
  pourquoi:"Les pièces sont envoyées en photo ou en scan pendant la demande en ligne.",
  comment:["Pièce d'identité en cours de validité (recto verso).","Justificatif de domicile de moins de 6 mois.","Pas d'ASSR 2 (seulement avant 21 ans) ni de JDC (seulement de 17 à 25 ans) : à 34 ans, rien de tout ça."],
  docs:["Carte d'identité ou passeport","Facture ou quittance de moins de 6 mois"],src:"F2828"},
 {id:"neph",titre:"Demander ton NEPH",b:"Numéro officiel",xp:120,quand:"2026-12-20",
  pourquoi:"Sans numéro de dossier (NEPH), pas d'examen du code. EVS ne l'a pas demandé pour toi (réponse du 04/11) : tu le fais toi-même.",
  comment:["Sur permisdeconduire.ants.gouv.fr, crée ton compte puis choisis l'inscription au permis « par vous-même ».","Catégorie B, formule classique. Ajoute le code e-photo et les scans.","Tu reçois le NEPH par mail quand le dossier est validé."],
  lien:["Faire la demande (ANTS)","https://permisdeconduire.ants.gouv.fr/"],src:"F2828"},
 {id:"neph-evs",titre:"Donner ton NEPH à EVS",b:"Relié au réseau",xp:60,quand:"2027-01-10",
  pourquoi:"L'auto-école réserve ta place à l'examen pratique sur RdvPermis : il lui faut ton NEPH. Et deux points à faire confirmer par écrit.",
  comment:["Dans l'appli EVS : Profil > Contacter, ou nouvelle demande sur aide.envoituresimone.com (l'ancien ticket est clos).","Envoie le message prêt ci-dessous."],
  texte:"Bonjour,\nJ'ai un Pack Permis depuis le 02/04/2021 (crédits prolongés jusqu'au 07/07/2027, demande 1121048).\nVoici mon numéro NEPH : [NEPH]. Pouvez-vous le rattacher à mon dossier ?\nDeux questions :\n1. La loi prévoit 20 heures de conduite minimum. Avec 20 crédits dont 2 pour l'examen, il me reste 18 h : comment ça se passe pour les 2 h manquantes ?\n2. Après la réussite, faites-vous la demande de fabrication du permis, ou dois-je la faire sur le site de l'ANTS ?\nMerci,\nAdrien",
  lien:["Aide En Voiture Simone","https://aide.envoituresimone.com/hc/fr"],src:"F2828"},
 {id:"code-resa",titre:"Réserver l'examen du code",b:"Rendez-vous pris",xp:100,quand:"2027-02-06",
  pourquoi:"Le code se passe chez un opérateur agréé, 30 € à payer en réservant (et à repayer en cas d'échec).",
  comment:["Attends d'avoir fait 35/40 ou plus à 3 examens blancs d'affilée dans l'appli.","Choisis un opérateur agréé : La Poste, SGS, Dekra, Pearson Vue ou Bureau Veritas. Il te demande ton NEPH.","Vise le 26/02/2027, ou un peu avant si tu es prêt."],
  docs:["NEPH","Pièce d'identité le jour J"],src:"F33694"},
 {id:"code",titre:"Passer le code",b:"35 sur 40",xp:300,quand:"2027-02-26",
  pourquoi:"40 questions, il en faut 35 justes. Réussi, il reste valable 5 ans pour passer la conduite.",
  comment:["Arrive en avance avec ta pièce d'identité.","Le résultat arrive par mail ou par courrier."],src:"F33694"},
 {id:"lecons",titre:"Les leçons de conduite",b:"Premier kilomètre",xp:150,quand:"2027-03-15",
  pourquoi:"Tes 20 crédits EVS = 18 h de leçons + l'examen. Valables jusqu'au 07/07/2027. Le minimum légal est de 20 h de formation pratique : à faire confirmer par EVS (message de l'étape 4).",
  comment:["Réserve tes leçons dans l'appli EVS, de préférence 2 par semaine.","Compte tes heures dans l'onglet Conduite.","Avant chaque leçon, ouvre « Avant ta leçon »."],src:"F2828"},
 {id:"pratique-resa",titre:"Réserver l'examen pratique",b:"Date fixée",xp:100,quand:"2027-05-15",
  pourquoi:"En auto-école, c'est l'école qui te réserve une place sur RdvPermis : tu choisis le centre, la date et le créneau avec ton formateur.",
  comment:["Demande-le à EVS quand ton formateur te juge prêt.","Une absence sans justificatif bloque toute nouvelle réservation pendant 40 jours."],src:"R59785"},
 {id:"pratique",titre:"Passer la conduite",b:"Permis en poche",xp:500,quand:"2027-06-15",
  pourquoi:"32 minutes dont au moins 25 de conduite, 2 manœuvres, une vérification et 2 questions. Il faut 20 points et aucune erreur éliminatoire.",
  comment:["Révise les cartes du Jour J.","Pas de résultat donné sur place : il est en ligne sous 48 h (hors week-end et jours fériés)."],
  lien:["Résultats du permis","https://www.securite-routiere.gouv.fr/resultats-du-permis-de-conduire"],src:"SR_B"},
 {id:"cepc",titre:"Télécharger ton CEPC",b:"Papier provisoire",xp:60,quand:"2027-06-17",
  pourquoi:"Le certificat d'examen sert de permis pendant 4 mois en France, avec ta pièce d'identité.",
  comment:["Télécharge-le dès que le résultat est en ligne.","Garde-le dans la voiture avec ta pièce d'identité."],src:"F2828"},
 {id:"titre",titre:"Recevoir le vrai permis",b:"Carte rose",xp:100,quand:"2027-06-20",
  pourquoi:"Pour un premier permis, demande à EVS si elle fait la demande de fabrication ; sinon tu la fais en ligne sur le site de l'ANTS.",
  comment:["Tu suis la fabrication sur le site de l'ANTS avec ton numéro de dossier.","Envoi en lettre suivie, environ 15 jours après le SMS de validation."],
  lien:["Suivre la fabrication (ANTS)","https://permisdeconduire.ants.gouv.fr/"],src:"F2828"},
 {id:"probatoire",titre:"Le permis probatoire",b:"Jeune conducteur",xp:60,quand:"2027-06-20",
  pourquoi:"3 ans avec 6 points au départ (+2 par an jusqu'à 12), et le « A » à l'arrière de la voiture.",
  comment:["Option : une formation complémentaire de 7 h, entre le 6e et le 12e mois, dans une école labellisée, ramène la période à 2 ans.","Pense au « A » avant le premier trajet."],src:"F2390"}
],
aideFT:"Aide au permis de France Travail : déjà traitée (tâche QG argent-d9c5d2, faite).",
// ---- conduite : les compétences notées à l'épreuve pratique (guide d'évaluation DSCR, 1er janvier 2018)
comp: [
 {t:"Connaître et maîtriser son véhicule",l:[["s1","S'installer et assurer la sécurité à bord",2],["s2","Effectuer des vérifications du véhicule",3],["s3","Connaître et utiliser les commandes",3]]},
 {t:"Appréhender la route",l:[["r1","Prendre l'information",3],["r2","Adapter son allure aux circonstances",3],["r3","Appliquer la réglementation",3]]},
 {t:"Partager la route avec les autres usagers",l:[["p1","Communiquer avec les autres usagers",3],["p2","Partager la chaussée",3],["p3","Maintenir des espaces de sécurité",3]]},
 {t:"Autonomie et conscience du risque",l:[["a1","Analyse des situations",1],["a2","Adaptation aux situations",1],["a3","Conduite autonome",1]]},
 {t:"Bonus",l:[["b1","Courtoisie au volant",1],["b2","Conduite économique et respectueuse de l'environnement",1]]}
],
manoeuvres:["Freinage pour s'arrêter avec précision","Une manœuvre en marche arrière"],
heuresEVS:18,
// ---- voiture à débloquer (niveau = index de D.niveaux)
couleurs:[[0,"Tomate","#E5432B"],[1,"Bleu de travail","#2B5BD7"],[2,"Encre","#1B1714"],[3,"Vert feu","#2F8F4E"],[4,"Moutarde","#D9A21B"],[5,"Rose bonbon","#E46C93"],[6,"Gris béton","#8A8278"],[8,"Or du 35/40","#B8892B"]],
accessoires:[["bandes",2,"Bandes de course"],["toit",3,"Toit contrasté"],["aileron",5,"Aileron"],["phares",6,"Phares jaunes"],["plaque",7,"Plaque perso"],["a",null,"Le « A » (permis obtenu)"]],
// ---- vannes du boss du dimanche
boss:["Le boss du dimanche. 10 questions, celles qui te font tomber.","Le boss a lu tes erreurs. Il les a toutes gardées.","Dimanche, jour du boss. 8 sur 10 pour le badge."]
};
