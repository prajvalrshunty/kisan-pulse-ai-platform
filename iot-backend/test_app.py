import unittest
from unittest.mock import patch

import app as iot_app


class IotBackendTests(unittest.TestCase):
    def setUp(self):
        iot_app.app.config["TESTING"] = True
        self.client = iot_app.app.test_client()
        with iot_app.state_lock:
            iot_app.state.update(
                {
                    "temp": None,
                    "hum": None,
                    "crop": "Tomato",
                    "temp_min": 13.0,
                    "temp_max": 21.0,
                    "hum_min": 85.0,
                    "hum_max": 90.0,
                    "spoil_risk": False,
                    "status": "HARDWARE OFFLINE",
                    "last_updated": "Waiting for Arduino on COM4",
                    "hw_online": False,
                    "alert_sent": False,
                    "sync_lcd": False,
                    "breach_reasons": [],
                }
            )
            iot_app.alert_active = False

    def test_parse_sensor_line(self):
        self.assertEqual(iot_app.parse_sensor_line("29.5,55.0"), (29.5, 55.0))
        self.assertIsNone(iot_app.parse_sensor_line("ACK:LIMITS_UPDATED"))
        self.assertIsNone(iot_app.parse_sensor_line("nan,55.0"))
        self.assertIsNone(iot_app.parse_sensor_line("29.5,150.0"))

    def test_sensors_offline_by_default(self):
        res = self.client.get("/api/sensors")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertFalse(data["hw_online"])
        self.assertIsNone(data["temp"])
        self.assertIsNone(data["hum"])

    @patch("app.send_telegram_alert", return_value=True)
    @patch("app.send_thresholds_to_arduino", return_value=True)
    def test_post_thresholds_validation_and_recalc(self, mock_lcd, mock_tg):
        bad = self.client.post(
            "/api/thresholds",
            json={"crop": "Tomato", "temp_min": 30, "temp_max": 20, "hum_min": 40, "hum_max": 85},
        )
        self.assertEqual(bad.status_code, 400)

        with iot_app.state_lock:
            iot_app.state["hw_online"] = True
            iot_app.state["temp"] = 29.5
            iot_app.state["hum"] = 55.0

        ok = self.client.post(
            "/api/thresholds",
            json={"crop": "Potato", "temp_min": 4, "temp_max": 10, "hum_min": 85, "hum_max": 95},
        )
        self.assertEqual(ok.status_code, 200)
        payload = ok.get_json()
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["crop"], "Potato")
        self.assertTrue(payload["spoil_risk"])
        self.assertEqual(payload["status"], "CRITICAL / SPOILAGE RISK")
        self.assertTrue(payload["sync_lcd"])
        mock_lcd.assert_called_once()


if __name__ == "__main__":
    unittest.main()
