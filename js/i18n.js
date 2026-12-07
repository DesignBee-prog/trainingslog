// Sprache der Oberfläche: Deutsch / Türkisch.
// Übungsnamen und Vorlage bleiben, wie sie in den Notizen stehen.
//   t('schluessel', { x: 1 })   Text mit Platzhaltern {x}
//   tn('satz', 3)               "3 Sätze" / "3 set"

const KEY = 'trainingslog.sprache';

function startSprache() {
  try {
    const s = localStorage.getItem(KEY);
    if (s === 'de' || s === 'tr') return s;
  } catch { /* kein Speicher (Tests) */ }
  return globalThis.navigator?.language?.toLowerCase().startsWith('tr') ? 'tr' : 'de';
}

export const sprache = startSprache();
export const locale = sprache === 'tr' ? 'tr-TR' : 'de-DE';

export function setzeSprache(s) {
  localStorage.setItem(KEY, s);
  location.reload();
}

const DE = {
  // Mengen [Einzahl, Mehrzahl]
  'n.tag': ['Tag', 'Tage'], 'n.uebung': ['Übung', 'Übungen'], 'n.satz': ['Satz', 'Sätze'],
  'n.zeile': ['Zeile', 'Zeilen'], 'n.warnung': ['Warnung', 'Warnungen'], 'n.trainingstag': ['Trainingstag', 'Trainingstage'],
  'n.woche': ['Woche', 'Wochen'],

  'tage.kurz': ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  'tage.lang': ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],

  'titel': 'NEXƎT',
  'sprache.de': 'Deutsch', 'sprache.tr': 'Türkçe',
  'demo.banner': 'Demo mit erfundenen Daten – deine echten Daten bleiben unberührt.',
  'demo.ende': 'Demo beenden',

  // Woche eintragen
  'aktion.einfuegen': 'Woche einfügen', 'aktion.einfuegenText': 'aus Notizen kopiert',
  'aktion.vorlage': 'Vorlage kopieren', 'vorlage.woche': 'Woche {von}–{bis}', 'vorlage.ohne': 'nach der ersten Woche',
  'vorlage.kopiert': '✓ Kopiert', 'vorlage.kopiertText': 'jetzt in Notizen einfügen',
  'vorlage.titel': 'Vorlage für {von}–{bis}',
  'vorlage.markiert': 'Text ist markiert – über „Kopieren“ im Menü kopieren.',
  'link.vorlageAn': 'Vorlage ansehen', 'link.vorlageAus': 'Vorlage ausblenden', 'link.selbst': 'Selbst tippen',
  'editor.verwerfen': 'Verwerfen', 'editor.speichern': 'Speichern', 'editor.text': 'Text ändern',
  'editor.rot1': 'Speichern (1 rote Zeile fällt weg)', 'editor.rotN': 'Speichern ({n} rote Zeilen fallen weg)',
  'sum.nichtVerstanden': '{x} nicht verstanden', 'sum.nichtAusgefuellt': '{x} nicht ausgefüllt',
  'sum.leereVorlage': 'Noch nichts ausgefüllt – ist das die leere Vorlage?',
  'einfuegen.leer': 'Zwischenablage leer oder nicht lesbar. Ins Textfeld tippen und „Einfügen“ wählen.',
  'einfuegen.ersetzen': 'Der Text, der gerade drin ist, wird ersetzt. Weiter?',
  'gespeichert': '✓ {x} gespeichert', 'gespeichert.ersetzt': ', davon {n} ersetzt.', 'gespeichert.sichern': ' Unten „Sichern“ nicht vergessen.',
  'frage.rot1': '1 rote Zeile wird NICHT gespeichert.\n\nTrotzdem speichern?',
  'frage.rotN': '{n} rote Zeilen werden NICHT gespeichert.\n\nTrotzdem speichern?',
  'frage.ersetzen': 'Diese Tage gibt es schon und werden ersetzt:\n{liste}\n\nWeiter?',
  'frage.datumGeaendert': 'Das Datum wurde geändert. {alt} wird gelöscht und durch {neu} ersetzt.\n\nWeiter?',
  'bearbeiten.hinweis': 'Du korrigierst <b>{tag}</b>. Speichern ersetzt den Tag.',
  'bearbeiten.abbrechen': 'Abbrechen',
  'bearbeiten.frage': 'Im Eingabefeld steht schon Text. Durch diesen Tag ersetzen?',
  'tag.loeschen': '{tag} löschen?',

  // Vorschau
  'v.kg': 'Körpergewicht', 'v.ohneGewicht': 'ohne Gewicht', 'v.offen': 'nicht ausgefüllt – wird nicht gespeichert',
  'seite.einbeinig': 'einbeinig', 'seite.einarmig': 'einarmig', 'seite.pro Seite': 'pro Seite',

  // Daten
  'daten': 'Daten', 'daten.import': 'Importieren', 'daten.sichern': 'Sichern', 'daten.demo': 'Demo ansehen',
  'daten.loeschen': 'Alle Daten löschen',
  'bestand': '{x} gespeichert, {von} bis {bis}.', 'bestand.leer': 'Noch nichts gespeichert.',
  'import.fehler': 'Import fehlgeschlagen: {e}', 'import.format': 'keine NEXET-Sicherung',
  'import.frage': 'Die {a} gespeicherten Tage werden durch {b} Tage aus der Datei ersetzt.\n\nWeiter?',
  'import.ok': '{n} Tage importiert.',
  'loeschen.frage': 'Alle {n} gespeicherten Tage löschen?\n\nDas lässt sich nur mit einer Sicherung rückgängig machen.',
  'loeschen.ok': 'Alle Daten gelöscht.',
  'mapping.fehler': 'Mapping nicht geladen ({e}). Läuft die Seite über einen Webserver?',

  // Übersicht
  'woche': 'Woche {x}', 'vgl.vorwoche': 'zur Vorwoche', 'vgl.woche': 'zur Woche {x}', 'vgl.erste': 'erste Woche',
  'k.saetze': 'Sätze', 'k.tonnage': 'Tonnage', 'k.rekorde': 'Neue Rekorde', 'k.kg': 'Körpergewicht', 'k.kgLeer': 'nicht eingetragen',
  'hs.titel': 'Harte Sätze diese Woche', 'hs.text': 'Nur Hauptmuskel. Auf einen Muskel tippen.',
  'hs.verlauf': 'Verlauf der letzten 4 Wochen', 'mehr.muskeln': 'Alle Muskeln', 'mehr.e1rm': 'Werte und Muskeln', 'mehr.uebungen': 'Übungen anzeigen', 'tabelle': 'Als Tabelle', 'hs.muskel': 'Muskel',
  'hs.aria': 'Harte Sätze pro Muskelgruppe, {n} Wochen. Werte in der Tabelle darunter.',
  'hs.tooltip': ' Woche {w}: {x}', 'hs.vorwoche': ' · Vorwoche {n}', 'hs.richtwert': 'üblicher Richtwert: 10–20',
  'e1rm.titel': 'Geschätztes 1RM', 'e1rm.text': 'Bester Satz pro Woche, nach Epley. Bis zu 3 Übungen.',
  'e1rm.aria': 'Geschätztes 1RM pro Woche. Werte in der Tabelle darunter.',
  'e1rm.uebung': 'Übung', 'e1rm.aktuell': 'Aktuell', 'e1rm.seit': 'Seit Beginn',
  'e1rm.stagniert': '⚠ seit {n} Wochen kein neues Bestes', 'e1rm.leer': 'Oben eine Übung antippen.',
  'e1rm.zaehlt': 'Zählt für die Sätze: nur der Hauptmuskel.',
  'amp.titel': 'Progression', 'amp.text': 'Letzte Einheit je Übung und Wochentag. ↑ steht auch in der nächsten Vorlage.',
  'amp.gruen': 'erhöhen', 'amp.rot': 'prüfen', 'amp.gelb': 'weiter', 'amp.grau': 'halten',
  'amp.leer': 'Diese Woche nichts zu erhöhen oder zu prüfen.', 'amp.weitere': '{n} weitere Übungen',
  'g.alle12': 'alle Sätze ≥ 12', 'g.erste': 'erste Einheit', 'g.neuesGewicht': 'neues Gewicht',
  'g.reduziert': 'Gewicht reduziert', 'g.wdh': '{d} Wdh.', 'g.stillstand': 'seit 2 Einheiten kein Fortschritt', 'g.gehalten': 'gehalten',
  'kg.titel': 'Körpergewicht', 'kg.aria': 'Körpergewicht pro Woche', 'kg.einWert': 'Erst ein Wert eingetragen.', 'kg.seit': '{d} kg seit {x}',
  'reiter.muskeln': 'Muskeln', 'reiter.amp': 'Progression', 'reiter.verlauf': 'Verlauf', 'verl.titel': 'Verlauf', 'verl.text': 'Woche antippen zum Aufklappen.',
  'verl.bearbeiten': 'Bearbeiten', 'verl.loeschen': 'Löschen',
  'chart.fehlt': 'Chart.js wurde nicht geladen (offline?).',
  'figur.vorne': 'vorne', 'figur.hinten': 'hinten', 'figur.aria': 'Körper {x}',

  // Parser
  'p.keinDatum': '"{x}" ist kein gültiges Datum',
  'p.tagPasst': '{tag} passt nicht zum Datum – der {datum} ist ein {wt}',
  'p.doppelt': 'Dieses Datum steht doppelt im Text',
  'p.kopfUngueltig': 'Tageskopf ohne gültiges Datum',
  'p.kopfOhne': 'Tageskopf ohne Datum – z. B. "PAZARTESİ 07.12.2026 – BACAK"',
  'p.vorDatum': 'Steht vor dem ersten Datum',
  'p.kgTipp': '{kg} kg Körpergewicht – Tippfehler?',
  'p.kgZweit': 'Zweites Körpergewicht an diesem Tag, das letzte zählt',
  'p.weder': '"{name}" ist weder Übung noch Zwischenüberschrift im Mapping',
  'p.nichtImMapping': 'Übung "{name}" steht nicht im Mapping',
  'p.leer': '{a} von {b} Sätzen leer',
  'p.eineZahl': 'Nur eine Zahl: gelesen als 1 Satz mit {n} Wdh. ohne Gewicht',
  'p.keinGewicht': 'Kein Gewicht angegeben',
  'p.null': 'Ein Satz mit 0 Wiederholungen',
  'p.mehrAls': 'Mehr als {n} Wiederholungen – Gewicht und Wdh. vertauscht?',
  'p.gewichtTipp': '{g} kg – Tippfehler?',

  // Anleitung (HTML)
  'anleitung.titel': "So geht's",
  'anleitung': `<p><b>Sonntag – neue Woche vorbereiten</b></p>
      <ol>
        <li>„Vorlage kopieren“ tippen. Die nächste Woche liegt dann in der Zwischenablage: richtige Daten, deine Übungen, Gewichte von letzter Woche, leere Klammern für die Wiederholungen. Dahinter stehen die Wiederholungen der letzten Woche als Ziel in [eckigen Klammern], ↑ heißt: Gewicht erhöhen.</li>
        <li>In Apple Notizen eine neue Notiz anlegen und einfügen.</li>
      </ol>
      <p><b>Unter der Woche</b> im Studio nur in Notizen arbeiten: Wiederholungen in die Klammern, Gewicht anpassen, wenn es sich ändert.</p>
      <p><b>Sonntag – Woche eintragen</b></p>
      <ol>
        <li>In Notizen alles auswählen und kopieren. In der App „Woche einfügen“ tippen (iPhone fragt einmal „Einfügen“).</li>
        <li>Vorschau prüfen. <b>Rot</b>: nicht verstanden, korrigieren. <b>Gelb</b>: verstanden, aber prüfen. <b>Grau</b>: leer, wird nicht gespeichert (z. B. eine Übung, die du ausgelassen hast).</li>
        <li>Speichern, dann unten „Sichern“ → „In Dateien sichern“ → iCloud Drive.</li>
        <li>Danach gleich die Vorlage für die nächste Woche holen.</li>
      </ol>
      <p>Alle gespeicherten Wochen bleiben in der App. Die Woche ergibt sich aus dem Datum im Tageskopf. Einen Tag mit demselben Datum noch einmal speichern ersetzt ihn – so korrigierst du Fehler.</p>
      <p><b>Daten weg</b> (neues iPhone, App gelöscht): „Importieren“ und die letzte Sicherung wählen.</p>
      <p><b>Format</b></p>
      <pre>PAZARTESİ 30.11.2026 – BACAK KARIN
KG 78,5
Squat 70kg (9,8,6)
Beinbeuger 45kg (,)</pre>
      <p>Tageskopf mit Datum. Übung, Gewicht, Wiederholungen in Klammern. Leere Klammer = nicht gemacht, wird nicht gespeichert. Eckige Klammern [..] und ↑ werden beim Einlesen ignoriert. Zwischenüberschriften wie „Sırt“ oder „Bizeps“ werden erkannt.</p>`,
};

const TR = {
  'n.tag': 'gün', 'n.uebung': 'egzersiz', 'n.satz': 'set', 'n.zeile': 'satır', 'n.warnung': 'uyarı',
  'n.trainingstag': 'antrenman günü', 'n.woche': 'hafta',

  'tage.kurz': ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  'tage.lang': ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],

  'titel': 'NEXƎT',
  'demo.banner': 'Uydurma verilerle demo – gerçek verilerine dokunulmaz.',
  'demo.ende': 'Demodan çık',

  'aktion.einfuegen': 'Haftayı yapıştır', 'aktion.einfuegenText': 'Notlar’dan kopyaladığın',
  'aktion.vorlage': 'Şablonu kopyala', 'vorlage.woche': 'Hafta {von}–{bis}', 'vorlage.ohne': 'ilk haftadan sonra',
  'vorlage.kopiert': '✓ Kopyalandı', 'vorlage.kopiertText': 'şimdi Notlar’a yapıştır',
  'vorlage.titel': '{von}–{bis} şablonu',
  'vorlage.markiert': 'Metin seçili – menüden „Kopyala“ ile kopyala.',
  'link.vorlageAn': 'Şablonu göster', 'link.vorlageAus': 'Şablonu gizle', 'link.selbst': 'Kendin yaz',
  'editor.verwerfen': 'Vazgeç', 'editor.speichern': 'Kaydet', 'editor.text': 'Metni düzenle',
  'editor.rot1': 'Kaydet (1 kırmızı satır atlanır)', 'editor.rotN': 'Kaydet ({n} kırmızı satır atlanır)',
  'sum.nichtVerstanden': '{x} anlaşılmadı', 'sum.nichtAusgefuellt': '{x} doldurulmamış',
  'sum.leereVorlage': 'Henüz hiçbir şey doldurulmamış – bu boş şablon mu?',
  'einfuegen.leer': 'Pano boş ya da okunamıyor. Metin alanına dokun ve „Yapıştır“ı seç.',
  'einfuegen.ersetzen': 'Şu anki metin silinip yenisiyle değiştirilecek. Devam edilsin mi?',
  'gespeichert': '✓ {x} kaydedildi', 'gespeichert.ersetzt': ', {n} tanesi güncellendi.', 'gespeichert.sichern': ' Aşağıdan „Yedekle“yi unutma.',
  'frage.rot1': '1 kırmızı satır KAYDEDİLMEYECEK.\n\nYine de kaydedilsin mi?',
  'frage.rotN': '{n} kırmızı satır KAYDEDİLMEYECEK.\n\nYine de kaydedilsin mi?',
  'frage.ersetzen': 'Bu günler zaten kayıtlı ve değiştirilecek:\n{liste}\n\nDevam edilsin mi?',
  'frage.datumGeaendert': 'Tarih değişti. {alt} silinecek, yerine {neu} gelecek.\n\nDevam edilsin mi?',
  'bearbeiten.hinweis': '<b>{tag}</b> düzeltiliyor. Kaydet bu günün yerine geçer.',
  'bearbeiten.abbrechen': 'İptal',
  'bearbeiten.frage': 'Giriş alanında zaten metin var. Bu günle değiştirilsin mi?',
  'tag.loeschen': '{tag} silinsin mi?',

  'v.kg': 'Vücut ağırlığı', 'v.ohneGewicht': 'ağırlıksız', 'v.offen': 'doldurulmamış – kaydedilmez',
  'seite.einbeinig': 'tek bacak', 'seite.einarmig': 'tek kol', 'seite.pro Seite': 'her taraf',

  'daten': 'Veriler', 'daten.import': 'İçe aktar', 'daten.sichern': 'Yedekle', 'daten.demo': 'Demoyu gör',
  'daten.loeschen': 'Tüm verileri sil',
  'bestand': '{x} kayıtlı, {von} – {bis}.', 'bestand.leer': 'Henüz kayıt yok.',
  'import.fehler': 'İçe aktarma başarısız: {e}', 'import.format': 'NEXET yedeği değil',
  'import.frage': 'Kayıtlı {a} gün, dosyadaki {b} günle değiştirilecek.\n\nDevam edilsin mi?',
  'import.ok': '{n} gün içe aktarıldı.',
  'loeschen.frage': 'Kayıtlı {n} günün hepsi silinsin mi?\n\nBu sadece bir yedekle geri alınabilir.',
  'loeschen.ok': 'Tüm veriler silindi.',
  'mapping.fehler': 'Egzersiz listesi yüklenemedi ({e}). Sayfa bir web sunucusundan mı açılıyor?',

  'woche': 'Hafta {x}', 'vgl.vorwoche': 'geçen haftaya göre', 'vgl.woche': '{x} haftasına göre', 'vgl.erste': 'ilk hafta',
  'k.saetze': 'Set', 'k.tonnage': 'Tonaj', 'k.rekorde': 'Yeni rekor', 'k.kg': 'Vücut ağırlığı', 'k.kgLeer': 'girilmedi',
  'hs.titel': 'Bu haftaki zor setler', 'hs.text': 'Sadece ana kas. Bir kasa dokun.',
  'hs.verlauf': 'Son 4 hafta', 'mehr.muskeln': 'Tüm kaslar', 'mehr.e1rm': 'Değerler ve kaslar', 'mehr.uebungen': 'Egzersizleri göster', 'tabelle': 'Tablo olarak', 'hs.muskel': 'Kas',
  'hs.aria': 'Kas grubu başına zor setler, {n} hafta. Değerler aşağıdaki tabloda.',
  'hs.tooltip': ' Hafta {w}: {x}', 'hs.vorwoche': ' · geçen hafta {n}', 'hs.richtwert': 'genel öneri: 10–20',
  'e1rm.titel': 'Tahmini 1RM', 'e1rm.text': 'Haftanın en iyi seti, Epley formülüyle. En fazla 3 egzersiz.',
  'e1rm.aria': 'Haftalık tahmini 1RM. Değerler aşağıdaki tabloda.',
  'e1rm.uebung': 'Egzersiz', 'e1rm.aktuell': 'Şu an', 'e1rm.seit': 'Başlangıçtan beri',
  'e1rm.stagniert': '⚠ {n} haftadır yeni en iyi yok', 'e1rm.leer': 'Yukarıdan bir egzersize dokun.',
  'e1rm.zaehlt': 'Setlerde sadece ana kas sayılır.',
  'amp.titel': 'İlerleme', 'amp.text': 'Her egzersiz ve gün için son antrenman. ↑ bir sonraki şablonda da yazar.',
  'amp.gruen': 'artır', 'amp.rot': 'kontrol et', 'amp.gelb': 'devam', 'amp.grau': 'koru',
  'amp.leer': 'Bu hafta artırılacak ya da kontrol edilecek bir şey yok.', 'amp.weitere': '{n} egzersiz daha',
  'g.alle12': 'tüm setler ≥ 12', 'g.erste': 'ilk antrenman', 'g.neuesGewicht': 'yeni ağırlık',
  'g.reduziert': 'ağırlık düşürüldü', 'g.wdh': '{d} tekrar', 'g.stillstand': '2 antrenmandır ilerleme yok', 'g.gehalten': 'aynı kaldı',
  'kg.titel': 'Vücut ağırlığı', 'kg.aria': 'Haftalık vücut ağırlığı', 'kg.einWert': 'Henüz tek bir değer var.', 'kg.seit': '{x} tarihinden beri {d} kg',
  'reiter.muskeln': 'Kaslar', 'reiter.amp': 'İlerleme', 'reiter.verlauf': 'Geçmiş', 'verl.titel': 'Geçmiş', 'verl.text': 'Açmak için bir haftaya dokun.',
  'verl.bearbeiten': 'Düzenle', 'verl.loeschen': 'Sil',
  'chart.fehlt': 'Chart.js yüklenemedi (çevrimdışı mı?).',
  'figur.vorne': 'ön', 'figur.hinten': 'arka', 'figur.aria': 'Vücut {x}',

  'p.keinDatum': '"{x}" geçerli bir tarih değil',
  'p.tagPasst': '{tag} tarihle uyuşmuyor – {datum} bir {wt}',
  'p.doppelt': 'Bu tarih metinde iki kez geçiyor',
  'p.kopfUngueltig': 'Gün başlığında geçerli tarih yok',
  'p.kopfOhne': 'Gün başlığında tarih yok – örn. "PAZARTESİ 07.12.2026 – BACAK"',
  'p.vorDatum': 'İlk tarihten önce duruyor',
  'p.kgTipp': '{kg} kg vücut ağırlığı – yazım hatası mı?',
  'p.kgZweit': 'Bu günde ikinci vücut ağırlığı, sonuncusu geçerli',
  'p.weder': '"{name}" listede ne egzersiz ne ara başlık',
  'p.nichtImMapping': '"{name}" egzersizi listede yok',
  'p.leer': '{b} setten {a} tanesi boş',
  'p.eineZahl': 'Tek sayı: ağırlıksız 1 set, {n} tekrar olarak okundu',
  'p.keinGewicht': 'Ağırlık girilmemiş',
  'p.null': '0 tekrarlı bir set',
  'p.mehrAls': '{n} tekrardan fazla – ağırlık ile tekrar yer değiştirmiş olabilir mi?',
  'p.gewichtTipp': '{g} kg – yazım hatası mı?',

  'anleitung.titel': 'Nasıl kullanılır',
  'anleitung': `<p><b>Pazar – yeni haftayı hazırla</b></p>
      <ol>
        <li>„Şablonu kopyala“ya dokun. Gelecek hafta panoya kopyalanır: doğru tarihler, egzersizlerin, geçen haftanın ağırlıkları, tekrarlar için boş parantezler. Arkasında geçen haftanın tekrarları hedef olarak [köşeli parantez] içinde durur, ↑ demek: ağırlığı artır.</li>
        <li>Apple Notlar’da yeni bir not aç ve yapıştır.</li>
      </ol>
      <p><b>Hafta içinde</b> salonda sadece Notlar’ı kullan: tekrarları parantezlere yaz, ağırlık değişirse düzelt.</p>
      <p><b>Pazar – haftayı kaydet</b></p>
      <ol>
        <li>Notlar’da hepsini seç ve kopyala. Uygulamada „Haftayı yapıştır“a dokun (iPhone bir kez „Yapıştır“ diye sorar).</li>
        <li>Önizlemeyi kontrol et. <b>Kırmızı</b>: anlaşılmadı, düzelt. <b>Sarı</b>: anlaşıldı ama kontrol et. <b>Gri</b>: boş, kaydedilmez (örn. atladığın bir egzersiz).</li>
        <li>Kaydet, sonra aşağıda „Yedekle“ → „Dosyalar’a Kaydet“ → iCloud Drive.</li>
        <li>Ardından hemen gelecek haftanın şablonunu al.</li>
      </ol>
      <p>Kaydedilen bütün haftalar uygulamada kalır. Hafta, gün başlığındaki tarihten belirlenir. Aynı tarihli bir günü tekrar kaydetmek onu değiştirir – hataları böyle düzeltirsin.</p>
      <p><b>Veriler gittiyse</b> (yeni iPhone, uygulama silindi): „İçe aktar“ ve son yedeği seç.</p>
      <p><b>Biçim</b></p>
      <pre>PAZARTESİ 30.11.2026 – BACAK KARIN
KG 78,5
Squat 70kg (9,8,6)
Beinbeuger 45kg (,)</pre>
      <p>Tarihli gün başlığı. Egzersiz, ağırlık, parantez içinde tekrarlar. Boş parantez = yapılmadı, kaydedilmez. Köşeli parantez [..] ve ↑ okunurken yok sayılır. „Sırt“ ya da „Bizeps“ gibi ara başlıklar tanınır.</p>`,
};

const WOERTER = { de: DE, tr: TR };

export function t(key, werte = {}) {
  const roh = WOERTER[sprache][key] ?? DE[key] ?? key;
  if (typeof roh !== 'string') return roh;
  return roh.replace(/\{(\w+)\}/g, (_, k) => (werte[k] ?? `{${k}}`));
}

/** Zahl mit Mengenwort: tn('n.satz', 3) -> "3 Sätze" / "3 set". */
export function tn(key, n) {
  const w = WOERTER[sprache][key] ?? DE[key];
  return `${n} ${Array.isArray(w) ? w[n === 1 ? 0 : 1] : w}`;
}

export const tagKurz = (nr) => t('tage.kurz')[nr];
export const tagLang = (nr) => t('tage.lang')[nr];

/** Muskelname in der aktuellen Sprache (mapping.muskelgruppen[m].name_tr). */
export function muskelName(mapping, m) {
  const g = mapping.muskelgruppen[m];
  if (!g) return m;
  return (sprache === 'tr' && g.name_tr) || g.name;
}

/** Feste Texte im HTML: data-i18n (Text), data-i18n-html, data-i18n-aria. */
export function uebersetzeSeite(wurzel = document) {
  document.documentElement.lang = sprache;
  wurzel.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  wurzel.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  wurzel.querySelectorAll('[data-i18n-aria]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
}
