# CN22 ja The Pill · johtosarjan periaate

![Projektin periaatekaavio](docs/wiring-diagram-fi.svg)

[PNG](docs/wiring-diagram-fi.png) · [English SVG](docs/wiring-diagram-en.svg) · [English PNG](docs/wiring-diagram-en.png)

**Fyysistä nastajärjestystä ja tasomuuntimen mallia ei ole vahvistettu.** Taulukko kuvaa projektin muistiinpanoja. Värit eivät ole yleinen Toshiba- tai USB-standardi. Tarkista signaalin lähde, liittimen katselusuunta ja jännitetasot laitekohtaisesti ennen kytkentää.

| Toshiba CN22 | Muunnin | Shelly The Pill |
|---|---|---|
| Musta +5 V | Suora yhteys Pillille, samasta pisteestä haara muuntimen +5 V:n syöttöön | Punainen +5 V USB-syöttö |
| Pinkki GND | GND ↔ GND | Musta GND |
| Sininen TX oletuksena | HV1 → LV1 | Valkoinen IO2 / RX |
| Valkoinen RX oletuksena | HV2 ← LV2 | Vihreä IO1 / TX |

UART 9600 baud, 8E1. [Shellyn UART-ohje](https://community.shelly.cloud/topic/12801-beta-the-pill-serial-communication-uart-mode-now-available/) kuvaa suunnat Pillin näkökulmasta. Kaaviossa Pillin käyttösähkö on [5 V USB-C](https://kb.shelly.cloud/knowledge-base/the-pill-by-shelly) ja UART-logiikka 3,3 V. Muuntimen oletetaan muodostavan 3,3 V itse. Erillistä 3,3 V:n johdinta Pillille ei ole. Ulkoista LV-viitettä tarvitseva muunnin ei vastaa tätä kuvaa.

Varmista valmistajan tiedoista syötön virranantokyky, USB-syötön toteutus, maapotentiaalit ja eristys. Älä kytke rinnakkaista USB-syöttöä, yhdistä +5 V:a maahan tai johda 5 V:a IO-nastoille. Tasomuunnos yksin ei osoita galvaanista erotusta. Sisäyksikössä voi olla verkkojännite. Jätä avaaminen, jännitteettömyyden ja erotuksen tarkistus sekä mittaukset pätevälle ammattilaiselle. Jos turvallisuutta ei ole varmistettu, älä yhdistä laitteita.
