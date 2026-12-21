// TOSHIBA VIRTUAL COMPONENT SETUP - PART 2/2
// Stop the Toshiba control script before running this once.
// Existing components are skipped. No UART commands are sent.
let components = [
  {
    "type": "number",
    "id": 202,
    "config": {
      "name": "Toshiba Ulkolampotila",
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
    "id": 203,
    "config": {
      "name": "Toshiba Ottoteho (arvio)",
      "min": 0,
      "max": 100000,
      "default_value": 0,
      "persisted": false,
      "meta": {
        "ui": {
          "view": "label",
          "unit": "W",
          "step": 1
        }
      }
    }
  },
  {
    "type": "number",
    "id": 204,
    "config": {
      "name": "Toshiba Puhallin raw",
      "min": 0,
      "max": 255,
      "default_value": 0,
      "persisted": false,
      "meta": {
        "ui": {
          "view": "label",
          "unit": "",
          "step": 1
        }
      }
    }
  },
  {
    "type": "number",
    "id": 205,
    "config": {
      "name": "Toshiba Kuumakaasu TD",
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
  }
];
let index = 0;
function nextComponent() {
  if (index >= components.length) {
    print("VALMIS OSA 2/2 - luontiskriptin voi pysayttaa.");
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
