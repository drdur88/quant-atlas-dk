# QuantAtlas · Sikkerhedsteam

Fem afgrænsede, regelbaserede sikkerhedsagenter arbejder sammen i en separat, skrivebeskyttet GitHub Actions-kørsel. Der kræves ingen LLM, nye API-nøgler eller abonnementer. De ændrer ikke produktionskode, data, adgangsindstillinger eller hemmeligheder.

| Agent | Kontrol | Handling |
| --- | --- | --- |
| Secret Sentinel | Kendte formater for private nøgler, literal tokens og kredentiale-lignende filer | Giver privat lokationshenvisning i lokal rapport, aldrig en værdi. Ved et reelt fund: tilbagekald/rotér og rens historik. |
| Dependency Sentinel | Eksakte direkte versioner, lockfile, HTTPS-registry og integritetshash; derudover npm advisories | Markerer afvigelser. High/critical advisories giver ikke-grøn status. |
| Workflow Guardian | GitHub Actions-rettigheder, privilegerede PR-triggere, mutable action-referencer, eventdata og persistente checkout-tokens | Foreslår mindst mulige rettigheder og fastlåste, gennemgåede commit-SHA'er. |
| Browser Guard | Dynamisk kode og HTML-sinks i frontend | Kategoriserer kandidater til manuel gennemgang af dataflow og escaping, aldrig et automatisk bevis for XSS. |
| Integrity Guardian | Tracked symlinks, gyldige publicerede JSON-filer, obligatoriske udtræk og mistænkelige URL-schemes | Afviser strukturelt problematiske data og henviser til lokal gennemgang. |

## Drift

Workflowen `security.yml` kører på pull requests til main, push på main, dagligt 05.41 UTC og på manuel anmodning. Tokenet har kun `contents: read`; checkout gemmer ikke tokenet, og ingen GitHub Secrets indlæses. Den har ingen deploy- eller skrivefunktion. Workflowen kører først en isoleret enhedstest og derefter en scan. GitHub Actions-schemalægning kan forsinkes, og workflowen kører først automatisk, når den er på standardgrenen. Den kan gøres til en obligatorisk PR-kontrol ved en separat, manuelt godkendt ændring af GitHub-branch protection; dette er ikke gjort automatisk.

```sh
# Fra repoets rod (Node 24, Git): kun tracked filer; ingen netværkskald
node automation/security/check.mjs
# Maskinlæsbar rapport uden værdier eller rå kildekode
node automation/security/check.mjs --json
# Offentlig CI: ingen filnavne, linjenumre eller værdier
node automation/security/check.mjs --summary
# Eksplicit forespørgsel til npm-registry efter advisories for offentlig lockfile
node automation/security/check.mjs --npm-audit --summary
# Syntetiske tests af målrettede kontroller og rapportmaskering
node --test automation/security.test.mjs
```

Exitkode **0**: Ingen blokerende fund i de udførte kontroller. **1**: Et højprioriteret fund skal undersøges (ikke nødvendigvis en bekræftet sårbarhed). **2**: Kontrollen er ufuldstændig, fx utilgængeligt npm-registry eller en ulæselig tracked tekstfil. Den offentlige GitHub Actions-oversigt viser kun aggregerede fund. Brug en autoriseret lokal klon til at finde lokationer; del aldrig en reel hemmelighed eller et råt scannerudtræk i issues. Scanneren starter ingen browser, downloader ingen pakker, indsamler ingen nøgler og foretager ingen penetrationstest. Den valgfrie npm audit-forespørgsel sender offentlig dependency-metadata, og et netværksproblem betegnes som utilgængeligt, ikke som en sikkerhedsgodkendelse.

## Grænser og opfølgning

- Scanneren analyserer tracked tekstfiler på op til 8 MB i den aktuelle checkout, ikke Git-historik, private filer, fjernværter, runtime eller hele afhængighedskoden. Credentials kan forblive uopdaget, og heuristikken kan give falske positiver. Vær især opmærksom på hemmeligheder i gammel historik, adgangsrettigheder og tredjeparts scripts.
- JSON-kontrollen er syntaktisk og afgrænset; eksisterende Data Guardian varetager de dybere statistiske kontroller og datakvalitet. Et gyldigt JSON-format beviser ikke, at data er sande.
- Der er ingen automatisk CVE-gennemsøgning uden det eksplicitte audit-kald. Antal advisories kan ændre sig. Ingen fund betyder kun, at de aktuelle, begrænsede kontroller ikke fandt et blokerende problem.
- Prioritér først højfund. Gennemgå HTML-sink-kandidater sammen med den eksisterende browsertest, og vurder de mutable action-referencer løbende. Foretag rettelser på en review-gren, test dem og gennemgå ændringerne manuelt før udgivelse.
