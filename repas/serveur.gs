/* À table : le carnet partagé de la famille. Script Google, à coller dans script.google.com.
   1. Exécuter « installer » une fois : crée la feuille « QG — Repas » et affiche le code famille.
   2. Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : moi. Accès : tout le monde.
   3. Coller l'adresse et le code dans l'app : Famille > Relier les téléphones. */
function installer() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('FEUILLE')) {
    var f = SpreadsheetApp.create('QG — Repas'), s = f.getSheets()[0];
    s.setName('donnees');
    s.getRange('A:D').setNumberFormat('@');
    s.getRange(1, 1, 1, 4).setValues([['cle', 'modifie', 'rev', 'valeur']]);
    P.setProperty('CODE', Utilities.getUuid().replace(/-/g, ''));
    P.setProperty('REV', '0');
    P.setProperty('FEUILLE', f.getId());
  }
  Logger.log('Code famille : ' + P.getProperty('CODE'));
}

function doPost(e) {
  var rep = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var P = PropertiesService.getScriptProperties(), verrou = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents), code = P.getProperty('CODE');
    if (!code || q.code !== code) return rep({ ok: false, err: 'code' });
    if (!verrou.tryLock(15000)) return rep({ ok: false, err: 'occupe' });
    // Colonnes : cle, modifie, rev, valeur. On ne lit les valeurs (photos comprises) que pour les lignes utiles.
    var s = SpreadsheetApp.openById(P.getProperty('FEUILLE')).getSheetByName('donnees');
    var nb = s.getLastRow() - 1, L = nb > 0 ? s.getRange(2, 1, nb, 3).getValues() : [];
    var rev = Number(P.getProperty('REV')), neuve = rev + 1, ou = {}, neuves = [], change = false, max = Date.now() + 60000;
    L.forEach(function (l, i) { ou[l[0]] = i; });
    (q.puts || []).slice(0, 5000).forEach(function (p) {
      var k = String(p[0]), v = JSON.stringify(p[1]), t = Math.min(Number(p[2]) || 0, max);
      if (!/^[a-z]:/.test(k) || k.length > 120 || v === undefined || v.length > 49000) return;
      if (!(k in ou)) { ou[k] = -1 - neuves.length; neuves.push([k, String(t), String(neuve), v]); change = true; return; }
      var i = ou[k];
      if (i < 0) { neuves[-1 - i] = [k, String(t), String(neuve), v]; return; }
      if (Number(L[i][1]) > t) { L[i][2] = String(neuve); s.getRange(i + 2, 3, 1, 1).setValues([[L[i][2]]]); change = true; return; }
      if (Number(L[i][1]) === t) {
        // Même date : la première version gagne, on la renvoie si l'autre téléphone en a une différente.
        if (s.getRange(i + 2, 4, 1, 1).getValues()[0][0] !== v) { L[i][2] = String(neuve); s.getRange(i + 2, 3, 1, 1).setValues([[L[i][2]]]); change = true; }
        return;
      }
      L[i] = [k, String(t), String(neuve)];
      s.getRange(i + 2, 1, 1, 4).setNumberFormat('@').setValues([[k, String(t), String(neuve), v]]);
      change = true;
    });
    if (neuves.length) s.getRange(L.length + 2, 1, neuves.length, 4).setNumberFormat('@').setValues(neuves);
    if (change) { SpreadsheetApp.flush(); rev = neuve; P.setProperty('REV', String(rev)); }
    var depuis = Number(q.depuis) || 0, items = [];
    if (depuis === 0 && L.length) {
      s.getRange(2, 1, L.length, 4).getValues().forEach(function (l) { items.push([l[0], JSON.parse(l[3]), Number(l[1])]); });
    } else {
      L.forEach(function (l, i) { if (Number(l[2]) > depuis) items.push([l[0], JSON.parse(s.getRange(i + 2, 4, 1, 1).getValues()[0][0]), Number(l[1])]); });
    }
    neuves.forEach(function (l) { items.push([l[0], JSON.parse(l[3]), Number(l[1])]); });
    return rep({ ok: true, rev: rev, items: items });
  } catch (x) {
    return rep({ ok: false, err: 'erreur' });
  } finally { try { verrou.releaseLock(); } catch (x) {} }
}
