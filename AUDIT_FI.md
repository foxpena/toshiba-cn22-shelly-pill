> Historiallinen V7.9-raportti. Uuden version tiedot ovat tiedostoissa [PROTOCOL.md](PROTOCOL.md) ja [TEST_RESULTS.md](TEST_RESULTS.md). Alkuperäinen liitekuva ei ole docs-kansion periaatekaavio.

# Toshiba CN22 ja The Pill | Tekninen tarkastus 21.12.2026

**Kokeiluversio tekniseen arviointiin.** Kytkentäkuva on jätetty pois ristiriitojen vuoksi. Mallikohtainen testaus ja lähteiden lisenssiselvitys ovat kesken. Rivinumerot koskevat alkuperäistä V7.9:ää. Tavujen numerointi alkaa nollasta.

## Julkaisukopion päivitys

Alla olevat havainnot koskevat alkuperäistä vertailuparia. Tarkastuskopio perustuu myöhemmin toimitetun V7.9:n ohjausosaan. Kohdeautomaatio ja HTTP-lisäosat on rajattu pois. MQTT on oletuksena pois käytöstä. Kuittauksen hyväksymistulkinta, 69 tavun energialaskenta ja kuorman skaalaus on poistettu. Kaksi luontiskriptiä kattavat yhdeksän tunnusta. Testit ovat simulaatioita.

## 1. Näyttö ja versioero

Molemmat alkuperäiset läpäisivät Node.js --check -tarkastuksen. Node VM -testissä UART, MQTT, ajastimet ja virtuaalikomponentit korvattiin testikohteilla. Kehykset jaettiin tavun 8 kohdalta. Ei fyysistä pumppua, Shelly-ajoympäristöä, välittäjää, laitteen muistimittauksia tai aitoja väylätallenteita. Koodista todettu toiminta ei vahvista Toshiban protokollaa.

| Koe | V7.8 | V7.9 |
|---|---|---|
| 22 tavua, 11h, E4/E5 indeksissä 12 | data alkaa 13 | sama |
| 24 tavua, 90h, E4/E5 indeksissä 14 | ohittaa testissä | molemmat käsitellään, data alkaa 15 |
| 69 tavua, D8, nollahyötykuorma | 22 528 Wh | 22 528 Wh |
| 70 tavua, D8, nollahyötykuorma | 0 Wh | 0 Wh |
| 16 tavua, 90h, indeksi 14 = 80h, muut hyötytavut nollia | ACK = E5h | ACK = E5h |

Molemmissa on jo MQTT, tilan tarkistus ja sama kyselyjärjestys. V7.9:n olennainen muutos on E4/E5-kehysten reititys ja siirtymä (1328–1610, 1616–1825). Testi todistaa haaran valinnan, ei antureiden merkitystä.

## 2. Kytkentä estää julkaisun

Liitteen nuoliteksti kuvaa oikeaa ristiinkytkentää. Sen taulukon mukaan sininen on Toshiba TX, mutta piirros vie sen HV1–LV1-parilla IO1 TX:ään. Valkoinen yhdistää kaksi RX-päätä. GND-johtoja on piirretty signaaliriveille, HV1/LV1-merkinnät toistuvat ja vasen GND jää epäselväksi. LV on yhdistetty V+:aan, jonka selite sanoo olevan 5 V. Tämä ei muodosta osoitettua 3,3 V:n viitettä. Älä käytä kuvaa edes väriohjeena.

| CN22 | Liite | [Suzumi-vertailuprojekti](https://github.com/pedobry/esphome_toshiba_suzumi#pinout) |
|---|---|---|
| 1 | +5 V | AC RX |
| 2 | GND | GND |
| 3 | AC TX | +5 V |
| 4 | AC RX | AC TX |

Vertailu koskee projektin ilmoittamaa katselusuuntaa. Se ei ratkaise tämän laitteen numerointia. Varmista mallikoodi, piirilevyversio, lukitussalvan suunta, jatkokaapeli, liitintyyppi, napa 5 ja eristys valmistajan aineistosta. Tarkista myös kuvan QR-koodi ja kuvaoikeudet ennen mahdollista käyttöä. Katso WIRING_FI.md.

## 3. UART, kehystys ja kuittaukset

[Shelly UART](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/UART/) tukee käytettyä baud/format-rakennetta. 9600 8E1 tarkoittaa 8 databittiä, parillista pariteettia ja yhtä stop-bittiä. UART.get(0) voi jäädä ilman kahvaa. Tarkista UART-tila ja käynnistyksen virheenkäsittely. [Virtual](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Virtual/) ja [MQTT](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/MQTT/) vastaavat käytettyjä peruskutsuja. Varmista kohdefirmwarella myös tavumerkkijonot, at(), slice(), splice(), Date.now(), tapahtuma-arvot ja puuttuvat komponentit. Node ei tarkista Shellyn kieliosajoukkoa.

GET 14 ja SET 15 tavua. Pituus = tavu[6] + 8. Tarkiste on indeksistä 1 viimeiseen datatavuun lasketun summan vastaluku modulo 256. Kahdeksasta kättelyvakiosta seitsemän täsmää. HS5 (2570–2595) on 02 00 01 02 00 00 02 00 00 FE. Yleissääntö antaisi FB. **Älä vaihda tavua ilman väylätallennetta.** Ajastettu käynnistys hylkää vastaukset ennen ready-tilaa ja tulkitsee ajan kulumisen valmiudeksi. Tallenna kylmäkäynnistys ja uudelleenkäynnistys sekä lähetetyt tavumäärät.

RX (1849–2059) kerää osat ja purkaa useita kehyksiä. Otsake 02 00 03 rajaa vastaanoton. Pituustarkistus 8…300 ei hylkää yhtäkään tavusta saatavaa arvoa (8…263). Virheellinen pituus voi viivästyttää käsittelyä ja splice poistaa seuraavan hyvän kehyksen ennen tarkistusta. Tarkista ennen poistoa, siirry virheestä yksi tavu, lisää osakehyksen aikakatkaisu ja rajaa resurssit. Testaa kohina, katkos, peräkkäiset kehykset ja virheellinen pituus.

16 tavun vastauksen indeksi 15 on tarkiste. parseSetAck (1276–1312) tulkitsee sen statukseksi. Arvo 7F ei todista hyväksyntää. Myös indeksin 14 rooli on vahvistettava. Kirjaa toistaiseksi raakavastaus. Erota UART-kirjoitus, vastaanotettu vastaus ja vahvistettu tila.

| Komento | Toteutettu koodaus | Riski ja suositus |
|---|---|---|
| 80 virta | 48/49 desimaalina | lastPower muuttuu myös epäonnistuneesta lähetyksestä. Vahvista lukemalla. |
| A0 puhallin | 65/49/50/52/54 | lastFan on optimistinen. Vertaa pyyntöön ja aikakatkaise. |
| B0 tila | 65…69 | OFF tai tuntematon käynnistää pumpun ja lähettää tilan 800 ms jälkeen. Peru vanha ajastus uudesta pyynnöstä tai OFF-komennosta. |
| B3 pyynti | pyöristys 16…30 °C | pending asetetaan ennen TX-tulosta. Tarkista myös vastaanotetun arvon järkevyys. |

B0 ja B3 vertaavat seuraavaa tunnistettua arvoa ilman määräaikaa tai vastausten kohdistusta. Normaali kysely voi kuitata vanhan pyynnön. Käytä yhtä vireillä olevaa pyyntöä kerrallaan, aikarajaa ja palautusta viimeiseen vahvistettuun tilaan. Testaa myös kaukosäädin ja VC-palautesilmukat.

## 4. Diagnostiikka, kuorma ja MQTT

E4 D0/D1 oletetaan TC/TCJ-lämpötiloiksi ja D2 puhaltimen raaka-arvoksi. E5 D0…D2 oletetaan TD/TS/TE-lämpötiloiksi, D3 kuormaksi ja D6 IAC:ksi. Lämpötiloissa signed8 ja 127 ohitetaan, kuormassa ja IAC:ssa 254/255 ohitetaan. Nämä ovat toteutuksen oletuksia. Älä johda kierroslukua, ampeereja tai prosentteja. Jakaja 1,7 on kokeellinen.

D8 (473–731) summaa 24 little-endian uint16 -arvoa indekseistä 21…68. 69 tavussa indeksin 68 tarkiste päätyy viimeisen arvon yläosaan. Hylkää lyhyt muoto laskennasta. Vahvista 70 tavun viestityyppi, tuntijako, yksikkö ja vuorokauden vaihtuminen vertailumittarilla. ΔWh × 3 600 000 / Δms on jakson **arvioitu keskiteho**. Muuttumaton laskuri ei todista nollakulutusta. Nollaus, kellonmuutos ja puuttuvat näytteet voivat jättää vanhan arvon näkyviin.

22 × 2,75 s ≈ 60,5 s kierrosta kohti. Vaiheet 8…16 ovat tyhjiä. Säilytä ajoitus vertailussa. Tavukohtainen etupoisto, kehyskopiot, heksamerkkijonot ja runsas lokitus kuormittavat muistia ja tapahtumasilmukkaa. Mittaa vapaa muisti, virheet ja viiveet 24–72 h, myös yhteyskatkossa. Muistivuotoa ei osoitettu.

MQTT QoS 0 ja retain. Ei subscribe-kutsuja eikä [HA Discovery](https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery) -määrityksiä. Retained online voi jäädä voimaan irrotuksen jälkeen. Käytä erillistä tiedon tuoreusrajaa ja testaa välittäjän uudelleenkäynnistys. Julkaisukopiosta poistettava sijainti sekä riviltä 102 että käynnistyslokista. Selväkielisiä tunnuksia, IP-osoitteita tai sähköposteja ei löytynyt. Tarkista erikseen Git-historian tekijätiedot.

## 5. Alkuperä ja hyväksymisraja

Liitteissä ei ole tekijä- tai lisenssiotsakkeita, URL-osoitteita eikä lähdeversioita. Suzumi-maininta ei osoita kopiointia. [pedobry/esphome_toshiba_suzumi](https://github.com/pedobry/esphome_toshiba_suzumi) ilmoittaa GPL-3.0-lisenssin. Selvitä käytetyt repositoriot, commitit ja lainatut kohdat. Säilytä alkuperäiset tekijämerkinnät, lisenssit ja muutostiedot. Kytkentäkuvan valokuvien oikeudet ovat avoinna. Älä valitse lopullista lisenssiä ennen selvitystä.

Hyväksy vasta kun kytkentä on mallikohtaisesti dokumentoitu, HS5 ja ACK on tallennettu, kaikkien neljän komennon onnistuminen ja virhe on testattu, D8 on verrattu mittariin ja pitkäaikaistesti sekä MQTT-palautuminen on kirjattu. COP ei kuulu tähän versioon.
