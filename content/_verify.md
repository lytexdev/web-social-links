# Offene Prüfpunkte

Diese Datei wird von `scripts/build-blood-guide.ts` erzeugt. Sie listet jede Angabe im Blutwerte-Guide, die noch gegen eine Primärquelle geprüft werden muss.

## Rechner apob-apoa1

- `formula`: INTERHEART-Quelle für den ApoB/ApoA1-Quotienten ergänzen

## Rechner calcium-corrected

- `formula`: Korrekturfaktor 0,8 je g/dl Albumin im Volltext von Payne 1973 gegenprüfen, Payne nutzte eine eigene Regression

## Rechner fai

- `formula`: Aussage, dass der FAI beim Mann ungeeignet ist, im Volltext von Vermeulen 1999 belegen

## Rechner ldl

- `formula`: Koeffizienten der Sampson-Gleichung 2 im Volltext von Sampson 2020 gegenprüfen

## Rechner nlr

- `formula`: Quelle für die Berechnung als Quotient der Absolutzahlen ergänzen

## Rechner tg-hdl

- `formula`: Quelle für den TG/HDL-Quotienten als Insulinresistenz-Surrogat ergänzen

## Rechner tsat

- `formula`: Faktor 25,1 µmol Eisenbindung je g Transferrin mit einer Primärquelle belegen

## Rechner urea-creatinine

- `formula`: Quelle für den BUN/Kreatinin-Quotienten und seine Interpretation ergänzen

## Umrechnung amh

- `factor`: Primärquelle für 7,14 pmol/l je ng/ml finden, abgeleitet aus rund 140 kDa des AMH-Dimers

## Umrechnung growthHormone

- `factor`: 3 IU je mg für IS 98/574 in der NIBSC-Gebrauchsinformation bestätigen

## Umrechnung igf1

- `factor`: Molare Masse von IGF-1 (7649 g/mol) gegen UniProt P05019 bestätigen

## Umrechnung insulin

- `factor`: Knopp 2019 im Volltext lesen und klären, ob 6,0 oder 6,945 der korrekte Faktor ist; das Abstract nennt nur eine Abweichung von rund 15 %

## Umrechnung lipoproteinA

- `factor`: Näherung 2,0 bis 2,5 nmol/l je mg/dl im Volltext von Kronenberg 2022 bestätigen

## Umrechnung ntProBnp

- `factor`: Molare Masse von NT-proBNP (8457 g/mol) mit einer Primärquelle belegen

## Umrechnung prolactin

- `factor`: Primärquelle für 21,2 mU/l je ng/ml beim Standard 84/500 finden, etwa die NIBSC-Gebrauchsinformation
