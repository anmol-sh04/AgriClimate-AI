"""CLI simulator mimicking an ESP32 capacitive soil-moisture node."""

import argparse
import random
import time
import httpx


def main():
    parser = argparse.ArgumentParser(description="AgriClimate AI ESP32 Telemetry Simulator")
    parser.add_argument("--url", default="http://127.0.0.1:5000/api/iot/telemetry")
    parser.add_argument("--device-id", default="ESP32-AGRI-01")
    parser.add_argument("--iot-key", default="agriclimate-esp32-dev-key")
    parser.add_argument("--count", type=int, default=5)
    parser.add_argument("--interval", type=float, default=3.0)
    args = parser.parse_args()

    raw_adc = 2350
    for idx in range(args.count):
        raw_adc = max(1350, min(3150, raw_adc + random.randint(-45, 70)))
        payload = {
            "deviceId": args.device_id,
            "rawAdcValue": raw_adc,
            "soilTempC": round(24.5 + random.uniform(-0.8, 1.2), 1),
            "ph": round(6.8 + random.uniform(-0.1, 0.1), 2),
            "ecDsM": round(0.45 + random.uniform(-0.03, 0.04), 2),
        }
        try:
            res = httpx.post(
                args.url,
                json=payload,
                headers={"x-iot-key": args.iot_key},
                timeout=5.0,
            )
            print(f"[{idx + 1}/{args.count}] HTTP {res.status_code}: {res.json()}")
        except Exception as exc:
            print(f"[{idx + 1}/{args.count}] Failed: {exc}")
        if idx < args.count - 1:
            time.sleep(args.interval)


if __name__ == "__main__":
    main()
