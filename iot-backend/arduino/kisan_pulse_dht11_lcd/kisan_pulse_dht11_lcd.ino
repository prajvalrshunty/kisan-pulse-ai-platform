/*
 * Kisan Pulse AI — Arduino Uno + DHT11 + 16x2 I2C LCD Firmware
 *
 * Hardware Connections:
 * - DHT11 DATA -> Digital Pin 2 (with 10k pull-up resistor if bare sensor)
 * - I2C LCD (16x2, address 0x27 or 0x3F) -> SDA (A4), SCL (A5), VCC (5V), GND
 *   (If using a parallel 16x2 LCD without I2C backpack, replace LiquidCrystal_I2C
 *    with LiquidCrystal lcd(12, 11, 5, 4, 3, 2) and move DHTPIN to pin 7.)
 *
 * Serial Protocol (9600 baud):
 * - Outgoing (every 2s): "<temp>,<hum>\n" e.g. "29.5,55.0\n"
 * - Incoming from Python Flask backend:
 *     "LIMITS:<crop>,<temp_min>,<temp_max>,<hum_min>,<hum_max>\n"
 *     e.g. "LIMITS:Tomato,13.0,21.0,85.0,90.0\n"
 */

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

#define DHTPIN 2
#define DHTTYPE DHT11

// Change 0x27 to 0x3F if your I2C LCD uses address 0x3F
LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT dht(DHTPIN, DHTTYPE);

// Active crop & threshold limits (synchronized from Kisan Pulse AI website)
String activeCrop = "Tomato";
float tempMin = 13.0;
float tempMax = 21.0;
float humMin = 85.0;
float humMax = 90.0;

float currentTemp = NAN;
float currentHum = NAN;

unsigned long lastSensorReadMs = 0;
unsigned long lastLcdToggleMs = 0;
bool showLimitsPage = false;

String serialBuffer = "";

void parseLimitCommand(String cmd) {
  cmd.trim();
  if (cmd.startsWith("LIMITS:")) {
    cmd = cmd.substring(7);
  }

  // Expected: crop,temp_min,temp_max,hum_min,hum_max
  int idx1 = cmd.indexOf(',');
  int idx2 = cmd.indexOf(',', idx1 + 1);
  int idx3 = cmd.indexOf(',', idx2 + 1);
  int idx4 = cmd.indexOf(',', idx3 + 1);

  if (idx1 > 0 && idx2 > idx1 && idx3 > idx2 && idx4 > idx3) {
    String newCrop = cmd.substring(0, idx1);
    float newTMin = cmd.substring(idx1 + 1, idx2).toFloat();
    float newTMax = cmd.substring(idx2 + 1, idx3).toFloat();
    float newHMin = cmd.substring(idx3 + 1, idx4).toFloat();
    float newHMax = cmd.substring(idx4 + 1).toFloat();

    if (newTMin < newTMax && newHMin < newHMax) {
      activeCrop = newCrop;
      tempMin = newTMin;
      tempMax = newTMax;
      humMin = newHMin;
      humMax = newHMax;

      Serial.println("ACK:LIMITS_UPDATED");
      updateLcdDisplay();
    } else {
      Serial.println("ERR:INVALID_LIMIT_RANGE");
    }
  }
}

void updateLcdDisplay() {
  lcd.clear();

  if (!showLimitsPage) {
    // Page 1: Live Temp & Humidity + Crop & Storage Status
    lcd.setCursor(0, 0);
    if (isnan(currentTemp) || isnan(currentHum)) {
      lcd.print("DHT11 Reading...");
    } else {
      lcd.print("T:");
      lcd.print(currentTemp, 1);
      lcd.print("C H:");
      lcd.print(currentHum, 0);
      lcd.print("%");
    }

    lcd.setCursor(0, 1);
    bool alert = !isnan(currentTemp) && !isnan(currentHum) &&
                 (currentTemp < tempMin || currentTemp > tempMax ||
                  currentHum < humMin || currentHum > humMax);

    String cropShort = activeCrop.substring(0, 9);
    lcd.print(cropShort);
    lcd.print(alert ? " RISK!" : " OK");
  } else {
    // Page 2: Synchronized Min/Max Temperature and Humidity Limits
    lcd.setCursor(0, 0);
    lcd.print("T:");
    lcd.print(tempMin, 0);
    lcd.print("-");
    lcd.print(tempMax, 0);
    lcd.print("C ");
    lcd.print(activeCrop.substring(0, 6));

    lcd.setCursor(0, 1);
    lcd.print("H:");
    lcd.print(humMin, 0);
    lcd.print("-");
    lcd.print(humMax, 0);
    lcd.print("% LIMITS");
  }
}

void setup() {
  Serial.begin(9600);
  dht.begin();
  lcd.init();
  lcd.backlight();

  lcd.setCursor(0, 0);
  lcd.print("Kisan Pulse AI");
  lcd.setCursor(0, 1);
  lcd.print("IoT Initializing");
  delay(1500);

  Serial.println("READY");
}

void loop() {
  // 1. Listen for threshold updates from Python Flask backend
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      parseLimitCommand(serialBuffer);
      serialBuffer = "";
    } else if (c != '\r') {
      serialBuffer += c;
    }
  }

  unsigned long now = millis();

  // 2. Read DHT11 & transmit CSV every 2 seconds
  if (now - lastSensorReadMs >= 2000) {
    lastSensorReadMs = now;

    float h = dht.readHumidity();
    float t = dht.readTemperature();

    if (!isnan(h) && !isnan(t)) {
      currentTemp = t;
      currentHum = h;

      // Exact required serial format: temperature,humidity
      Serial.print(currentTemp, 1);
      Serial.print(",");
      Serial.println(currentHum, 1);
    } else {
      Serial.println("ERR:DHT11_READ_FAILED");
    }

    updateLcdDisplay();
  }

  // 3. Alternate LCD display page every 2.5 seconds so live values + all 4 limits are visible
  if (now - lastLcdToggleMs >= 2500) {
    lastLcdToggleMs = now;
    showLimitsPage = !showLimitsPage;
    updateLcdDisplay();
  }
}
