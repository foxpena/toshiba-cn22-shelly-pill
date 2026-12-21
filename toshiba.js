// ============================================================
// TOSHIBA PILL V7.9-review
//
// V7.5 FRAME LENGTH FIX
// + ENERGY_DAILY 0xD8
// + INTERVAL POWER ESTIMATE
// + RX STREAM FRAME SPLITTER
// + MODE COMMAND FIX
// + MODE READBACK VERIFY
// + MQTT TELEMETRY FOR HOME ASSISTANT (OPTIONAL, DEFAULT OFF)
// + 24 BYTE E4/E5 READBACK SUPPORT
//
// UART:
// IO1 = TX
// IO2 = RX
// 9600 8E1
//
// Virtual Components:
// boolean:200 = Virta
// number:200  = Huonelampotila
// number:201  = Pyyntilampotila
// number:202  = Ulkolampotila
// number:203  = Ottoteho W
// number:204  = Puhallin raw
// number:205  = Kuumakaasu TD
// enum:200    = Mode
// enum:201    = Fan
//
// ============================================================


// ============================================================
// UART
// ============================================================

let uart = UART.get(0);

if (!uart) throw "UART 0 unavailable";
uart.configure({
  baud: 9600,
  format: "8E1"
});


// ============================================================
// VIRTUAL COMPONENTS
// ============================================================

let vcPower   = Virtual.getHandle("boolean:200");
let vcRoom    = Virtual.getHandle("number:200");
let vcTarget  = Virtual.getHandle("number:201");
let vcOutdoor = Virtual.getHandle("number:202");
let vcPowerW  = Virtual.getHandle("number:203");
let vcFanRPM  = Virtual.getHandle("number:204");
let vcTD      = Virtual.getHandle("number:205");
let vcMode    = Virtual.getHandle("enum:200");
let vcFan     = Virtual.getHandle("enum:201");


// ============================================================
// COMMANDS
// ============================================================

let CMD_POWER   = 0x80;
let CMD_FAN     = 0xA0;
let CMD_MODE    = 0xB0;
let CMD_TARGET  = 0xB3;
let CMD_ROOM    = 0xBB;
let CMD_OUTDOOR = 0xBE;

let CMD_ENERGY  = 0xD8;

let CMD_IDU     = 0xE4;
let CMD_ODU     = 0xE5;


// ============================================================
// STATE
// ============================================================

let ready = false;

let lastPower  = null;
let lastTarget = null;
let lastMode   = null;
let lastFan    = null;

let pendingVerify = 0;
let pendingModeVerify = null;


// ============================================================
// ENERGY STATE
// ============================================================

let lastTotalEnergy = null;
let lastEnergyTime = 0;


// ============================================================
// MQTT TELEMETRY - V7.9-review
// ============================================================

// Set true when MQTT telemetry is needed.
let MQTT_ENABLED = false;
let MQTT_BASE = "toshiba/unit_01";

function mqttPublish(name, value) {
  if (!MQTT_ENABLED || typeof MQTT === "undefined") return false;
  if (!MQTT.isConnected()) return false;
  return MQTT.publish(MQTT_BASE + "/" + name, String(value), 0, true);
}

if (MQTT_ENABLED && typeof MQTT !== "undefined") {
MQTT.setConnectHandler(function() {
  print("MQTT CONNECTED - TOSHIBA TELEMETRY READY");
  mqttPublish("status", "online");
});

MQTT.setDisconnectHandler(function() {
  print("MQTT DISCONNECTED");
});
}


// ============================================================
// RX STREAM BUFFER
// ============================================================

let rxBuffer = [];


// ============================================================
// HELPERS
// ============================================================

function hex2(v) {

  let s = v.toString(16).toUpperCase();

  if (s.length < 2) {
    s = "0" + s;
  }

  return s;
}


function signed8(v) {

  if (v > 127) {
    return v - 256;
  }

  return v;
}


function dump(data) {

  let s = "";

  for (let i = 0; i < data.length; i++) {

    if (i > 0) {
      s += " ";
    }

    s += hex2(data.at(i));
  }

  return s;
}


function dumpArray(a) {

  let s = "";

  for (let i = 0; i < a.length; i++) {

    if (i > 0) {
      s += " ";
    }

    s += hex2(a[i]);
  }

  return s;
}


// ============================================================
// EVENT VALUE
// ============================================================

function eventValue(ev) {

  if (ev === null || ev === undefined) {
    return null;
  }

  if (
    typeof ev === "number" ||
    typeof ev === "string" ||
    typeof ev === "boolean"
  ) {
    return ev;
  }

  if (ev.value !== undefined) {
    return ev.value;
  }

  if (ev.current !== undefined) {
    return ev.current;
  }

  if (
    ev.info !== undefined &&
    ev.info !== null &&
    ev.info.value !== undefined
  ) {
    return ev.info.value;
  }

  return null;
}


// ============================================================
// CHECKSUM
// ============================================================

function checksum(a) {

  let sum = 0;

  for (let i = 1; i < a.length; i++) {
    sum += a[i];
  }

  return (
    256 -
    (sum & 0xFF)
  ) & 0xFF;
}


// ============================================================
// ARRAY -> BINARY STRING
// ============================================================

function bytesToString(a) {

  let s = "";

  for (let i = 0; i < a.length; i++) {
    s += String.fromCharCode(a[i]);
  }

  return s;
}


// ============================================================
// VC UPDATE
// ============================================================

function updateVC(handle, value) {

  if (!handle) {
    return;
  }

  handle.setValue(value);
}


// ============================================================
// RAW SEND
// ============================================================

function sendRaw(data, name) {

  print("");

  print(
    "TX " +
    name +
    ": " +
    dump(data)
  );

  let sent = uart.send(data);

  print(
    "TX RESULT = " +
    sent +
    "/" +
    data.length
  );
}


// ============================================================
// SET COMMAND
// ============================================================

function sendCommand(cmd, value, name) {

  if (!ready) {

    print(
      "NOT READY - IGNORE " +
      name
    );

    return false;
  }


  if (
    value === null ||
    value === undefined ||
    typeof value !== "number" ||
    isNaN(value)
  ) {

    print(
      "!!! INVALID VALUE BLOCKED: " +
      name
    );

    return false;
  }


  value = Math.round(value);


  if (value < 0 || value > 255) {

    print(
      "!!! OUT OF RANGE BLOCKED: " +
      value
    );

    return false;
  }


  let a = [
    0x02,
    0x00,
    0x03,
    0x10,
    0x00,
    0x00,
    0x07,
    0x01,
    0x30,
    0x01,
    0x00,
    0x02,
    cmd,
    value
  ];

  a.push(checksum(a));

  let packet = bytesToString(a);


  print("");
  print("========================================");

  print(
    "SET " +
    name
  );

  print(
    "VALUE = " +
    value +
    " / 0x" +
    hex2(value)
  );

  print(
    "PACKET = " +
    dump(packet)
  );


  let sent = uart.send(packet);


  print(
    "UART RETURN = " +
    sent +
    "/" +
    packet.length
  );

  print("========================================");


  return sent === packet.length;
}


// ============================================================
// REQUEST DATA
// ============================================================

function requestData(cmd, name) {

  if (!ready) {
    return;
  }


  let a = [
    0x02,
    0x00,
    0x03,
    0x10,
    0x00,
    0x00,
    0x06,
    0x01,
    0x30,
    0x01,
    0x00,
    0x01,
    cmd
  ];

  a.push(checksum(a));

  let packet = bytesToString(a);


  print("");

  print(
    "REQUEST " +
    name +
    ": " +
    dump(packet)
  );


  let sent = uart.send(packet);


  print(
    "REQUEST TX = " +
    sent +
    "/" +
    packet.length
  );
}


// ============================================================
// ENERGY DAILY
//
// Toshiba/Suzumi:
// bytes 21...68 contain 24 x uint16 little endian
//
// Hypothesis: total = today's energy Wh
//
// Power:
// deltaWh * 3600000 / deltaTime_ms
//
// ============================================================

function parseEnergy(frame) {

  if (
    
    frame.length !== 70
  ) {

    print(
      "ENERGY INVALID LENGTH = " +
      frame.length
    );

    return;
  }


  if (frame[14] !== CMD_ENERGY) {

    print(
      "ENERGY SENSOR MISMATCH = 0x" +
      hex2(frame[14])
    );

    return;
  }


  print("");
  print("########################################");
  print("# ENERGY_DAILY 0xD8");
  print("########################################");


  let totalEnergy = 0;


  for (let i = 0; i < 24; i++) {

    let pos =
      21 +
      (i * 2);


    let hourWh =
      frame[pos] +
      (
        frame[pos + 1] *
        256
      );


    totalEnergy +=
      hourWh;


    if (hourWh > 0) {

      print(
        "HOUR " +
        i +
        " = " +
        hourWh +
        " Wh"
      );
    }
  }


  print("----------------------------------------");

  print(
    "DAILY ENERGY = " +
    totalEnergy +
    " Wh"
  );


  let now =
    Date.now();


  // ==========================================================
  // FIRST SAMPLE
  // ==========================================================

  if (
    lastTotalEnergy === null ||
    lastEnergyTime === 0
  ) {

    lastTotalEnergy =
      totalEnergy;

    lastEnergyTime =
      now;


    print(
      "ENERGY BASELINE SAVED"
    );

    print(
      "WAITING NEXT D8 SAMPLE FOR POWER"
    );

    mqttPublish(
      "energy_today_wh",
      totalEnergy
    );

    print(
      "########################################"
    );

    return;
  }


  // ==========================================================
  // NEW DAY / COUNTER RESET
  // ==========================================================

  if (
    totalEnergy <
    lastTotalEnergy
  ) {

    print(
      "ENERGY COUNTER RESET / NEW DAY"
    );


    lastTotalEnergy =
      totalEnergy;

    lastEnergyTime =
      now;


    mqttPublish(
      "energy_today_wh",
      totalEnergy
    );

    return;
  }
  // ==========================================================
  // POWER ESTIMATE
  // ==========================================================

  let energyDelta =
    totalEnergy -
    lastTotalEnergy;


  let timeDelta =
    now -
    lastEnergyTime;


  print(
    "ENERGY DELTA = " +
    energyDelta +
    " Wh"
  );


  print(
    "TIME DELTA = " +
    (
      timeDelta /
      1000
    ) +
    " s"
  );


  if (
    energyDelta > 0 &&
    timeDelta > 0
  ) {

    let wattage =
      energyDelta *
      3600000 /
      timeDelta;


    wattage =
      Math.round(
        wattage
      );


    print("***************************************");

    print(
      "ARVIOITU KESKITEHO = " +
      wattage +
      " W"
    );

    print("***************************************");


    updateVC(
      vcPowerW,
      wattage
    );

    mqttPublish(
      "power_estimate_w",
      wattage
    );

    mqttPublish(
      "energy_today_wh",
      totalEnergy
    );

  } else if (
    energyDelta === 0
  ) {

    print("***************************************");
    print("ARVIOITU KESKITEHO = 0 W");
    print("***************************************");


    updateVC(
      vcPowerW,
      0
    );

    mqttPublish(
      "power_estimate_w",
      0
    );

    mqttPublish(
      "energy_today_wh",
      totalEnergy
    );
  }


  lastTotalEnergy =
    totalEnergy;

  lastEnergyTime =
    now;


  print(
    "########################################"
  );
}


// ============================================================
// MODE VALUE
// ============================================================

function modeValue(mode) {

  if (mode === "AUTO") {
    return 65;
  }

  if (mode === "COOL") {
    return 66;
  }

  if (mode === "HEAT") {
    return 67;
  }

  if (mode === "DRY") {
    return 68;
  }

  if (mode === "FAN") {
    return 69;
  }

  return null;
}


// ============================================================
// SEND MODE ONLY
// ============================================================

function sendModeOnly(mode) {

  let value =
    modeValue(mode);


  if (value === null) {

    print(
      "UNKNOWN MODE = " +
      mode
    );

    return;
  }


  if (
    sendCommand(
      CMD_MODE,
      value,
      "MODE " + mode
    )
  ) {

    pendingModeVerify =
      mode;


    print(
      "MODE TX OK - B0 VERIFY WILL FOLLOW"
    );
  }
}


// ============================================================
// MODE DECODE
// ============================================================

function decodeMode(value) {

  if (value === 65) {
    return "AUTO";
  }

  if (value === 66) {
    return "COOL";
  }

  if (value === 67) {
    return "HEAT";
  }

  if (value === 68) {
    return "DRY";
  }

  if (value === 69) {
    return "FAN";
  }

  return null;
}


// ============================================================
// FAN DECODE
// ============================================================

function decodeFan(value) {

  if (value === 65) {
    return "AUTO";
  }

  if (value === 49) {
    return "QUIET";
  }

  if (value === 50) {
    return "LOW";
  }

  if (value === 52) {
    return "MEDIUM";
  }

  if (value === 54) {
    return "HIGH";
  }

  return null;
}


// ============================================================
// READBACK PARSER
//
// 17-byte response:
//
// 02 00 03 90 00 00 09
// 01 30 01 00 00 00 02
// SENSOR VALUE CHECKSUM
//
// sensor = byte 14
// value  = byte 15
//
// ============================================================

function parseReadback(frame) {

  if (frame.length !== 17) {
    return;
  }


  let sensor =
    frame[14];


  let value =
    frame[15];


  print("");
  print("========================================");

  print(
    "READBACK SENSOR = 0x" +
    hex2(sensor)
  );

  print(
    "READBACK VALUE  = 0x" +
    hex2(value) +
    " / " +
    value
  );


  // ==========================================================
  // POWER
  // ==========================================================

  if (sensor === CMD_POWER) {

    if (value === 48) {

      lastPower =
        true;


      print(
        "POWER READBACK = ON"
      );


      updateVC(
        vcPower,
        true
      );

      mqttPublish(
        "power",
        "ON"
      );

    } else if (
      value === 49
    ) {

      lastPower =
        false;


      print(
        "POWER READBACK = OFF"
      );


      updateVC(
        vcPower,
        false
      );

      mqttPublish(
        "power",
        "OFF"
      );
    }


    print(
      "========================================"
    );

    return;
  }


  // ==========================================================
  // MODE
  // ==========================================================

  if (sensor === CMD_MODE) {

    let mode =
      decodeMode(value);


    if (mode !== null) {

      lastMode =
        mode;


      print(
        "MODE READBACK = " +
        mode
      );


      updateVC(
        vcMode,
        mode
      );

      mqttPublish(
        "mode",
        mode
      );


      if (
        pendingModeVerify !== null
      ) {

        if (
          pendingModeVerify === mode
        ) {

          print(
            "MODE VERIFY = OK (" +
            mode +
            ")"
          );

        } else {

          print(
            "!!! MODE VERIFY FAILED"
          );

          print(
            "REQUESTED = " +
            pendingModeVerify
          );

          print(
            "READBACK  = " +
            mode
          );
        }


        pendingModeVerify =
          null;
      }
    }


    print(
      "========================================"
    );

    return;
  }


  // ==========================================================
  // TARGET
  // ==========================================================

  if (sensor === CMD_TARGET) {

    lastTarget =
      value;


    print(
      "TARGET READBACK = " +
      value +
      " C"
    );


    updateVC(
      vcTarget,
      value
    );

    mqttPublish(
      "target_c",
      value
    );


    if (
      pendingVerify !== 0
    ) {

      if (
        pendingVerify === value
      ) {

        print(
          "TARGET VERIFY = OK"
        );

      } else {

        print(
          "!!! TARGET VERIFY FAILED"
        );

        print(
          "REQUESTED = " +
          pendingVerify
        );

        print(
          "READBACK  = " +
          value
        );
      }


      pendingVerify =
        0;
    }


    print(
      "========================================"
    );

    return;
  }


  // ==========================================================
  // FAN
  // ==========================================================

  if (sensor === CMD_FAN) {

    let fan =
      decodeFan(value);


    if (fan !== null) {

      lastFan =
        fan;


      print(
        "FAN READBACK = " +
        fan
      );


      updateVC(
        vcFan,
        fan
      );

      mqttPublish(
        "fan_mode",
        fan
      );
    }


    print(
      "========================================"
    );

    return;
  }


  // ==========================================================
  // ROOM
  // ==========================================================

  if (sensor === CMD_ROOM) {

    if (value === 127) {

      print(
        "ROOM = INVALID 127"
      );

      return;
    }


    let temp =
      signed8(value);


    print(
      "ROOM = " +
      temp +
      " C"
    );


    updateVC(
      vcRoom,
      temp
    );

    mqttPublish(
      "room_c",
      temp
    );


    print(
      "========================================"
    );

    return;
  }


  // ==========================================================
  // OUTDOOR
  // ==========================================================

  if (sensor === CMD_OUTDOOR) {

    if (value === 127) {

      print(
        "OUTDOOR = INVALID 127"
      );

      return;
    }


    let temp =
      signed8(value);


    print(
      "OUTDOOR = " +
      temp +
      " C"
    );


    updateVC(
      vcOutdoor,
      temp
    );

    mqttPublish(
      "outdoor_c",
      temp
    );


    print(
      "========================================"
    );

    return;
  }


  print(
    "UNKNOWN READBACK SENSOR"
  );

  print(
    "========================================"
  );
}


// ============================================================
// 16-byte response: final byte is checksum. Status unknown.
function parseSetAck(frame) {
  print("Unverified 16-byte response, byte 14 = " + hex2(frame[14]));
}

// ============================================================
// IDU STATUS E4
//
// Extended 22-byte status:
// sensor = byte 12
// data begins byte 13
//
// E4:
// D0 = TC
// D1 = TCJ
// D2 = fan raw
//
// ============================================================

function parseIDU(frame, dataOffset) {

  if (frame.length < dataOffset + 3 + 1) {
    return;
  }


  let tc =
    frame[dataOffset];


  let tcj =
    frame[dataOffset + 1];


  let fan =
    frame[dataOffset + 2];


  print("");
  print("----------------------------------------");
  print("IDU STATUS E4");


  if (tc !== 127) {

    let tcValue =
      signed8(tc);


    print(
      "TC = " +
      tcValue +
      " C"
    );


    mqttPublish(
      "tc_c",
      tcValue
    );
  }


  if (tcj !== 127) {

    let tcjValue =
      signed8(tcj);


    print(
      "TCJ = " +
      tcjValue +
      " C"
    );


    mqttPublish(
      "tcj_c",
      tcjValue
    );
  }


  print(
    "FAN RAW = " +
    fan
  );


  updateVC(
    vcFanRPM,
    fan
  );


  mqttPublish(
    "fan_raw",
    fan
  );


  print("----------------------------------------");
}


// ============================================================
// ODU STATUS E5
//
// E5:
// D0 = TD
// D1 = TS
// D2 = TE
// D3 = compressor/load raw
// D6 = IAC raw
//
// ============================================================

function parseODU(frame, dataOffset) {

  if (frame.length < dataOffset + 7 + 1) {
    return;
  }


  let td =
    frame[dataOffset];

  let ts =
    frame[dataOffset + 1];

  let te =
    frame[dataOffset + 2];

  let load =
    frame[dataOffset + 3];

  let iac =
    frame[dataOffset + 6];


  print("");
  print("----------------------------------------");
  print("ODU STATUS E5");


  // ==========================================================
  // TD
  // ==========================================================

  if (td !== 127) {

    let t =
      signed8(td);


    print(
      "TD = " +
      t +
      " C"
    );


    updateVC(
      vcTD,
      t
    );


    mqttPublish(
      "td_c",
      t
    );
  }


  // ==========================================================
  // TS
  // ==========================================================

  if (ts !== 127) {

    let tsValue =
      signed8(ts);


    print(
      "TS = " +
      tsValue +
      " C"
    );


    mqttPublish(
      "ts_c",
      tsValue
    );
  }


  // ==========================================================
  // TE
  // ==========================================================

  if (te !== 127) {

    let teValue =
      signed8(te);


    print(
      "TE = " +
      teValue +
      " C"
    );


    mqttPublish(
      "te_c",
      teValue
    );
  }


  // ==========================================================
  // LOAD
  // ==========================================================

  if (load < 254) {

    print("LOAD RAW = " + load);
    mqttPublish("load_raw", load);
  }


  // ==========================================================
  // IAC
  // ==========================================================

  if (iac < 254) {

    print(
      "IAC RAW = " +
      iac
    );


    mqttPublish(
      "iac_raw",
      iac
    );
  }


  print("----------------------------------------");
}
// ============================================================
// FRAME PROCESSING
// ============================================================

function processFrame(frame) {

  print("");

  print(
    "FRAME [" +
    frame.length +
    "]: " +
    dumpArray(frame)
  );


  // ==========================================================
  // ENERGY DAILY
  // ==========================================================

  if (
    (
      frame.length === 70
    ) &&
    frame[14] === CMD_ENERGY
  ) {

    parseEnergy(frame);

    return;
  }


  // ==========================================================
  // SET ACK
  // ==========================================================

  if (
    frame.length === 16 &&
    frame[0] === 0x02 &&
    frame[3] === 0x90
  ) {

    parseSetAck(frame);

    return;
  }


  // ==========================================================
  // 17 BYTE READBACK
  // ==========================================================

  if (
    frame.length === 17 &&
    frame[0] === 0x02 &&
    frame[3] === 0x90
  ) {

    print(
      "*** 0x90 READBACK ***"
    );

    parseReadback(frame);

    return;
  }


  // ==========================================================
  // 15 BYTE BROADCAST
  // ==========================================================

  if (
    frame.length === 15 &&
    frame[0] === 0x02 &&
    frame[3] === 0x11
  ) {

    let sensor =
      frame[12];

    let value =
      frame[13];


    if (
      sensor === CMD_ROOM &&
      value !== 127
    ) {

      let temp =
        signed8(value);


      print(
        "BROADCAST ROOM = " +
        temp +
        " C"
      );


      updateVC(
        vcRoom,
        temp
      );


      mqttPublish(
        "room_c",
        temp
      );
    }


    if (
      sensor === CMD_OUTDOOR &&
      value !== 127
    ) {

      let temp =
        signed8(value);


      print(
        "BROADCAST OUTDOOR = " +
        temp +
        " C"
      );


      updateVC(
        vcOutdoor,
        temp
      );


      mqttPublish(
        "outdoor_c",
        temp
      );
    }


    return;
  }


  // ==========================================================
  // E4 IDU
  // ==========================================================

  if (
    frame[0] === 0x02 &&
    (
      (frame.length === 22 && frame[3] === 0x11 && frame[12] === CMD_IDU) ||
      (frame.length === 24 && frame[3] === 0x90 && frame[14] === CMD_IDU)
    )
  ) {

    parseIDU(frame, frame.length === 24 ? 15 : 13);

    return;
  }


  // ==========================================================
  // E5 ODU
  // ==========================================================

  if (
    frame[0] === 0x02 &&
    (
      (frame.length === 22 && frame[3] === 0x11 && frame[12] === CMD_ODU) ||
      (frame.length === 24 && frame[3] === 0x90 && frame[14] === CMD_ODU)
    )
  ) {

    parseODU(frame, frame.length === 24 ? 15 : 13);

    return;
  }


  print(
    "UNHANDLED FRAME LENGTH = " +
    frame.length
  );
}


// ============================================================
// RX STREAM PARSER
//
// IMPORTANT:
//
// Toshiba source calculates:
//
// last_index = 6 + byte[6] + 1
//
// Therefore actual NUMBER OF BYTES is:
//
// byte[6] + 8
//
// Examples:
//
// 0x07 + 8 = 15
// 0x08 + 8 = 16
// 0x09 + 8 = 17
// 0x0E + 8 = 22
// 0x3E + 8 = 70
//
// ============================================================

function processRxBuffer() {

  while (
    rxBuffer.length >= 8
  ) {


    // ========================================================
    // FIND START BYTE
    // ========================================================

    while (
      rxBuffer.length > 0 &&
      rxBuffer[0] !== 0x02
    ) {

      rxBuffer.splice(
        0,
        1
      );
    }


    if (
      rxBuffer.length < 8
    ) {

      return;
    }


    // ========================================================
    // NORMAL TOSHIBA FRAME
    // ========================================================

    if (
      rxBuffer[1] === 0x00 &&
      rxBuffer[2] === 0x03
    ) {

      // Correct total byte count = byte[6] + 8.

      let frameLength =
        rxBuffer[6] + 8;


      if (
        frameLength < 8 ||
        frameLength > 300
      ) {

        print(
          "RX INVALID LENGTH = " +
          frameLength
        );


        rxBuffer.splice(
          0,
          1
        );


        continue;
      }


      if (
        rxBuffer.length <
        frameLength
      ) {

        return;
      }


      let frame =
        rxBuffer.splice(
          0,
          frameLength
        );


      // ======================================================
      // CHECKSUM
      // ======================================================

      let withoutChecksum =
        frame.slice(
          0,
          frame.length - 1
        );


      let expected =
        checksum(
          withoutChecksum
        );


      let received =
        frame[
          frame.length - 1
        ];


      if (
        expected !== received
      ) {

        print("");
        print(
          "!!! RX CHECKSUM ERROR !!!"
        );


        print(
          "EXPECTED = 0x" +
          hex2(expected)
        );


        print(
          "RECEIVED = 0x" +
          hex2(received)
        );


        print(
          "FRAME = " +
          dumpArray(frame)
        );


        continue;
      }


      processFrame(
        frame
      );


      continue;
    }


    // ========================================================
    // UNKNOWN / HANDSHAKE DATA AFTER READY
    // ========================================================

    if (ready) {

      rxBuffer.splice(
        0,
        1
      );


      continue;
    }


    rxBuffer = [];

    return;
  }
}


// ============================================================
// UART RECEIVE
// ============================================================

uart.recv(
  function(data) {

    print("");

    print(
      "RX CHUNK [" +
      data.length +
      "]: " +
      dump(data)
    );


    // During handshake the packets are only displayed.

    if (!ready) {
      return;
    }


    for (
      let i = 0;
      i < data.length;
      i++
    ) {

      rxBuffer.push(
        data.at(i)
      );
    }


    processRxBuffer();
  }
);


// ============================================================
// VIRTUAL POWER
// ============================================================

if (vcPower) {

  vcPower.on(
    "change",
    function(ev) {

      if (!ready) {
        return;
      }


      let value =
        eventValue(ev);


      print(
        "VC POWER EVENT = " +
        value
      );


      if (
        value !== true &&
        value !== false
      ) {

        return;
      }


      if (
        value === lastPower
      ) {

        print(
          "VC POWER SYNC - NO TX"
        );

        return;
      }


      if (value) {

        sendCommand(
          CMD_POWER,
          48,
          "POWER ON"
        );

      } else {

        sendCommand(
          CMD_POWER,
          49,
          "POWER OFF"
        );
      }


      lastPower =
        value;
    }
  );
}


// ============================================================
// VIRTUAL TARGET
// ============================================================

if (vcTarget) {

  vcTarget.on(
    "change",
    function(ev) {

      if (!ready) {
        return;
      }


      let raw =
        eventValue(ev);


      print("");
      print("---------------------------------------");


      print(
        "TARGET VC EVENT RAW = " +
        raw
      );


      if (
        raw === null
      ) {

        print(
          "TARGET EVENT HAS NO VALUE"
        );

        print(
          "---------------------------------------"
        );

        return;
      }


      let temp =
        Number(raw);


      if (
        isNaN(temp)
      ) {

        print(
          "TARGET EVENT NaN - BLOCKED"
        );

        print(
          "---------------------------------------"
        );

        return;
      }


      temp =
        Math.round(temp);


      if (temp < 16) {
        temp = 16;
      }


      if (temp > 30) {
        temp = 30;
      }


      print(
        "TARGET VC = " +
        temp +
        " C"
      );


      if (
        lastTarget !== null &&
        temp === lastTarget
      ) {

        print(
          "TARGET SYNC - NO TX"
        );

        print(
          "---------------------------------------"
        );

        return;
      }


      print(
        "USER TARGET CHANGE -> " +
        temp +
        " C"
      );


      pendingVerify =
        temp;


      let ok =
        sendCommand(
          CMD_TARGET,
          temp,
          "TARGET " +
          temp +
          " C"
        );


      if (ok) {

        print(
          "TARGET TX OK - VERIFY WILL FOLLOW"
        );
      }


      print(
        "---------------------------------------"
      );
    }
  );
}


// ============================================================
// VIRTUAL MODE - V7.9-review
//
// IMPORTANT:
//
// If Toshiba is already ON:
//     MODE command only.
//
// If Toshiba is OFF / state unknown:
//     POWER ON
//     wait 800 ms
//     MODE command.
//
// Readback B0 verifies the actual mode.
//
// ============================================================

if (vcMode) {

  vcMode.on(
    "change",
    function(ev) {

      if (!ready) {
        return;
      }


      let value =
        eventValue(ev);


      if (
        value === null ||
        value === undefined
      ) {

        return;
      }


      value =
        String(value);


      print("");
      print("########################################");
      print("# V7.9-review MODE COMMAND");

      print(
        "# MODE = " +
        value
      );

      print(
        "# POWER STATE = " +
        lastPower
      );


      if (
        value === lastMode
      ) {

        print(
          "# MODE SYNC - NO TX"
        );

        print(
          "########################################"
        );

        return;
      }


      let mode =
        modeValue(value);


      if (mode === null) {

        print(
          "# UNKNOWN MODE - BLOCKED"
        );

        print(
          "########################################"
        );

        return;
      }


      // ======================================================
      // ALREADY ON
      // ======================================================

      if (lastPower === true) {

        sendModeOnly(value);

        print(
          "########################################"
        );

        return;
      }


      // ======================================================
      // OFF / UNKNOWN
      // ======================================================

      print(
        "# POWER NOT ON -> POWER ON FIRST"
      );


      let powerOk =
        sendCommand(
          CMD_POWER,
          48,
          "POWER ON"
        );


      if (!powerOk) {

        print(
          "# POWER TX FAILED"
        );

        print(
          "########################################"
        );

        return;
      }


      lastPower =
        true;


      Timer.set(
        800,
        false,
        function() {

          print(
            "# DELAY COMPLETE -> SEND MODE"
          );


          sendModeOnly(
            value
          );
        }
      );


      print(
        "########################################"
      );
    }
  );
}
// ============================================================
// VIRTUAL FAN
// ============================================================

if (vcFan) {

  vcFan.on(
    "change",
    function(ev) {

      if (!ready) {
        return;
      }


      let value =
        eventValue(ev);


      if (
        value === null ||
        value === undefined
      ) {

        return;
      }


      value =
        String(value);


      print("");
      print("---------------------------------------");

      print(
        "FAN VC = " +
        value
      );


      if (
        value === lastFan
      ) {

        print(
          "FAN SYNC - NO TX"
        );

        print(
          "---------------------------------------"
        );

        return;
      }


      let fanValue =
        null;


      if (value === "AUTO") {

        fanValue =
          65;

      } else if (
        value === "QUIET"
      ) {

        fanValue =
          49;

      } else if (
        value === "LOW"
      ) {

        fanValue =
          50;

      } else if (
        value === "MEDIUM"
      ) {

        fanValue =
          52;

      } else if (
        value === "HIGH"
      ) {

        fanValue =
          54;
      }


      if (fanValue === null) {

        print(
          "UNKNOWN FAN VALUE"
        );

        print(
          "---------------------------------------"
        );

        return;
      }


      sendCommand(
        CMD_FAN,
        fanValue,
        "FAN " + value
      );


      lastFan =
        value;


      print(
        "---------------------------------------"
      );
    }
  );
}


// ============================================================
// HANDSHAKE PACKETS
// ============================================================

let handshake = [

  "\x02\xFF\xFF\x00\x00\x00\x00\x02",

  "\x02\xFF\xFF\x01\x00\x00\x01\x02\xFE",

  "\x02\x00\x00\x00\x00\x00\x02\x02\x02\xFA",

  "\x02\x00\x01\x81\x01\x00\x02\x00\x00\x7B",

  "\x02\x00\x01\x02\x00\x00\x02\x00\x00\xFE",

  "\x02\x00\x02\x00\x00\x00\x00\xFE"
];


let handshake2 = [

  "\x02\x00\x02\x01\x00\x00\x02\x00\x00\xFB",

  "\x02\x00\x02\x02\x00\x00\x02\x00\x00\xFA"
];


// ============================================================
// HANDSHAKE STATE
// ============================================================

let hsStep =
  0;


function sendHandshakeStep() {

  if (
    hsStep >=
    handshake.length
  ) {

    print("");
    print(
      "FIRST HANDSHAKE BLOCK COMPLETE"
    );


    Timer.set(
      2000,
      false,
      function() {

        print("");
        print(
          "TX HS7: " +
          dump(handshake2[0])
        );


        uart.send(
          handshake2[0]
        );


        Timer.set(
          500,
          false,
          function() {

            print("");
            print(
              "TX HS8: " +
              dump(handshake2[1])
            );


            uart.send(
              handshake2[1]
            );


            Timer.set(
              1500,
              false,
              function() {

                ready =
                  true;


                print("");
                print("########################################");
                print("# TOSHIBA V7.9-review READY");
                print("# UART 9600 8E1");
                print("# TX = IO1");
                print("# RX = IO2");
                print("# FRAME LENGTH FIX = YES");
                print("# D8 ENERGY        = YES");
                print("# POWER ESTIMATE   = YES");
                print("# MODE FIX          = YES");
                print("# MODE VERIFY       = YES");
                print("# MQTT TELEMETRY    = " + (MQTT_ENABLED ? "ENABLED" : "DISABLED"));
                print("########################################");


                mqttPublish(
                  "status",
                  "online"
                );


                startMainLoop();
              }
            );
          }
        );
      }
    );


    return;
  }


  print("");
  print(
    "TX HS" +
    (hsStep + 1) +
    ": " +
    dump(
      handshake[hsStep]
    )
  );


  uart.send(
    handshake[hsStep]
  );


  hsStep++;


  Timer.set(
    500,
    false,
    sendHandshakeStep
  );
}


// ============================================================
// MAIN LOOP
//
// One chained timer only.
// Avoids "Too many running timers".
//
// ============================================================

let loopStep =
  0;


function mainLoopStep() {

  if (!ready) {
    return;
  }


  // ==========================================================
  // STEP 0 - POWER
  // ==========================================================

  if (loopStep === 0) {

    requestData(
      CMD_POWER,
      "POWER"
    );
  }


  // ==========================================================
  // STEP 1 - MODE
  // ==========================================================

  else if (
    loopStep === 1
  ) {

    requestData(
      CMD_MODE,
      "MODE"
    );
  }


  // ==========================================================
  // STEP 2 - TARGET
  // ==========================================================

  else if (
    loopStep === 2
  ) {

    requestData(
      CMD_TARGET,
      "TARGET"
    );
  }


  // ==========================================================
  // STEP 3 - FAN
  // ==========================================================

  else if (
    loopStep === 3
  ) {

    requestData(
      CMD_FAN,
      "FAN"
    );
  }


  // ==========================================================
  // STEP 4 - ROOM
  // ==========================================================

  else if (
    loopStep === 4
  ) {

    requestData(
      CMD_ROOM,
      "ROOM"
    );
  }


  // ==========================================================
  // STEP 5 - OUTDOOR
  // ==========================================================

  else if (
    loopStep === 5
  ) {

    requestData(
      CMD_OUTDOOR,
      "OUTDOOR"
    );
  }


  // ==========================================================
  // STEP 6 - IDU E4
  // ==========================================================

  else if (
    loopStep === 6
  ) {

    requestData(
      CMD_IDU,
      "IDU E4"
    );
  }


  // ==========================================================
  // STEP 7 - ODU E5
  // ==========================================================

  else if (
    loopStep === 7
  ) {

    requestData(
      CMD_ODU,
      "ODU E5"
    );
  }


  // ==========================================================
  // STEPS 8...16
  //
  // Idle / normal receive time.
  // Toshiba broadcasts can arrive here.
  //
  // ==========================================================


  // ==========================================================
  // STEP 17
  //
  // Priority:
  // 1. Mode verify
  // 2. Target verify
  // 3. Normal room request
  //
  // ==========================================================

  else if (
    loopStep === 17
  ) {

    if (
      pendingModeVerify !== null
    ) {

      print("");
      print(
        "REQUEST MODE VERIFY"
      );


      requestData(
        CMD_MODE,
        "MODE VERIFY"
      );

    } else if (
      pendingVerify !== 0
    ) {

      print("");
      print(
        "REQUEST TARGET VERIFY"
      );


      requestData(
        CMD_TARGET,
        "TARGET VERIFY"
      );

    } else {

      requestData(
        CMD_ROOM,
        "ROOM"
      );
    }
  }


  // ==========================================================
  // STEP 18 - OUTDOOR
  // ==========================================================

  else if (
    loopStep === 18
  ) {

    requestData(
      CMD_OUTDOOR,
      "OUTDOOR"
    );
  }


  // ==========================================================
  // STEP 19 - IDU
  // ==========================================================

  else if (
    loopStep === 19
  ) {

    requestData(
      CMD_IDU,
      "IDU E4"
    );
  }


  // ==========================================================
  // STEP 20 - ODU
  // ==========================================================

  else if (
    loopStep === 20
  ) {

    requestData(
      CMD_ODU,
      "ODU E5"
    );
  }


  // ==========================================================
  // STEP 21 - ENERGY DAILY
  //
  // Whole loop ~60 seconds.
  // This gives the D8 delta power estimate.
  //
  // ==========================================================

  else if (
    loopStep === 21
  ) {

    requestData(
      CMD_ENERGY,
      "ENERGY DAILY D8"
    );
  }


  // ==========================================================
  // NEXT STEP
  // ==========================================================

  loopStep++;


  if (
    loopStep > 21
  ) {

    loopStep =
      0;
  }


  // ~22 x 2750 ms = 60.5 s

  Timer.set(
    2750,
    false,
    mainLoopStep
  );
}


// ============================================================
// START MAIN LOOP
// ============================================================

function startMainLoop() {

  loopStep =
    0;


  print("");
  print(
    "START MAIN LOOP"
  );


  Timer.set(
    500,
    false,
    mainLoopStep
  );
}


// ============================================================
// BOOT
// ============================================================

print("");
print("########################################");
print("# TOSHIBA PILL V7.9-review");
print("#");
print("# IO1 = TX");
print("# IO2 = RX");
print("# UART = 9600 8E1");
print("#");
print("# STREAM PARSER     = YES");
print("# FRAME LENGTH      = BYTE6 + 8");
print("# D8 ENERGY         = YES");
print("# POWER ESTIMATE    = YES");
print("# TARGET VERIFY     = YES");
print("# MODE FIX          = YES");
print("# MODE VERIFY       = YES");
print("# MQTT TELEMETRY    = " + (MQTT_ENABLED ? "ENABLED" : "DISABLED"));
print("#");
print("# MQTT BASE:");
print("# " + MQTT_BASE + "/");
print("########################################");


Timer.set(
  1000,
  false,
  function() {

    print("");
    print(
      "START HANDSHAKE"
    );


    sendHandshakeStep();
  }
);

