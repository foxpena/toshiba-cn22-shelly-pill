# Kytkennän tarkistus ennen asennusta

**Ei hyväksyttyä pinnijärjestystä.** Alkuperäisen kuvan numerointi, johtoreitit ja LV-syöttö ovat ristiriidassa. Älä kytke laitteita kuvan perusteella. Sisäyksikössä voi olla verkkojännite. Jätä avaaminen, jännitteettömyyden ja galvaanisen erotuksen varmistaminen sekä mittaukset pätevälle ammattilaiselle.

[The Pillin UART-ohje](https://community.shelly.cloud/topic/12801-beta-the-pill-serial-communication-uart-mode-now-available/) antaa suunnat Pillin näkökulmasta. Alla on ehdollinen signaalipolku kahdelle itsenäiselle kanavalle, jos AC on varmistettu 5 V:n ja Pill 3,3 V:n logiikaksi.

| Lähettäjä | Muuntimen sama kanava | Vastaanottaja |
|---|---|---|
| Pill IO1 TX | LV1 → HV1 | Toshiba RX |
| Toshiba TX | HV2 → LV2 | Pill IO2 RX |

Kanavan numero on esimerkki. Tarkista muuntimen valmistajan kaavio, suunta, vedot ja soveltuvuus UARTille. HV ja LV ovat erilliset logiikkaviitteet. LV:lle ei saa johtaa 5 V:a. Älä oleta V+:aa 3,3 V:n lähteeksi tai syöttötuloksi. [Shellyn tuotetiedot](https://kb.shelly.cloud/knowledge-base/the-pill-by-shelly) ilmoittavat 5 V USB-C-syötön. Älä yhdistä kahta syöttöä.

Erottamaton muunnin vaatii yhteisen turvallisen GND:n kummallekin puolelle. Jos eristystä ei voida osoittaa, älä yhdistä maita tai USB-laitetta. BSS138 ei tarjoa galvaanista erotusta. Varmista laitteen oma liitinkaavio ja kuormitettavuus. Kirjaa katselusuunta, napamerkinnät, signaalien lähteet ja mitatut tasot. Joutotilan korkea taso ei yksin erota TX:ää syötöstä. Varmista liikennesuunta tallenteesta. Älä päättele johtimien väreistä.
