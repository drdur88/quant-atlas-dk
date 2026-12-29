# Forklar AI og Quant Lab: modelberegning, ikke årsag

I det gemte SOL/USDT-udtræk ved denne gennemgang gav Ridge-regression et signal +0,0000006928186668642931 som decimaltal (ca. +0,0000693 %). Den tidligere visning afrundede dette til 0,000 %, selv om strategien gav 100 % simuleret eksponering. Forklaringen viser nu fortegnet og ekstra betydende cifre når nødvendigt, også for inputbidrag og summen. Modellen, risikogrænser, beslutninger og CSV er uændrede. Flere viste cifre er ikke større prognosenøjagtighed.

På globussen viser Forklar AI nu tydeligt observationens tidspunkt, estimeret frekvens, alder ved udtræk og selve dataudtrækkets UTC-tid. Placeringer er pejlemærker, ikke en kausal geografisk kilde. Ensembleindekset er ikke en sandsynlighed eller prognose; markering ved 65 bruger scoren før afrunding. Shapley-bidrag er model-attribution relativt til de historiske medianinput, ikke årsager. Alternativet tester op til 32 trin mod medianændringen, ikke alle mulige ændringer. Der linkes direkte til kildestatus.

Syntetiske kontroller efterprøver additiv dekomposition og ensemble-vægtning, at det foreslåede alternative sidste tal reproducerer samme modelscore med fast reference, at Ridge-, trend- og momentumsignaler ikke mister fortegn i visningen, og at nul forbliver nul. Browserkontrollen bruger lokale gemte data til globussen og en eksplicit syntetisk timekurs til Quant Lab. Kontrollerne beviser ikke, at modellerne forudsiger afkast, forklarer årsagssammenhænge eller er nyttige i handel. Der er ikke trænet modeller på nye data eller hentet data fra eksterne udbydere.

```sh
node --test automation/xai-truth.test.mjs automation/radar-models.test.mjs
CHROME_PATH=/path/to/chrome node automation/xai-truth.browser.mjs
```
