# Toshiba CN22 ja Shelly The Pill

**Julkinen kokeiluversio.** Älä käytä alkuperäistä kytkentäkuvaa. Skripti lähettää jo käynnistyksessä. Tilan vaihtaminen voi käynnistää pumpun myös silloin, kun sen tila ei ole tiedossa.

1. Lue [tarkastus](AUDIT_FI.md) ja [kytkennän varmistukset](WIRING_FI.md). Yhtään [mallia](MODELS.md) ei ole vahvistettu.
2. Suorita [luonti 1](01_create_components.js) ja sen jälkeen [luonti 2](02_create_components.js). Tarkista [kaikki yhdeksän komponenttia](SETUP.md). MQTT on oletuksena pois käytöstä.
3. Lataa [skripti](toshiba.js) vasta turvalliseen testiympäristöön. Jätä automaattikäynnistys pois. Tallenna kättely, kysely ja vastaus ennen ohjaustestejä.
4. Testaa virta, pyynti, tila ja puhallin yksitellen. Tarkista tulos pumpusta ja takaisinluvusta. Keskeytä ristiriidassa. MQTT välittää vain tilatietoja.

E4/E5-kenttien nimet ja D8-energian yksikkö ovat alustavia. Teho on jakson arvio. COP-laskentaa ei ole mukana. Paikallinen testi käynnistyy komennolla `node test.cjs`.

[Muutokset](CHANGELOG.md) · [Avoimet ongelmat](KNOWN_ISSUES.md) · [Lisenssiehdotus](LICENSE_PROPOSAL.md)
