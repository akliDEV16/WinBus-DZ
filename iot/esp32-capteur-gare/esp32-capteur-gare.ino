/*
 * ============================================================
 *  WinBus DZ — Capteur de passage en gare (ESP32 + lecteur RFID RC522)
 * ============================================================
 * Chaque bus porte un badge RFID collé près de la porte avant.
 * Quand le bus s'arrête en gare, le lecteur lit le badge et le capteur
 * envoie la ligne du bus au serveur WinBus DZ, qui calcule le retard réel
 * (heure réelle − heure prévue) et corrige les temps d'arrivée de toute la ligne.
 *
 * Matériel : ESP32 DevKit + module RC522 (SPI) + alimentation 5 V.
 * Câblage RC522 → ESP32 : SDA=5, SCK=18, MOSI=23, MISO=19, RST=22, 3.3V, GND.
 * Bibliothèques : MFRC522 (miguelbalboa), WiFi et HTTPClient (incluses dans le core ESP32).
 */
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <SPI.h>
#include <MFRC522.h>

// ---- À configurer ----
const char* WIFI_SSID = "VOTRE_WIFI";
const char* WIFI_PASS = "VOTRE_MOT_DE_PASSE";
const char* SERVER = "https://winbus-dz.vercel.app/api/capteurs/passage";
const char* SENSOR_TOKEN = "wbs_COLLEZ_ICI_LE_JETON_DONNE_PAR_L_ADMIN";

// Badge RFID (UID) → ligne du bus
struct BusTag { const char* uid; const char* lineId; };
BusTag BUS_TAGS[] = {
  { "04A1B2C3", "u" },
  { "04D4E5F6", "l1" },
  { "0477889A", "l4" },
};

#define SS_PIN 5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);
String lastUid = "";
unsigned long lastRead = 0;

String uidToString(MFRC522::Uid* uid) {
  String s = "";
  for (byte i = 0; i < uid->size; i++) {
    if (uid->uidByte[i] < 0x10) s += "0";
    s += String(uid->uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

const char* lineFor(const String& uid) {
  for (auto& t : BUS_TAGS) if (uid == t.uid) return t.lineId;
  return nullptr;
}

void sendPassage(const char* lineId, const String& uid) {
  if (WiFi.status() != WL_CONNECTED) return;
  WiFiClientSecure client;
  client.setInsecure();  // à remplacer par le certificat du serveur en production
  HTTPClient http;
  http.begin(client, SERVER);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + SENSOR_TOKEN);
  String body = String("{\"lineId\":\"") + lineId + "\",\"tag\":\"" + uid + "\"}";
  int code = http.POST(body);
  Serial.printf("Passage ligne %s (badge %s) -> HTTP %d\n", lineId, uid.c_str(), code);
  http.end();
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi connecté, capteur prêt.");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = uidToString(&rfid.uid);
  // Un même bus n'est compté qu'une fois toutes les 2 minutes
  if (uid != lastUid || millis() - lastRead > 120000) {
    const char* lineId = lineFor(uid);
    if (lineId) sendPassage(lineId, uid);
    else Serial.printf("Badge inconnu : %s\n", uid.c_str());
    lastUid = uid;
    lastRead = millis();
  }
  rfid.PICC_HaltA();
}
