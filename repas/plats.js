/* Catalogue. Aucune donnée de la famille ici : ce fichier est public.
   Ingrédient : nom | rayon | unité | étiquettes (allergènes, viande...) */
const RAYONS = {F:'Fruits et légumes', V:'Boucherie et poisson', C:'Frais', E:'Épicerie', B:'Boulangerie'};
const ING = {}, PLATS = {};
`tomate|Tomates|F|g|
courgette|Courgettes|F|g|
aubergine|Aubergines|F|g|
poivron|Poivrons|F|g|
carotte|Carottes|F|g|
pdt|Pommes de terre|F|g|
oignon|Oignons|F|g|
ail|Ail (gousses)|F|pc|
poireau|Poireaux|F|g|
champignon|Champignons|F|g|
epinard|Épinards|F|g|
brocoli|Brocoli|F|g|
choufleur|Chou-fleur|F|g|
haricot|Haricots verts|F|g|
petitpois|Petits pois|F|g|
endive|Endives|F|pc|
potiron|Potiron|F|g|
fenouil|Fenouil|F|g|
betterave|Betteraves cuites|F|g|
concombre|Concombre|F|g|
salade|Salade verte|F|g|
avocat|Avocats|F|pc|
celeri|Céleri|F|g|cel
navet|Navets|F|g|
choux|Chou|F|g|
patate|Patates douces|F|g|
citron|Citrons|F|pc|
herbes|Herbes fraîches (bouquets)|F|pc|
coriandre|Coriandre (bouquets)|F|pc|
pomme|Pommes|F|pc|
poire|Poires|F|pc|
banane|Bananes|F|pc|
fraise|Fraises|F|g|
orange|Oranges|F|pc|
melon|Melon|F|pc|
poulet|Poulet (filets)|V|g|via
cuisse|Cuisses de poulet|V|pc|via
pouletent|Poulet entier|V|g|via
dinde|Dinde ou chapon|V|g|via
canard|Confit de canard (cuisses)|V|pc|via
boeufh|Bœuf haché|V|g|via
boeufm|Bœuf à mijoter|V|g|via
boeufr|Rôti de bœuf|V|g|via
steak|Steaks|V|pc|via
veau|Veau à mijoter|V|g|via
agneau|Gigot d'agneau|V|g|via
merguez|Merguez|V|pc|via
porc|Rôti ou filet mignon de porc|V|g|via porc
saucisse|Saucisses|V|pc|via porc
chair|Chair à saucisse|V|g|via porc
jambon|Jambon blanc|C|pc|via porc
lardon|Lardons|C|g|via porc
saumon|Saumon|V|g|poi
saumonf|Saumon fumé|C|g|poi
cabillaud|Poisson blanc|V|g|poi
crevette|Crevettes|V|g|cru
moule|Moules|V|g|cru
stjacques|Noix de Saint-Jacques|V|pc|cru
oeuf|Œufs|C|pc|oeuf
lait|Lait|C|ml|lait
creme|Crème|C|ml|lait
beurre|Beurre|C|g|lait
gruyere|Fromage râpé|C|g|lait
comte|Comté|C|g|lait
parmesan|Parmesan|C|g|lait
mozza|Mozzarella|C|g|lait
feta|Feta|C|g|lait
chevre|Chèvre|C|g|lait
raclette|Fromage à raclette|C|g|lait
charcut|Charcuterie|C|g|via porc
ricotta|Ricotta|C|g|lait
yaourt|Yaourts nature|C|pc|lait
tofu|Tofu|C|g|soja
galveg|Galettes de légumes|C|pc|gl oeuf soja
pfeuil|Pâte feuilletée|C|pc|gl lait
pbrisee|Pâte brisée|C|pc|gl lait
ppizza|Pâte à pizza|C|pc|gl
gnocchi|Gnocchis|C|g|gl oeuf lait
pates|Pâtes|E|g|gl
lasagne|Feuilles de lasagnes|E|g|gl oeuf
riz|Riz|E|g|
semoule|Semoule|E|g|gl
quinoa|Quinoa|E|g|
nouille|Nouilles chinoises|E|g|gl oeuf
lentille|Lentilles|E|g|
poischiche|Pois chiches (bocal)|E|g|
haricotr|Haricots rouges (bocal)|E|g|
mais|Maïs (boîte)|E|g|
coulis|Coulis de tomate|E|g|
olive|Olives|E|g|
capre|Câpres|E|g|
thon|Thon en boîte|E|g|poi
coco|Lait de coco|E|ml|
curry|Curry (cuillères)|E|pc|mou cel
piment|Piment doux et cumin (cuillères)|E|pc|
soja|Sauce soja|E|ml|soja gl
moutarde|Moutarde|E|g|mou
farine|Farine|E|g|gl
sarrasin|Galettes de sarrasin|C|pc|gl
tortilla|Galettes de blé|E|pc|gl
vin|Vin|E|ml|alc
marron|Marrons cuits|E|g|
noix|Noix|E|g|noix
pruneau|Pruneaux|E|g|
bouillon|Bouillon (cubes)|E|pc|cel gl
painmie|Pain burger|B|pc|gl ses lait oeuf
pain|Pain|B|g|gl
biscuit|Biscuits à la cuillère|E|pc|gl oeuf lait
sucre|Sucre|E|g|
chocolat|Chocolat noir|E|g|lait soja noix
glace|Glace|C|ml|lait oeuf noix
compote|Compote|E|g|`.split('\n').forEach(l => { const [id,n,r,u,t] = l.split('|'); ING[id] = {id, n, r, u, t: t ? t.split(' ') : []}; });

/* Plat : id | nom | minutes | famille | saison h/e | repères f=fête m=facile à mâcher l=léger | ingrédients par adulte (~ = se sert à part) | version sans viande | recette */
`hachis|Hachis parmentier|60|boeuf|h|m|boeufh:120 pdt:250 oignon:40 lait:40 beurre:10 ~gruyere:20||Cuire les pommes de terre et les écraser avec le lait et le beurre.>Faire revenir l'oignon et la viande.>Viande au fond, purée dessus, fromage, 25 min au four à 200 °C.
blanquette|Blanquette de veau, riz|120|veau|h|fm|veau:180 carotte:80 ~champignon:60 oignon:30 creme:40 farine:8 beurre:8 riz:60 bouillon:.3||Couvrir la viande d'eau avec bouillon, carottes et oignon, 1 h 30 à feu doux.>Faire une sauce avec beurre, farine, un peu de jus et la crème.>Ajouter les champignons poêlés et servir avec le riz.
bourgui|Bœuf bourguignon|180|boeuf|h|fm|boeufm:200 carotte:80 oignon:50 ~champignon:50 lardon:25 vin:150 pdt:200||Faire dorer la viande et les lardons.>Ajouter oignons, carottes et vin, couvrir, 2 h 30 à feu très doux.>Ajouter les champignons à la fin, servir avec les pommes de terre.
potaufeu|Pot-au-feu|180|boeuf|h|m|boeufm:200 carotte:120 poireau:100 navet:80 pdt:150 ~moutarde:5||Démarrer la viande à l'eau froide, écumer.>Laisser frémir 2 h.>Ajouter les légumes et cuire encore 45 min.
boulettes|Boulettes de bœuf à la tomate, pâtes|40|boeuf||m|boeufh:120 coulis:120 oignon:30 pates:90 ~parmesan:10|Boulettes de pois chiches@poischiche:120|Former les boulettes avec la viande et l'oignon haché.>Les dorer, puis 15 min dans le coulis.>Servir avec les pâtes.
bolo|Spaghettis bolognaise|35|pates||m|pates:100 boeufh:90 coulis:120 carotte:40 oignon:30 ~parmesan:12||Faire revenir oignon et carotte coupés très fin, puis la viande.>Ajouter le coulis, 20 min à feu doux.>Servir sur les pâtes.
steakhv|Steak, haricots verts, pommes sautées|30|boeuf|||steak:1 ~haricot:150 pdt:200 beurre:8|Galettes de légumes@galveg:2|Faire sauter les pommes de terre 20 min.>Cuire les haricots 10 min à l'eau.>Saisir les steaks au dernier moment.
burger|Burgers maison, salade|25|boeuf|||painmie:1 boeufh:120 ~tomate:50 ~salade:30 ~oignon:15 ~comte:20|Galette de légumes à la place@galveg:1|Cuire les steaks.>Toaster les pains.>Chacun garnit le sien comme il veut.
chili|Chili con carne, riz|45|boeuf|h|m|boeufh:100 haricotr:100 coulis:100 oignon:40 poivron:40 piment:.3 riz:60||Faire revenir oignon, poivron et viande.>Ajouter coulis, haricots et épices, 30 min.>Servir avec le riz.
rotiboeuf|Rôti de bœuf, gratin dauphinois|90|boeuf||f|boeufr:180 pdt:250 creme:100 lait:50 ail:.3 ~haricot:120|Tarte fine aux légumes@pfeuil:.3 courgette:100|Pommes de terre en rondelles avec crème, lait et ail, 1 h au four à 170 °C.>Rôti au four à 220 °C, 15 min par 500 g.>Laisser reposer la viande 10 min avant de couper.
gigot|Gigot d'agneau, haricots verts|100|agneau||f|agneau:230 ail:1 herbes:.1 haricot:150 pdt:150|Légumes farcis@tomate:200 riz:50|Piquer le gigot d'ail, saler, ajouter les herbes.>Au four à 200 °C, 15 min par 500 g.>Reposer 15 min, servir avec les légumes.
pouletroti|Poulet rôti, pommes de terre au four|90|volaille||fm|pouletent:350 pdt:250 ail:.5 ~herbes:.1 beurre:8|Galettes de légumes@galveg:2|Beurrer et saler le poulet.>L'entourer de pommes de terre, 1 h 15 au four à 200 °C.>Arroser deux fois en cours de cuisson.
curry|Curry de poulet au lait de coco, riz|35|volaille||m|poulet:140 coco:80 oignon:40 carotte:60 curry:.5 riz:70 ~coriandre:.1|Pois chiches au curry@poischiche:120|Dorer l'oignon et le poulet.>Ajouter curry, carottes et lait de coco, 20 min.>Servir avec le riz.
basquaise|Poulet basquaise, riz|60|volaille|e|m|cuisse:1 tomate:150 poivron:120 oignon:40 riz:60||Dorer les cuisses.>Faire fondre oignons, poivrons et tomates.>Remettre le poulet, 40 min à couvert.
escalope|Escalope à la crème, champignons, tagliatelles|25|volaille|||poulet:140 ~champignon:80 creme:50 pates:80||Dorer les escalopes et les réserver.>Poêler les champignons, ajouter la crème.>Remettre le poulet 5 min, servir avec les pâtes.
puree|Poulet et purée maison|40|volaille||m|poulet:140 pdt:250 lait:40 beurre:12 ~petitpois:80|Œufs au plat@oeuf:2|Cuire les pommes de terre 20 min et les écraser avec lait et beurre.>Poêler le poulet à feu moyen.>Servir avec les petits pois.
dindemarron|Dinde ou chapon aux marrons|180|volaille|h|fm|dinde:400 marron:100 pdt:150 beurre:15 oignon:40 pomme:.5|Feuilleté aux champignons@pfeuil:.3 champignon:120|Beurrer et saler la volaille.>Au four à 170 °C, environ 45 min par kilo, en arrosant souvent.>Ajouter marrons, pommes et pommes de terre pour la dernière heure.
canardsar|Confit de canard, pommes sarladaises|40|volaille|h|f|canard:1 pdt:250 ail:.5 ~herbes:.1 ~salade:40||Faire fondre le confit à la poêle.>Cuire les pommes de terre dans la graisse.>Ajouter ail et persil à la fin.
wok|Wok de poulet aux légumes, nouilles|25|volaille||l|poulet:120 nouille:70 carotte:60 ~poivron:60 brocoli:80 soja:15|Tofu sauté@tofu:120|Saisir le poulet en lamelles.>Ajouter les légumes, 6 min à feu vif.>Mélanger avec les nouilles et la sauce soja.
fajitas|Fajitas au poulet|25|volaille||l|tortilla:2 poulet:120 ~poivron:80 ~oignon:40 ~avocat:.5 ~mais:40 piment:.3|Haricots rouges épicés@haricotr:120|Poêler poulet, poivrons et oignons avec les épices.>Réchauffer les galettes.>Tout poser sur la table, chacun garnit.
couscous|Couscous|75|volaille||fm|semoule:80 cuisse:1 ~merguez:1 carotte:100 courgette:100 navet:60 poischiche:60 bouillon:.3|Double légumes et pois chiches@poischiche:80 carotte:60|Cuire poulet et légumes dans le bouillon, 45 min.>Ajouter les pois chiches.>Griller les merguez à part, préparer la semoule.
petitsale|Saucisses aux lentilles|50|porc|h|m|saucisse:1 lentille:80 carotte:60 oignon:40 ~moutarde:5|Œuf mollet@oeuf:1|Cuire lentilles, carottes et oignon 25 min.>Dorer les saucisses à part.>Réunir 5 min avant de servir.
mignon|Filet mignon à la moutarde, haricots verts|45|porc||f|porc:160 moutarde:12 creme:50 haricot:150 riz:50||Dorer le filet mignon entier.>Couvrir, 25 min à feu doux.>Finir la sauce avec moutarde et crème.
rotiporc|Rôti de porc aux pommes et pruneaux|90|porc|h|fm|porc:180 pomme:1 ~pruneau:30 pdt:200 oignon:30||Dorer le rôti avec l'oignon.>1 h 10 au four à 170 °C avec un verre d'eau.>Ajouter pommes et pruneaux à mi-cuisson.
endives|Endives au jambon|50|porc|h|m|endive:2 jambon:2 lait:150 farine:12 beurre:12 gruyere:25||Cuire les endives 20 min à la vapeur et bien les égoutter.>Les rouler dans le jambon.>Napper de béchamel et de fromage, 20 min au four.
farcies|Tomates farcies, riz|65|porc|e|m|tomate:250 chair:120 oignon:30 riz:60 ~herbes:.1||Vider les tomates, les farcir de viande et d'oignon.>Les poser sur le riz cru, avec leur jus et un verre d'eau.>50 min au four à 180 °C.
quiche|Quiche lorraine, salade|45|oeuf||lm|pbrisee:.25 oeuf:1 lardon:40 creme:50 lait:40 ~salade:40||Étaler la pâte, ajouter les lardons dorés.>Battre œufs, crème et lait, verser.>35 min au four à 180 °C.
croque|Croque-monsieur, salade|20|porc||l|pain:100 jambon:1 gruyere:40 beurre:8 ~salade:50|Tomate et chèvre@tomate:60 chevre:30|Beurrer le pain, garnir de jambon et de fromage.>10 min au four.>Servir avec la salade.
galette|Galettes de sarrasin complètes|20|oeuf||l|sarrasin:2 ~jambon:1 oeuf:1 gruyere:40 ~champignon:40||Chauffer la galette avec un peu de beurre.>Casser l'œuf, ajouter fromage et jambon.>Replier les bords et servir.
raclette|Raclette|30|fromage|h||raclette:180 pdt:250 ~charcut:90 ~salade:40||Cuire les pommes de terre avec la peau, 25 min.>Disposer fromage et charcuterie.>Chacun fait fondre le sien.
tartiflette|Tartiflette|70|fromage|h||pdt:250 raclette:100 lardon:50 oignon:50 creme:40 ~salade:40||Cuire les pommes de terre.>Faire revenir oignons et lardons, mélanger avec la crème.>Couvrir de fromage, 25 min au four.
saumonriz|Saumon au four, riz et brocoli|30|poisson||ml|saumon:140 riz:65 ~brocoli:150 citron:.25 creme:30|Omelette@oeuf:2|Saumon au four 15 min à 180 °C.>Cuire le riz et le brocoli.>Sauce : crème et citron tièdes.
encroute|Saumon en croûte, épinards|60|poisson||fm|saumon:160 pfeuil:.35 epinard:150 creme:30 oeuf:.25 citron:.2||Poser épinards bien essorés et saumon sur la pâte.>Refermer et dorer à l'œuf.>35 min au four à 190 °C.
cabilla|Poisson blanc, purée de carottes|30|poisson||ml|cabillaud:150 carotte:180 pdt:100 beurre:10 citron:.25|Œufs mollets@oeuf:2|Cuire carottes et pommes de terre, écraser avec le beurre.>Poisson au four 12 min à 180 °C.>Un filet de citron et c'est prêt.
parmpoisson|Parmentier de poisson|50|poisson||m|cabillaud:130 pdt:230 poireau:100 creme:30 lait:40 beurre:8||Écraser les pommes de terre cuites avec lait et beurre.>Fondue de poireaux à la crème, ajouter le poisson.>Purée dessus, 20 min au four.
paella|Paella|60|poisson|e|f|riz:80 crevette:80 ~moule:120 poulet:80 ~poivron:50 petitpois:40 tomate:60 bouillon:.3||Dorer le poulet, ajouter poivron et tomate.>Ajouter riz et bouillon, 18 min sans remuer.>Poser crevettes, moules et petits pois pour les 8 dernières minutes.
moules|Moules à la crème, frites au four|35|poisson|e||moule:500 creme:40 oignon:30 ~herbes:.1 pdt:250||Pommes de terre en bâtonnets au four, 30 min à 210 °C.>Ouvrir les moules à feu vif avec l'oignon.>Ajouter la crème et les herbes.
stjacques|Saint-Jacques, fondue de poireaux, riz|30|poisson|h|fm|stjacques:4 poireau:200 creme:50 beurre:12 riz:60|Œuf poché sur les poireaux@oeuf:1|Fondre les poireaux 20 min au beurre, ajouter la crème.>Saisir les noix 1 min 30 par face.>Servir tout de suite avec le riz.
patesaumon|Pâtes au saumon fumé|15|poisson||ml|pates:100 saumonf:50 creme:60 citron:.2 ~herbes:.1|Courgettes à la place du saumon@courgette:120|Cuire les pâtes.>Tiédir crème et citron.>Ajouter le saumon hors du feu.
nicoise|Salade niçoise|25|poisson|e|l|thon:70 tomate:120 haricot:80 oeuf:1 pdt:100 ~olive:20 ~oignon:15||Cuire haricots, pommes de terre et œufs durs.>Tout couper.>Assaisonner au dernier moment.
omelette|Omelette aux pommes de terre, salade|25|oeuf||ml|oeuf:2.5 pdt:150 ~oignon:30 ~salade:50||Dorer les pommes de terre en petits dés.>Verser les œufs battus.>Cuire à feu doux, retourner si on veut.
soupepot|Soupe de potiron, tartines de fromage|35|legumes|h|ml|potiron:250 pdt:80 oignon:30 ~creme:20 pain:60 comte:30||Cuire potiron, pommes de terre et oignon 25 min.>Mixer avec un peu de crème.>Griller les tartines au four.
soupelegumes|Soupe de légumes, œuf mollet|35|legumes|h|ml|carotte:100 poireau:100 pdt:100 navet:40 oeuf:1 pain:50||Couper et cuire les légumes 25 min.>Mixer, plus ou moins lisse.>Œufs 6 min dans l'eau bouillante.
ratatouille|Ratatouille, riz, œuf au plat|55|legumes|e|ml|aubergine:120 courgette:120 poivron:80 tomate:150 oignon:40 riz:60 oeuf:1||Faire revenir chaque légume séparément.>Réunir, 35 min à feu doux.>Servir avec riz et œuf au plat.
dahl|Dahl de lentilles, riz|35|legumes||ml|lentille:80 coco:80 oignon:40 carotte:60 curry:.5 riz:60 ~coriandre:.1||Faire revenir oignon et curry.>Ajouter lentilles, carottes, eau et lait de coco, 25 min.>Servir avec le riz.
lasagnev|Lasagnes épinards ricotta|60|legumes||m|lasagne:70 epinard:180 ricotta:80 coulis:100 mozza:40||Mélanger épinards cuits et ricotta.>Alterner feuilles, coulis et garniture.>Mozzarella dessus, 35 min au four à 180 °C.
gratincourg|Gratin de courgettes et chèvre|45|legumes|e|ml|courgette:250 riz:50 oeuf:.75 creme:50 ~chevre:35||Poêler les courgettes 10 min.>Mélanger avec riz cuit, œufs et crème.>Chèvre dessus, 25 min au four.
gratinchou|Gratin de chou-fleur et pommes de terre|50|legumes|h|ml|choufleur:200 pdt:130 lait:130 farine:10 beurre:10 gruyere:30||Cuire chou-fleur et pommes de terre 15 min.>Napper de béchamel.>Fromage dessus, 20 min au four.
quinoa|Bol quinoa, patate douce, pois chiches|35|legumes||l|quinoa:65 patate:150 poischiche:80 ~avocat:.5 ~concombre:60 citron:.25||Rôtir patate douce et pois chiches 25 min.>Cuire le quinoa.>Assembler avec avocat, concombre et citron.
carbo|Pâtes à la carbonara|20|pates||m|pates:100 oeuf:1 lardon:50 parmesan:25|Champignons à la place@champignon:90|Dorer les lardons.>Mélanger œufs et parmesan.>Verser sur les pâtes hors du feu avec un peu d'eau de cuisson.
patestomate|Pâtes tomate, mozzarella, basilic|20|pates||ml|pates:100 coulis:120 mozza:50 ail:.3 ~herbes:.1||Chauffer coulis et ail 10 min.>Cuire les pâtes.>Ajouter mozzarella et basilic.
gnocchis|Gnocchis poêlés, courgettes, parmesan|20|pates||ml|gnocchi:180 ~courgette:120 parmesan:15 creme:30||Poêler les courgettes.>Ajouter les gnocchis, 5 min.>Finir avec crème et parmesan.
pizza|Pizza maison|35|pates||l|ppizza:.5 coulis:60 mozza:70 ~jambon:.5 ~champignon:40 ~olive:12||Étaler la pâte et le coulis.>Garnir par moitiés selon les goûts.>12 min au four très chaud.
risotto|Risotto aux champignons|40|legumes|h|fm|riz:80 champignon:120 oignon:25 parmesan:20 beurre:12 bouillon:.3||Dorer les champignons et les réserver.>Nacrer riz et oignon, ajouter le bouillon louche par louche, 18 min.>Finir avec beurre, parmesan et champignons.
rizcant|Riz sauté aux œufs, petits pois|20|legumes||ml|riz:75 oeuf:1.5 petitpois:70 carotte:40 ~crevette:50 ~oignon:20|Sans crevettes@oeuf:.5|Cuire le riz, le laisser refroidir un peu.>Brouiller les œufs.>Tout sauter ensemble 5 min.
soupecar|Velouté de carottes, pommes de terre au four|60|legumes|h|ml|carotte:220 pdt:250 coco:40 oignon:30 ~herbes:.1||Pommes de terre entières au four, 50 min à 200 °C.>Cuire carottes et oignon 20 min.>Mixer avec le lait de coco.
lasagneb|Lasagnes à la bolognaise|80|pates||m|lasagne:70 boeufh:100 coulis:130 lait:100 farine:10 beurre:10 oignon:30 gruyere:25||Faire une bolognaise avec viande, oignon et coulis.>Préparer une béchamel.>Alterner les couches, fromage dessus, 40 min au four à 180 °C.
gratinpates|Gratin de pâtes au jambon|40|pates||m|pates:90 jambon:1 creme:50 lait:40 gruyere:35 ~salade:40|Courgettes à la place du jambon@courgette:120|Cuire les pâtes un peu fermes.>Mélanger avec jambon, crème et lait.>Fromage dessus, 20 min au four à 200 °C.
moussaka|Moussaka|85|boeuf|e|m|aubergine:220 boeufh:100 coulis:100 oignon:40 lait:90 farine:9 beurre:9 gruyere:20||Rôtir les tranches d'aubergine au four, 25 min.>Mijoter viande, oignon et coulis.>Alterner, napper de béchamel, 35 min au four.
tajine|Tajine de poulet aux carottes et citron|75|volaille||fm|cuisse:1 carotte:150 oignon:60 citron:.3 ~olive:15 piment:.3 semoule:70 ~coriandre:.1|Pois chiches et légumes@poischiche:130|Dorer les cuisses avec l'oignon et les épices.>Ajouter carottes, citron et un verre d'eau, 50 min à couvert.>Olives à la fin, servir avec la semoule.
pouleriz|Poulet au pot, riz à la crème|100|volaille|h|m|cuisse:1 carotte:100 poireau:100 riz:60 creme:40 bouillon:.3||Couvrir poulet et légumes de bouillon, 1 h 15 à feu doux.>Cuire le riz dans un peu de ce bouillon.>Lier une louche de bouillon avec la crème.
taboule|Taboulé et poulet froid|30|volaille|e|l|semoule:60 tomate:100 concombre:80 citron:.5 herbes:.3 poulet:110|Pois chiches@poischiche:100|Gonfler la semoule avec citron et un peu d'eau.>Ajouter légumes et herbes en petits dés.>Servir froid avec le poulet cuit la veille.
barbecue|Barbecue et salade de pommes de terre|40|porc|e|f|saucisse:1 ~merguez:1 pdt:200 tomate:100 ~oignon:15 ~salade:40|Légumes grillés et galette@galveg:1 courgette:120|Cuire les pommes de terre, les assaisonner tièdes.>Préparer les tomates.>Griller les viandes, et les légumes à part.
bobun|Bo bun au bœuf|35|boeuf|e|l|nouille:70 boeufr:110 carotte:60 concombre:60 salade:40 ~coriandre:.15 soja:12 citron:.25|Tofu grillé@tofu:120|Cuire et rincer les nouilles.>Saisir le bœuf en lamelles avec la sauce soja.>Tout dresser en bol, chacun se sert.
croquelegume|Tarte aux poireaux, salade|50|legumes|h|ml|pbrisee:.25 poireau:180 oeuf:.75 creme:50 lait:30 ~gruyere:15 ~salade:40||Fondre les poireaux 15 min.>Mélanger avec œufs, crème et lait.>Verser sur la pâte, 35 min au four à 180 °C.
tartetomate|Tarte à la tomate et moutarde|45|legumes|e|l|pbrisee:.25 tomate:200 moutarde:8 gruyere:25 ~salade:40||Étaler la moutarde sur la pâte.>Fromage, puis tomates en tranches.>35 min au four à 190 °C.
minestrone|Minestrone|40|legumes||ml|carotte:80 courgette:80 tomate:100 haricotr:70 pates:35 oignon:30 ~parmesan:12||Faire revenir oignon et carotte.>Ajouter les légumes et de l'eau, 20 min.>Ajouter haricots et petites pâtes, 10 min.
saladelentille|Salade de lentilles, œuf mollet|35|legumes||l|lentille:75 carotte:50 ~oignon:15 oeuf:1 ~feta:30 ~herbes:.1||Cuire les lentilles 25 min et les laisser tiédir.>Ajouter carotte et oignon en petits dés.>Poser un œuf mollet et la feta.
currylegumes|Curry de légumes, riz|40|legumes||m|choufleur:120 patate:120 poischiche:60 coco:80 oignon:40 curry:.5 riz:65 ~coriandre:.1||Faire revenir oignon et curry.>Ajouter les légumes et le lait de coco, 25 min.>Servir avec le riz.
brandade|Brandade de poisson, salade|50|poisson||ml|cabillaud:150 pdt:220 lait:50 ail:.5 ~salade:50||Pocher le poisson 10 min dans le lait.>Écraser avec les pommes de terre et l'ail.>Gratiner 15 min au four.
verrine|Avocat et crevettes|10|ent||fm|avocat:.5 crevette:50 citron:.2 ~herbes:.05|Avocat vinaigrette@avocat:.1|Écraser l'avocat avec le citron.>Poser les crevettes.>Servir bien frais.
entsaumon|Saumon fumé, pain grillé|10|ent||f|saumonf:50 pain:40 citron:.25 creme:20||Griller le pain.>Mélanger crème et citron.>Dresser au dernier moment.
veloute|Petit velouté de potiron|30|ent|h|fml|potiron:180 oignon:20 ~creme:15||Cuire potiron et oignon 20 min.>Mixer.>Ajouter la crème au service.
betchevre|Betteraves, chèvre et noix|10|ent||f|betterave:100 ~chevre:25 noix:10||Couper les betteraves.>Ajouter chèvre et noix.>Assaisonner.
tomozza|Tomates mozzarella|10|ent|e|ml|tomate:130 mozza:50 ~herbes:.05||Trancher tomates et mozzarella.>Ajouter basilic et huile d'olive.
carrap|Carottes râpées au citron|10|ent||l|carotte:120 citron:.25||Râper les carottes.>Assaisonner avec citron et huile.
melon|Melon frais|5|ent|e|ml|melon:.4||Couper le melon et servir frais.
poirvin|Poireaux vinaigrette|25|ent|h|ml|poireau:180||Cuire les poireaux 20 min à la vapeur.>Servir tièdes avec huile et vinaigre, sans moutarde.
mousse|Mousse au chocolat|20|des||fm|chocolat:40 oeuf:1||Fondre le chocolat, ajouter les jaunes.>Incorporer les blancs en neige.>3 h au frais. Œufs crus : très frais, à éviter pour les personnes fragiles.
tartepomme|Tarte aux pommes|50|des|h|f|pfeuil:.17 pomme:1 sucre:10 compote:30||Étaler la pâte et la compote.>Poser les pommes en tranches, sucrer.>35 min au four à 190 °C.
buche|Bûche glacée|10|des|h|fm|glace:110||À acheter toute faite.>La sortir du congélateur 15 min avant de servir.
crumble|Crumble pommes poires|45|des|h|fm|pomme:.7 poire:.5 farine:25 beurre:18 sucre:18||Couper les fruits dans un plat.>Mélanger farine, beurre et sucre du bout des doigts.>30 min au four à 180 °C.
salfruit|Salade de fruits|15|des||ml|orange:.5 pomme:.4 banane:.4||Couper les fruits.>Ajouter le jus d'orange.>Garder au frais.
fraises|Fraises au sucre|10|des|e|fml|fraise:150 sucre:6||Laver puis équeuter les fraises.>Sucrer juste avant de servir.
compote|Compote maison|25|des|h|ml|pomme:1.2 sucre:5||Couper les pommes.>Cuire 20 min à couvert avec un fond d'eau.>Écraser.
yaourt|Yaourt et fruits|5|des||ml|yaourt:1 banane:.5||Servir le yaourt avec les fruits coupés.
charlotte|Charlotte aux fraises|40|des|e|fm|biscuit:4 fraise:100 creme:60 sucre:15||Tapisser un moule de biscuits trempés dans le jus.>Garnir de crème fouettée et de fraises.>Une nuit au frais.
poirechoc|Poires au chocolat|15|des|h|fm|poire:1 chocolat:20||Pocher les poires 10 min.>Fondre le chocolat avec un peu d'eau.>Napper au moment de servir.`.split('\n').forEach(l => {
  const [id,n,min,fam,sai,rep,ing,v,rec] = l.split('|');
  const liste = s => s.split(' ').map(x => { const [a,q] = x.replace('~','').split(':'); return {id:a, q:+q, opt:x[0]==='~'}; });
  const vv = v && v.split('@');
  PLATS[id] = {id, n, min:+min, fam, sai, rep, ing:liste(ing), v: vv ? {n:vv[0], ing:liste(vv[1])} : null, rec:rec.split('>'), x:[]};
});
