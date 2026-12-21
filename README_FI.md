# Toshiba CN22 ja Shelly The Pill · V7.10-review

[English](README.md) · [Projektitiedot](PROJECT.md) · [Protokolla](PROTOCOL.md) · [Testitulokset](TEST_RESULTS.md) · [Avoimet ongelmat](KNOWN_ISSUES.md)

**Kokeiluversio penkkitestiin. Yhtään Toshiba-mallia tai fyysistä nastajärjestystä ei ole vahvistettu.** Skripti aloittaa liikenteen käynnistyessään. Tilan valinta voi käynnistää sammutetuksi vahvistetun laitteen. Jos virtatieto puuttuu tai on vanhentunut, skripti pyytää uutta lukemaa ja jättää tilapyynnön suorittamatta.

1. Tarkista [johtosarja ja turvallisuusehdot](WIRING_FI.md) ammattilaisen kanssa. Kuva on periaatekaavio.
2. Valitse UART 0, 9600 8E1. Pidä ohjain pysäytettynä. Aja [luonti 1](01_create_components.js) ja [luonti 2](02_create_components.js) kerran. Tarkista [yhdeksän komponenttia](SETUP.md). Älä ota luontiskripteille automaattikäynnistystä käyttöön.
3. Testaa [pääskriptiä](toshiba.js) erillisellä testilaitteella. Odota jokaisen ohjauksen takaisinlukua. Uusi pyyntö voi perua edellisen tarkistuksen. SET-komentoa ei toisteta automaattisesti. MQTT on oletuksena pois. Käytä uutta aiheetuliitettä.
4. Aja paikallisesti `node test.cjs` ja `node review.cjs`. E4/E5-tulkinnat ja D8:n Wh-yksikkö ovat alustavia. Teho on jakson arvio. Numerokentässä voi näkyä vanha arvio.

![Periaatekaavio](docs/wiring-diagram-fi.png)

[Mallit](MODELS.md) · [Muutokset](CHANGELOG.md) · [Lisenssitilanne](LICENSE_PROPOSAL.md) · [V7.9-tarkastus](AUDIT_FI.md)
