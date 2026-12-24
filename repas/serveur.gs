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
    s.getRange(1, 1, 1, 4).setValues([['cle', 'valeur', 'modifie', 'rev']]);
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
    var s = SpreadsheetApp.openById(P.getProperty('FEUILLE')).getSheetByName('donnees');
    var L = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 4).getValues() : [];
    var rev = Number(P.getProperty('REV')), ou = {}, change = false, max = Date.now() + 60000;
    L.forEach(function (l, i) { ou[l[0]] = i; });
    (q.puts || []).slice(0, 5000).forEach(function (p) {
      var k = String(p[0]), v = JSON.stringify(p[1]), t = Math.min(Number(p[2]) || 0, max);
      if (!/^[a-z]:/.test(k) || k.length > 120 || v === undefined || v.length > 20000) return;
      if (k in ou && Number(L[ou[k]][2]) >= t) {
        // Une version plus récente existe : on la renvoie au téléphone qui était en retard.
        if (L[ou[k]][1] !== v) { L[ou[k]][3] = String(rev + 1); change = true; }
        return;
      }
      if (!(k in ou)) { ou[k] = L.length; L.push([k, '', '', '']); }
      L[ou[k]] = [k, v, String(t), String(rev + 1)];
      change = true;
    });
    if (change) {
      rev++;
      var limite = Utilities.formatDate(new Date(Date.now() - 60 * 864e5), 'Europe/Paris', 'yyyy-MM-dd');
      var garde = L.filter(function (l) { var d = /^[mkr]:(\d{4}-\d\d-\d\d)/.exec(l[0]); return !d || d[1] >= limite; });
      var avant = s.getLastRow() - 1;
      s.getRange(2, 1, garde.length, 4).setNumberFormat('@').setValues(garde);
      if (avant > garde.length) s.getRange(garde.length + 2, 1, avant - garde.length, 4).clearContent();
      SpreadsheetApp.flush();
      P.setProperty('REV', String(rev));
      L = garde;
    }
    var depuis = Number(q.depuis) || 0;
    return rep({ ok: true, rev: rev, items: L.filter(function (l) { return Number(l[3]) > depuis; }).map(function (l) { return [l[0], JSON.parse(l[1]), Number(l[2])]; }) });
  } catch (x) {
    return rep({ ok: false, err: 'erreur' });
  } finally { try { verrou.releaseLock(); } catch (x) {} }
}
