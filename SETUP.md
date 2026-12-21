# Bench setup / Testiasetukset

Select Serial Communication (UART) on The Pill and verify UART 0 on the installed firmware. Create these components before starting the script. Match IDs and uppercase enum strings exactly. Use read-only presentation for telemetry. The controller reads existing handles.

1. With the controller stopped, run [01_create_components.js](01_create_components.js) once. Wait for VALMIS OSA 1/2 and stop the installer. It creates boolean:200, number:200–201 and enum:200–201.
2. Run [02_create_components.js](02_create_components.js) once for number:202–205. Wait for VALMIS OSA 2/2 and stop it. Never enable startup on either installer.
3. On VIRHE, resolve the error before continuing. Existing IDs are skipped without checking their configuration. Compare every entry below, including ranges and options. Do not reuse IDs assigned to unrelated devices. Start toshiba.js only after checking wiring and all nine components. Initial defaults are not readbacks.

Uudessa asennuksessa pidä pääskripti pysäytettynä. Aja luontiskriptit järjestyksessä 01 ja 02. Odota kummankin VALMIS-ilmoitusta ja pysäytä kyseinen luontiskripti. Älä aseta niitä automaattikäynnistykseen. VIRHE keskeyttää luonnin. Korjaa syy ja aja kyseinen osa uudelleen. Tarkista myös ohitetut tunnukset, sillä niiden asetuksia ei muuteta. Oletusarvot eivät osoita pumpun tilaa.

| ID | Purpose / käyttö | Values |
|---|---|---|
| boolean:200 | Power / virta | true, false |
| number:200 | Room / huone | °C |
| number:201 | Target / pyynti | 16…30 °C, step 1 |
| number:202 | Outdoor / ulko | °C |
| number:203 | Estimated mean / tehoarvio | W |
| number:204 | Fan / puhallin | raw 0…255 |
| number:205 | TD candidate / TD-oletus | °C |
| enum:200 | Mode / tila | AUTO, COOL, HEAT, DRY, FAN |
| enum:201 | Fan / puhallus | AUTO, QUIET, LOW, MEDIUM, HIGH |

Valitse UART-tila ja luo taulukon komponentit etukäteen. Vain virta, pyynti ja enumit ohjaavat. Puuttuva kahva voi jäädä huomaamatta. Älä käytä vanhoja tiloja automaatioihin.

## MQTT and Home Assistant

Optional, disabled by default. Set MQTT_ENABLED to true only for telemetry. Configure broker credentials in Shelly settings and the Home Assistant MQTT integration. Keep credentials outside the script. Replace MQTT_BASE with a unique prefix and update examples accordingly. Subscribe to `toshiba/unit_01/#` on a test broker. QoS 0, non-retained. Use a new prefix when upgrading because old retained messages remain on the broker. No command subscription.

- State: power (ON/OFF), mode, target_c, fan_mode, room_c, outdoor_c
- Diagnostics: tc_c, tcj_c, fan_raw, td_c, ts_c, te_c, load_raw, iac_raw
- Estimates: energy_today_wh, power_estimate_w
- status: waiting on connection, online on a valid power readback. Expire each sensor independently.
- power_status: unknown, estimated or stale. Use only a fresh power_estimate_w with estimated status. Expire after 150 seconds. The numeric VC retains the last value.

Käytä päivityksessä uutta etuliitettä, koska vanhat retained-viestit voivat jäädä välittäjälle. Tehoarvio vanhenee 150 sekunnissa. Skripti ei julkaise Discovery-viestejä. Jos haluat telemetrian, aseta MQTT_ENABLED arvoon true ja ota MQTT käyttöön molemmissa järjestelmissä. Tarkista ensin viestit kuuntelemalla yllä olevaa aihetta. Manuaalinen [Discovery-esimerkki](https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery) yhdelle lämpötila-anturille on alla. Vaihda yksilöivä nimi ja aiheet samalla kertaa. Julkaise JSON säilytettävänä testivälittäjällä aiheeseen `homeassistant/sensor/toshiba_unit_01_room/config`.

```json
{"name":"Room temperature","unique_id":"toshiba_unit_01_room","state_topic":"toshiba/unit_01/room_c","device_class":"temperature","unit_of_measurement":"°C","expire_after":180}
```

Check the state against fresh readings, then disconnect the sender for over 180 s. Retained state can reappear after reconnect. Clear the example by publishing an empty retained payload to its config topic. Tarkista katkos ja käynnistys uudelleen. Säilytetty viesti voi palauttaa vanhan arvon. Poista esimerkki tyhjällä säilytettävällä config-viestillä.

## Optional Discovery assessment

The JSON above is a manual broker configuration example only. A separate publisher could use stable per-device identifiers, retained configuration and HA birth messages to restore discovery. Validate naming, removal and reconnection before enabling it. No automatic discovery is shipped.
