// TOSHIBA VIRTUAL COMPONENT SETUP - PART 1/2
// Stop the Toshiba control script before running this once.
// Existing components are skipped. No UART commands are sent.
let components = [
  {
    "type": "boolean",
    "id": 200,
    "config": {
      "name": "Toshiba Virta",
      "default_value": false,
      "persisted": false,
      "meta": {
        "ui": {
          "view": "toggle",
          "titles": [
            "Pois",
            "Paalla"
          ]
        }
      }
    }
  },
  {
    "type": "number",
    "id": 200,
    "config": {
      "name": "Toshiba Huonelampotila",
      "min": -128,
      "max": 126,
      "default_value": 0,
      "persisted": false,
      "meta": {
        "ui": {
          "view": "label",
          "unit": "°C",
          "step": 1
        }
      }
    }
  },
  {
    "type": "number",
    "id": 201,
    "config": {
      "name": "Toshiba Pyyntilampotila",
      "min": 16,
      "max": 30,
      "default_value": 21,
      "persisted": false,
      "meta": {
        "ui": {
          "view": "field",
          "unit": "°C",
          "step": 1
        }
      }
    }
  },
  {
    "type": "enum",
    "id": 200,
    "config": {
      "name": "Toshiba Mode",
      "options": [
        "AUTO",
        "COOL",
        "HEAT",
        "DRY",
        "FAN"
      ],
      "default_value": "HEAT",
      "persisted": false,
      "meta": {
        "ui": {
          "titles": {
            "AUTO": "Auto",
            "COOL": "Jaahdytys",
            "HEAT": "Lammitys",
            "DRY": "Kuivaus",
            "FAN": "Puhallus"
          }
        }
      }
    }
  },
  {
    "type": "enum",
    "id": 201,
    "config": {
      "name": "Toshiba Fan",
      "options": [
        "AUTO",
        "QUIET",
        "LOW",
        "MEDIUM",
        "HIGH"
      ],
      "default_value": "AUTO",
      "persisted": false,
      "meta": {
        "ui": {
          "titles": {
            "AUTO": "Auto",
            "QUIET": "Hiljainen",
            "LOW": "Pieni",
            "MEDIUM": "Keski",
            "HIGH": "Suuri"
          }
        }
      }
    }
  }
];
let index = 0;
function nextComponent() {
  if (index >= components.length) {
    print("VALMIS OSA 1/2 - luontiskriptin voi pysayttaa.");
    return;
  }
  let item = components[index];
  let key = item.type + ":" + item.id;
  if (Virtual.getHandle(key)) {
    print("ON JO OLEMASSA: " + key + " - asetuksia ei muutettu");
    index++;
    Timer.set(200, false, nextComponent);
    return;
  }
  Shelly.call("Virtual.Add", item, function(result, errorCode, errorMessage) {
    if (errorCode !== 0) {
      print("VIRHE " + key + ": " + errorCode + " " + errorMessage);
      print("KESKEYTETTY - tarkista virhe ennen jatkamista.");
      return;
    }
    print("LUOTU: " + key + " " + item.config.name);
    index++;
    Timer.set(200, false, nextComponent);
  });
}
nextComponent();
