import type { FigureId } from '../schemas/blood-guide'

export const FIGURE_TEXT: Record<FigureId, { title: string; caption: string }> = {
  zentrifuge: {
    title: 'Serum, Plasma und Vollblut',
    caption:
      'Ein Röhrchen ohne Gerinnungshemmer gerinnt, nach dem Zentrifugieren bleibt oben Serum ohne Fibrinogen. Mit EDTA, Heparin oder Citrat bleibt das Blut flüssig, oben steht Plasma, darunter der Buffy Coat aus Leukozyten und Thrombozyten und unten die Erythrozyten. Vollblut wird nicht getrennt.',
  },
  testmodalitaeten: {
    title: 'Venös, Upper-Arm-Device und Fingerprick',
    caption:
      'Venöse Entnahme liefert reines Venenblut in definierter Menge. Geräte am Oberarm saugen Kapillarblut über Mikronadeln in ein Röhrchen. Der Fingerprick liefert wenige Tropfen Kapillarblut, gemischt mit Gewebeflüssigkeit, oft als getrockneter Blutstropfen. Mit jeder Stufe steigen Volumenschwankung, Hämolyserisiko und Matrixunterschiede.',
  },
  'erythrozyten-lebenszyklus': {
    title: 'Lebenszyklus der Erythrozyten',
    caption:
      'Erythropoetin aus der Niere stimuliert die Bildung im Knochenmark, Retikulozyten reifen in etwa einem Tag im Blut, Erythrozyten zirkulieren rund 120 Tage und werden in der Milz abgebaut. Während der Zirkulation glykiert Hämoglobin, deshalb bildet HbA1c die Glukose der letzten Wochen ab und verschiebt sich, wenn sich die Lebensdauer ändert.',
  },
  'hpg-achse': {
    title: 'Hypothalamus-Hypophysen-Gonaden-Achse',
    caption:
      'GnRH aus dem Hypothalamus steuert LH und FSH der Hypophyse. LH treibt die Testosteronbildung in den Leydig-Zellen, FSH die Spermatogenese. Testosteron und das daraus aromatisierte Estradiol hemmen Hypothalamus und Hypophyse. Exogene Androgene verstärken diese Hemmung, LH und FSH fallen, die eigene Produktion sinkt.',
  },
  'hpt-achse': {
    title: 'Hypothalamus-Hypophysen-Schilddrüsen-Achse',
    caption:
      'TRH steuert TSH, TSH steuert die Bildung von T4 und wenig T3. Im Gewebe wandeln Deiodinasen T4 in aktives T3 oder inaktives rT3 um. fT4 und fT3 hemmen TRH und TSH. Weil TSH logarithmisch auf kleine Änderungen von fT4 reagiert, ist es der empfindlichste Suchtest.',
  },
  'gh-igf1-achse': {
    title: 'Wachstumshormon und IGF-1',
    caption:
      'GHRH fördert, Somatostatin hemmt die pulsatile Ausschüttung von Wachstumshormon. Wachstumshormon induziert in der Leber IGF-1, das an Bindungsproteine gekoppelt stabil im Blut zirkuliert und Wachstumshormon zurückhält. Deshalb ist IGF-1 der verlässlichere Einzelwert.',
  },
  eisenstoffwechsel: {
    title: 'Eisenstoffwechsel und Hepcidin',
    caption:
      'Eisen gelangt über Enterozyten und aus recycelten Erythrozyten in Makrophagen über Ferroportin ins Blut, dort transportiert Transferrin es zum Knochenmark. Ferritin speichert Eisen in Leber und Makrophagen. Hepcidin aus der Leber blockiert Ferroportin. Entzündung über Interleukin-6 erhöht Hepcidin, Eisenmangel und gesteigerte Erythropoese senken es.',
  },
  lipoproteine: {
    title: 'Lipoproteine nach Größe und Dichte',
    caption:
      'Chylomikronen und VLDL sind groß und triglyceridreich, LDL ist kleiner und cholesterinreich, HDL am kleinsten und dichtesten. Jedes Chylomikron, VLDL, IDL, LDL und Lp(a) trägt genau ein ApoB-Molekül. ApoB zählt damit die atherogenen Partikel, LDL-Cholesterin misst nur deren Cholesterinmenge.',
  },
  nephron: {
    title: 'Nephron und Filtrationsmarker',
    caption:
      'Im Glomerulus wird Plasma filtriert. Kreatinin wird frei filtriert und zu einem kleinen Teil zusätzlich sezerniert, Cystatin C wird filtriert und im proximalen Tubulus vollständig abgebaut. Albumin passiert die intakte Filterbarriere kaum, Albumin im Urin zeigt einen Schaden der Barriere an.',
  },
  leberzonierung: {
    title: 'Zonierung des Leberläppchens',
    caption:
      'Blut fließt von den Periportalfeldern (Zone 1, sauerstoffreich) zur Zentralvene (Zone 3, sauerstoffarm). GPT liegt im Zytosol, GOT zusätzlich in Mitochondrien, GLDH nur in Mitochondrien mit Schwerpunkt in Zone 3. GGT und alkalische Phosphatase sitzen an den Gallenkanälchen und steigen bei Cholestase.',
  },
  'glukose-insulin': {
    title: 'Glukose, Insulin und Insulinresistenz',
    caption:
      'Nach einer Mahlzeit steigt die Glukose, die Betazellen schütten Insulin aus, die Glukose fällt wieder. Bei Insulinresistenz braucht es für denselben Glukoseverlauf deutlich mehr Insulin. Nüchtern-Glukose und HbA1c können lange normal bleiben, während das Insulin bereits steigt.',
  },
  zirkadian: {
    title: 'Tagesrhythmus ausgewählter Werte',
    caption:
      'Cortisol erreicht kurz nach dem Aufwachen sein Maximum und fällt bis zum Abend. Testosteron folgt bei jüngeren Männern einem ähnlichen Morgengipfel. TSH steigt in der Nacht an. Werte mit deutlichem Rhythmus werden deshalb zu einer festen Uhrzeit gemessen, meist morgens.',
  },
  'akute-phase': {
    title: 'Akute-Phase-Reaktion im Zeitverlauf',
    caption:
      'Nach einem Entzündungsreiz steigt Interleukin-6 innerhalb von Stunden. CRP folgt mit einem Gipfel nach etwa zwei Tagen und fällt danach schnell. Ferritin steigt langsamer und bleibt länger erhöht. Albumin und Transferrin sinken als negative Akute-Phase-Proteine.',
  },
  'trough-peak': {
    title: 'Talspiegel und Spitzenspiegel',
    caption:
      'Nach einer Gabe steigt der Spiegel auf einen Spitzenwert und fällt bis zur nächsten Gabe auf den Talspiegel. Ein Laborwert hängt deshalb davon ab, wann im Intervall gemessen wird. Messungen zu wechselnden Zeitpunkten sind nicht vergleichbar.',
  },
}

export const FIGURE_VERIFY = [
  {
    field: 'erythrozyten-lebenszyklus',
    note: 'Lebensdauer rund 120 Tage und Reifung der Retikulozyten in etwa einem Tag gegen eine Lehrbuch- oder Review-Quelle belegen',
  },
  {
    field: 'akute-phase',
    note: 'CRP-Gipfel nach etwa zwei Tagen und späterer Ferritin-Verlauf gegen Pepys und Hirschfield 2003 oder eine vergleichbare Quelle belegen',
  },
  {
    field: 'zirkadian',
    note: 'Lage der Gipfel von Cortisol, Testosteron und TSH gegen Quellen prüfen, Kurven sind schematisch',
  },
]
