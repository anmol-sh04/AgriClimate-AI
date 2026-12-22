/*
 * AgriClimate AI — Optional ESP32 Capacitive Soil Moisture + Relay Pump Controller
 * Includes dry-run ADC sanity guard, manual override button, and max watering duration shutoff.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const char* BACKEND_URL = "http://192.168.1.100:5000/api/iot/telemetry";
const char* IOT_KEY = "agriclimate-esp32-dev-key";
const char* DEVICE_ID = "ESP32-AGRI-01";

const int SOIL_ADC_PIN = 34;
const int RELAY_PUMP_PIN = 26;
const int MANUAL_STOP_PIN = 27;

// Calibrated for Loamy soil at 15 cm root-zone depth
const int DRY_ADC = 3200;
const int WET_ADC = 1300;
const unsigned long MAX_WATERING_MS = 120UL * 60UL * 1000UL; // 120 min safety cap

bool pumpRunning = false;
unsigned long pumpStartedAt = 0;
unsigned long pumpTargetMs = 0;

void stopPump(const char* reason) {
  digitalWrite(RELAY_PUMP_PIN, LOW);
  pumpRunning = false;
  pumpTargetMs = 0;
  Serial.printf("[SAFETY] Pump stopped: %s\n", reason);
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(MANUAL_STOP_PIN, INPUT_PULLUP);
  digitalWrite(RELAY_PUMP_PIN, LOW);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n[WiFi] Connected");
}

void loop() {
  // 1. Hardware manual override stop button
  if (digitalRead(MANUAL_STOP_PIN) == LOW && pumpRunning) {
    stopPump("Hardware manual override stop button pressed");
  }

  // 2. Max watering duration fail-safe
  if (pumpRunning && (millis() - pumpStartedAt >= min(pumpTargetMs, MAX_WATERING_MS))) {
    stopPump("Target or max-safe duration reached");
  }

  int rawAdc = analogRead(SOIL_ADC_PIN);
  // Sensor sanity / disconnected probe guard
  if (rawAdc < 200 || rawAdc > 4050) {
    if (pumpRunning) stopPump("Dry-run / disconnected probe fault");
  }

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(BACKEND_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-iot-key", IOT_KEY);

    StaticJsonDocument<256> payload;
    payload["deviceId"] = DEVICE_ID;
    payload["rawAdcValue"] = rawAdc;
    payload["soilTempC"] = 25.4;

    String jsonStr;
    serializeJson(payload, jsonStr);
    int code = http.POST(jsonStr);

    if (code > 0) {
      String resp = http.getString();
      StaticJsonDocument<512> doc;
      if (deserializeJson(doc, resp) == DeserializationError::Ok) {
        const char* cmd = doc["deviceCommand"]["command"] | "NOOP";
        if (strncmp(cmd, "PUMP_ON:", 8) == 0) {
          int mins = atoi(cmd + 8);
          if (mins > 0 && mins <= 120) {
            digitalWrite(RELAY_PUMP_PIN, HIGH);
            pumpRunning = true;
            pumpStartedAt = millis();
            pumpTargetMs = (unsigned long)mins * 60UL * 1000UL;
            Serial.printf("[PUMP] Started for %d min\n", mins);
          }
        } else if (strcmp(cmd, "PUMP_OFF") == 0) {
          stopPump("Remote stop command");
        }
      }
    }
    http.end();
  }

  delay(30000); // Report every 30s in demo mode
}
