"""
Kisan Pulse AI — Live Arduino Hardware & Cold-Storage IoT Bridge (Flask + PySerial + Telegram)

Reads live `temperature,humidity` lines from Arduino Uno (DHT11) over USB Serial (default COM4 @ 9600),
pushes crop storage threshold updates back to the Arduino LCD, evaluates spoilage risk,
and sends deduplicated Telegram alerts on new threshold breaches.
"""

from __future__ import annotations

import html
import logging
import math
import os
import threading
import time
from datetime import datetime
from typing import Any

import requests
import serial
import serial.tools.list_ports
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("kisan-pulse-iot")

SERIAL_PORT = os.getenv("SERIAL_PORT", "AUTO").strip()
BAUD_RATE = int(os.getenv("BAUD_RATE", "9600"))
SERIAL_STALE_TIMEOUT_SEC = float(os.getenv("SERIAL_STALE_TIMEOUT_SEC", "8.0"))
FLASK_HOST = os.getenv("FLASK_HOST", "0.0.0.0")
FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "").strip()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})


@app.after_request
def add_pna_headers(response):
    """Allow HTTPS Vercel frontend to reach local http://localhost:5000 via Chrome Private Network Access."""
    response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response

state_lock = threading.Lock()
serial_write_lock = threading.Lock()
serial_conn: serial.Serial | None = None

state: dict[str, Any] = {
    "temp": None,
    "hum": None,
    "crop": "Tomato",
    "temp_min": 10.0,
    "temp_max": 13.0,
    "hum_min": 85.0,
    "hum_max": 90.0,
    "spoil_risk": False,
    "status": "HARDWARE OFFLINE",
    "last_updated": "Waiting for Arduino on " + SERIAL_PORT,
    "hw_online": False,
    "alert_sent": False,
    "sync_lcd": False,
    "breach_reasons": [],
    "serial_port": SERIAL_PORT,
    "baud_rate": BAUD_RATE,
}

last_valid_reading_monotonic: float = 0.0
alert_active: bool = False
last_alert_signature: tuple[Any, ...] | None = None
last_alert_monotonic: float = 0.0


def evaluate_storage_locked() -> tuple[bool, str, list[str]]:
    """Evaluate storage condition against current thresholds while holding state_lock."""
    if not state["hw_online"] or state["temp"] is None or state["hum"] is None:
        return False, "HARDWARE OFFLINE", []

    temp = float(state["temp"])
    hum = float(state["hum"])
    t_min = float(state["temp_min"])
    t_max = float(state["temp_max"])
    h_min = float(state["hum_min"])
    h_max = float(state["hum_max"])

    breaches: list[str] = []
    if temp < t_min:
        breaches.append(f"Temperature {temp:.1f}°C below min {t_min:.1f}°C")
    elif temp > t_max:
        breaches.append(f"Temperature {temp:.1f}°C exceeds max {t_max:.1f}°C")

    if hum < h_min:
        breaches.append(f"Humidity {hum:.1f}% below min {h_min:.1f}%")
    elif hum > h_max:
        breaches.append(f"Humidity {hum:.1f}% exceeds max {h_max:.1f}%")

    if breaches:
        return True, "CRITICAL / SPOILAGE RISK", breaches

    # Warning buffer: within 1.5°C of temp bounds or 4% of humidity bounds
    temp_span = max(0.5, t_max - t_min)
    hum_span = max(2.0, h_max - h_min)
    t_buf = min(1.5, temp_span * 0.15)
    h_buf = min(4.0, hum_span * 0.15)

    warnings: list[str] = []
    if temp - t_min <= t_buf or t_max - temp <= t_buf:
        warnings.append(f"Temperature {temp:.1f}°C nearing limit ({t_min:.1f}–{t_max:.1f}°C)")
    if hum - h_min <= h_buf or h_max - hum <= h_buf:
        warnings.append(f"Humidity {hum:.1f}% nearing limit ({h_min:.1f}–{h_max:.1f}%)")

    if warnings:
        return False, "WARNING", warnings

    return False, "OPTIMAL", []


def send_telegram_alert(
    crop: str,
    temp: float,
    hum: float,
    t_min: float,
    t_max: float,
    h_min: float,
    h_max: float,
    breaches: list[str],
) -> bool:
    """Send one Telegram alert message when a new threshold breach occurs."""
    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID:
        logger.info("Telegram credentials not configured; skipping Telegram notification.")
        return False

    breach_text = "\n".join(f"• {html.escape(b)}" for b in breaches)
    message = (
        "🚨 <b>KISAN PULSE AI — STORAGE THRESHOLD ALERT</b>\n\n"
        f"<b>Selected Crop:</b> {html.escape(crop)}\n"
        f"<b>Current Temperature:</b> {temp:.1f} °C (Allowed: {t_min:.1f}–{t_max:.1f} °C)\n"
        f"<b>Current Humidity:</b> {hum:.1f} % (Allowed: {h_min:.1f}–{h_max:.1f} %)\n\n"
        f"<b>Crossed Threshold(s):</b>\n{breach_text}\n\n"
        "👉 <b>Recommendation:</b> Inspect the storage unit immediately and adjust cooling/ventilation to prevent post-harvest spoilage."
    )

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    try:
        resp = requests.post(
            url,
            json={
                "chat_id": TELEGRAM_CHAT_ID,
                "text": message,
                "parse_mode": "HTML",
            },
            timeout=6,
        )
        if resp.ok:
            logger.info("Telegram breach alert sent for %s.", crop)
            return True
        logger.warning("Telegram API returned %s: %s", resp.status_code, resp.text[:200])
        return False
    except requests.RequestException as exc:
        logger.warning("Telegram alert request failed: %s", exc)
        return False


def send_thresholds_to_arduino(
    crop: str,
    t_min: float,
    t_max: float,
    h_min: float,
    h_max: float,
) -> bool:
    """Write updated crop & thresholds over serial so the Arduino LCD updates."""
    clean_crop = "".join(ch for ch in crop if ch.isalnum() or ch in (" ", "-", "_")).strip()[:16] or "Custom"
    frame = f"LIMITS:{clean_crop},{t_min:.1f},{t_max:.1f},{h_min:.1f},{h_max:.1f}\n"

    with serial_write_lock:
        if serial_conn is None or not serial_conn.is_open:
            return False
        try:
            serial_conn.write(frame.encode("utf-8"))
            serial_conn.flush()
            logger.info("Synced LCD frame to %s: %s", SERIAL_PORT, frame.strip())
            return True
        except (serial.SerialException, OSError) as exc:
            logger.warning("Failed to write thresholds to Arduino (%s): %s", SERIAL_PORT, exc)
            return False


def parse_sensor_line(raw_line: str) -> tuple[float, float] | None:
    """Parse `temp,humidity` line from Arduino DHT11 output."""
    line = raw_line.strip()
    if not line or line.startswith(("ACK:", "ERR:", "READY", "#")):
        return None
    parts = [p.strip() for p in line.split(",")]
    if len(parts) != 2:
        return None
    try:
        temp = float(parts[0])
        hum = float(parts[1])
    except ValueError:
        return None

    if not (math.isfinite(temp) and math.isfinite(hum)):
        return None
    if not (-20.0 <= temp <= 80.0 and 0.0 <= hum <= 100.0):
        return None
    return round(temp, 2), round(hum, 2)


def find_arduino_port() -> str | None:
    """Resolve the active USB Arduino serial port (skipping Windows Bluetooth virtual COM ports)."""
    ports = list(serial.tools.list_ports.comports())
    usb_ports = [
        p
        for p in ports
        if "bluetooth" not in (p.description or "").lower()
        and (
            "usb" in (p.description or "").lower()
            or "arduino" in (p.description or "").lower()
            or "ch340" in (p.description or "").lower()
            or "cp210" in (p.description or "").lower()
            or "ftdi" in (p.description or "").lower()
            or "acm" in (p.device or "").lower()
            or "usbserial" in (p.device or "").lower()
        )
    ]

    if SERIAL_PORT and SERIAL_PORT.upper() != "AUTO":
        for p in ports:
            if p.device.upper() == SERIAL_PORT.upper() and "bluetooth" not in (p.description or "").lower():
                return p.device
        # Fallback to detected USB serial port if configured port isn't present or is Bluetooth
        if usb_ports:
            logger.info(
                "Configured port %s unavailable or Bluetooth; auto-detected Arduino on %s (%s).",
                SERIAL_PORT,
                usb_ports[0].device,
                usb_ports[0].description,
            )
            return usb_ports[0].device
        return None

    if usb_ports:
        return usb_ports[0].device
    return None


def mark_hardware_offline(reason: str) -> None:
    """Clear live sensor values and mark hardware offline immediately."""
    global alert_active
    with state_lock:
        state["hw_online"] = False
        state["temp"] = None
        state["hum"] = None
        state["spoil_risk"] = False
        state["status"] = "HARDWARE OFFLINE"
        state["sync_lcd"] = False
        state["breach_reasons"] = []
        state["last_updated"] = reason
        alert_active = False


def serial_worker() -> None:
    """Continuously manage USB serial connection, read DHT11 telemetry, and sync LCD."""
    global serial_conn, last_valid_reading_monotonic, alert_active

    active_port = SERIAL_PORT

    while True:
        # 1. Ensure serial port is open
        if serial_conn is None or not serial_conn.is_open:
            resolved_port = find_arduino_port()
            if not resolved_port:
                mark_hardware_offline("Waiting for Arduino USB connection (no USB serial port found)")
                time.sleep(2.0)
                continue

            active_port = resolved_port
            try:
                conn = serial.Serial(active_port, BAUD_RATE, timeout=1.5)
                time.sleep(2.0)  # Wait for Arduino Uno auto-reset on serial open
                with serial_write_lock:
                    serial_conn = conn
                last_valid_reading_monotonic = time.monotonic()
                logger.info("Connected to Arduino on %s @ %d baud.", active_port, BAUD_RATE)

                with state_lock:
                    state["serial_port"] = active_port
                    crop = str(state["crop"])
                    t_min = float(state["temp_min"])
                    t_max = float(state["temp_max"])
                    h_min = float(state["hum_min"])
                    h_max = float(state["hum_max"])
                synced = send_thresholds_to_arduino(crop, t_min, t_max, h_min, h_max)
                with state_lock:
                    state["sync_lcd"] = synced
            except (serial.SerialException, OSError) as exc:
                mark_hardware_offline(f"Serial Offline ({active_port}): {exc}")
                time.sleep(2.0)
                continue

        # 2. Read incoming serial lines
        try:
            raw_bytes = serial_conn.readline()
        except (serial.SerialException, OSError) as exc:
            logger.warning("Arduino serial disconnected (%s): %s", active_port, exc)
            with serial_write_lock:
                try:
                    if serial_conn:
                        serial_conn.close()
                except OSError:
                    pass
                serial_conn = None
            mark_hardware_offline(f"Serial Disconnected ({active_port})")
            time.sleep(1.5)
            continue

        if raw_bytes:
            line = raw_bytes.decode("utf-8", errors="ignore").strip()
            parsed = parse_sensor_line(line)
            if parsed is not None:
                temp, hum = parsed
                last_valid_reading_monotonic = time.monotonic()

                telegram_payload: tuple[str, float, float, float, float, float, float, list[str]] | None = None

                with state_lock:
                    state["serial_port"] = active_port
                    state["temp"] = temp
                    state["hum"] = hum
                    state["hw_online"] = True
                    state["last_updated"] = datetime.now().strftime("%I:%M:%S %p").lstrip("0")

                    spoil_risk, status_label, reasons = evaluate_storage_locked()
                    state["spoil_risk"] = spoil_risk
                    state["status"] = status_label
                    state["breach_reasons"] = reasons

                    if spoil_risk and not alert_active:
                        alert_active = True
                        telegram_payload = (
                            str(state["crop"]),
                            temp,
                            hum,
                            float(state["temp_min"]),
                            float(state["temp_max"]),
                            float(state["hum_min"]),
                            float(state["hum_max"]),
                            list(reasons),
                        )
                    elif not spoil_risk and status_label == "OPTIMAL" and alert_active:
                        alert_active = False
                        state["alert_sent"] = False

                if telegram_payload is not None:
                    sent = send_telegram_alert(*telegram_payload)
                    with state_lock:
                        state["alert_sent"] = sent

        # 3. Check stale sensor timeout (e.g. USB unplugged silently or DHT11 unresponsive)
        if last_valid_reading_monotonic > 0 and (
            time.monotonic() - last_valid_reading_monotonic > SERIAL_STALE_TIMEOUT_SEC
        ):
            with state_lock:
                was_online = bool(state["hw_online"])
            if was_online:
                logger.warning("No sensor reading received for > %.1fs; marking offline.", SERIAL_STALE_TIMEOUT_SEC)
                mark_hardware_offline(f"No sensor data from {active_port} (timeout)")
                with serial_write_lock:
                    try:
                        if serial_conn:
                            serial_conn.close()
                    except OSError:
                        pass
                    serial_conn = None


@app.get("/api/health")
def get_health():
    with state_lock:
        return jsonify(
            {
                "ok": True,
                "hw_online": state["hw_online"],
                "serial_port": SERIAL_PORT,
                "baud_rate": BAUD_RATE,
                "status": state["status"],
            }
        )


@app.get("/api/sensors")
def get_sensors():
    with state_lock:
        return jsonify(dict(state))


@app.post("/api/thresholds")
def post_thresholds():
    global alert_active, last_alert_signature, last_alert_monotonic
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({"ok": False, "error": "JSON request body is required"}), 400

    crop = str(body.get("crop", "")).strip()
    if not crop:
        return jsonify({"ok": False, "error": "Crop name is required"}), 400

    try:
        t_min = float(body["temp_min"])
        t_max = float(body["temp_max"])
        h_min = float(body["hum_min"])
        h_max = float(body["hum_max"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"ok": False, "error": "temp_min, temp_max, hum_min, and hum_max must be valid numbers"}), 400

    if not all(math.isfinite(v) for v in (t_min, t_max, h_min, h_max)):
        return jsonify({"ok": False, "error": "Threshold values must be finite numbers"}), 400
    if t_min >= t_max:
        return jsonify({"ok": False, "error": "Minimum temperature must be lower than maximum temperature"}), 400
    if h_min >= h_max:
        return jsonify({"ok": False, "error": "Minimum humidity must be lower than maximum humidity"}), 400
    if h_min < 0 or h_max > 100:
        return jsonify({"ok": False, "error": "Humidity thresholds must be between 0% and 100%"}), 400

    synced = send_thresholds_to_arduino(crop, t_min, t_max, h_min, h_max)

    telegram_payload: tuple[str, float, float, float, float, float, float, list[str]] | None = None

    with state_lock:
        new_signature = (crop.lower(), round(t_min, 2), round(t_max, 2), round(h_min, 2), round(h_max, 2))
        thresholds_changed = (
            str(state["crop"]).lower() != crop.lower()
            or float(state["temp_min"]) != round(t_min, 2)
            or float(state["temp_max"]) != round(t_max, 2)
            or float(state["hum_min"]) != round(h_min, 2)
            or float(state["hum_max"]) != round(h_max, 2)
        )

        state["crop"] = crop
        state["temp_min"] = round(t_min, 2)
        state["temp_max"] = round(t_max, 2)
        state["hum_min"] = round(h_min, 2)
        state["hum_max"] = round(h_max, 2)
        state["sync_lcd"] = synced

        if thresholds_changed:
            alert_active = False
            state["alert_sent"] = False

        spoil_risk, status_label, reasons = evaluate_storage_locked()
        state["spoil_risk"] = spoil_risk
        state["status"] = status_label
        state["breach_reasons"] = reasons

        now_mono = time.monotonic()
        recently_alerted_same = (
            last_alert_signature == new_signature and (now_mono - last_alert_monotonic) < 15.0
        )

        if (
            spoil_risk
            and not alert_active
            and not recently_alerted_same
            and state["hw_online"]
            and state["temp"] is not None
            and state["hum"] is not None
        ):
            alert_active = True
            last_alert_signature = new_signature
            last_alert_monotonic = now_mono
            telegram_payload = (
                crop,
                float(state["temp"]),
                float(state["hum"]),
                float(state["temp_min"]),
                float(state["temp_max"]),
                float(state["hum_min"]),
                float(state["hum_max"]),
                list(reasons),
            )

        snapshot = dict(state)

    if telegram_payload is not None:
        sent = send_telegram_alert(*telegram_payload)
        with state_lock:
            state["alert_sent"] = sent
            snapshot["alert_sent"] = sent

    return jsonify({"ok": True, **snapshot})


def start_background_worker() -> None:
    worker = threading.Thread(target=serial_worker, daemon=True, name="arduino-serial-worker")
    worker.start()


if __name__ == "__main__":
    start_background_worker()
    logger.info("Starting Kisan Pulse AI IoT Flask backend on http://%s:%d (Serial: %s @ %d)", FLASK_HOST, FLASK_PORT, SERIAL_PORT, BAUD_RATE)
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=False, use_reloader=False)
