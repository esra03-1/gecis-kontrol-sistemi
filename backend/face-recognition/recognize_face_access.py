"""Basit canlılık kontrolü ile kameradan yüz tanıyıp geçiş isteği gönderir.

Bu araç demo düzeyindeki hareket kontrolünü kullanır: ardışık karelerde yüz
kutusunun yatay konumu yeterince değişince canlılık kontrolü geçer. Bu, gerçek
biyometrik saldırı tespiti değildir; fotoğrafla geçiş riskini azaltan ek bir
kontroldür.
"""

import argparse
import base64
from collections import deque

import cv2
import requests

from api_client import api_request


LIVENESS_MIN_X_MOVEMENT = 25
LIVENESS_WINDOW_SIZE = 45
LIVENESS_MIN_SAMPLES = 8


def frame_to_data_url(frame):
    success, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 88])
    if not success:
        raise RuntimeError("Kamera karesi JPEG formatına dönüştürülemedi.")
    encoded_text = base64.b64encode(encoded.tobytes()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded_text}"


def get_door_by_code(door_code):
    response = api_request("GET", "/doors", timeout=10)
    response.raise_for_status()
    for door in response.json().get("data", []):
        if door.get("code", "").upper() == door_code.upper():
            return door
    return None


def parse_args():
    parser = argparse.ArgumentParser(description="Kamera ile yüz tanıyıp geçiş yetkisini kontrol eder.")
    parser.add_argument("--door-code", required=True, help="Örnek: SITE_MAIN veya MANAGER_DOOR")
    parser.add_argument("--camera-index", type=int, default=0)
    parser.add_argument("--device-info", default="Kamera-1")
    return parser.parse_args()


def main():
    args = parse_args()
    try:
        door = get_door_by_code(args.door_code)
    except requests.RequestException as error:
        print(f"Kapılar backend'den alınamadı: {error}")
        return

    if not door:
        print("Kapı bulunamadı. Geçerli bir kapı kodu verin.")
        return

    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    if cascade.empty():
        print("Yüz algılama modeli yüklenemedi.")
        return

    camera = cv2.VideoCapture(args.camera_index, cv2.CAP_DSHOW)
    if not camera.isOpened():
        print("Kamera açılamadı. Kamera iznini ve bağlantısını kontrol edin.")
        return

    x_positions = deque(maxlen=LIVENESS_WINDOW_SIZE)
    latest_frame = None
    latest_face_found = False
    print("Canlılık için yüzünüzü hafif sağa veya sola çevirin/konumunuzu değiştirin.")
    print("Hareket doğrulandıktan sonra 's' ile geçiş kontrolü yapın, 'q' ile çıkın.")

    try:
        while True:
            success, frame = camera.read()
            if not success:
                print("Kameradan görüntü alınamadı.")
                break

            latest_frame = frame.copy()
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
            latest_face_found = len(faces) == 1
            if latest_face_found:
                x, y, width, height = max(faces, key=lambda face: face[2] * face[3])
                x_positions.append(int(x + width / 2))
                cv2.rectangle(frame, (x, y), (x + width, y + height), (60, 220, 120), 2)
            else:
                x_positions.clear()

            movement = max(x_positions) - min(x_positions) if len(x_positions) > 1 else 0
            liveness_passed = (
                len(x_positions) >= LIVENESS_MIN_SAMPLES
                and movement >= LIVENESS_MIN_X_MOVEMENT
            )
            liveness_text = "CANLILIK OK" if liveness_passed else "Basini hafif saga/sola cevirin"
            liveness_color = (60, 220, 120) if liveness_passed else (30, 190, 255)
            cv2.putText(frame, liveness_text, (18, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.62, liveness_color, 2)
            cv2.putText(frame, "s: gecis kontrolu | q: cikis", (18, 62), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (255, 255, 255), 2)
            cv2.imshow("Yuz Tanima Gecis Kontrolu - GSKS", frame)

            key = cv2.waitKey(1) & 0xFF
            if key == ord("q"):
                break
            if key != ord("s"):
                continue
            if not latest_face_found:
                print("Geçiş için kamerada yalnızca bir yüz görünmelidir.")
                continue
            if not liveness_passed:
                print("Canlılık kontrolü geçmedi. Yüzünüzü hafif sağa/sola çevirin.")
                continue

            try:
                image = frame_to_data_url(latest_frame)
                recognition_response = api_request(
                    "POST",
                    "/access-control/face-recognize",
                    json={"image": image},
                    timeout=20,
                )
                recognition_response.raise_for_status()
                recognition = recognition_response.json()
                recognized_user = recognition.get("data", {}).get("user")
                confidence_score = recognition.get("data", {}).get("confidenceScore", 0)
                payload = {
                    "doorId": door["_id"],
                    "accessMethod": "face",
                    "detectedUserName": (
                        recognized_user.get("fullName") if recognized_user else "Bilinmeyen kişi"
                    ),
                    "confidenceScore": confidence_score,
                    "deviceInfo": args.device_info,
                    "imagePath": "",
                }
                if recognized_user:
                    payload["userId"] = recognized_user["id"]

                access_response = api_request(
                    "POST", "/access-control/check", json=payload, timeout=20
                )
                access_response.raise_for_status()
                result = access_response.json()
                print(f"Tanıma sonucu: {recognition.get('message')}")
                print(f"accessGranted: {result.get('accessGranted')}")
                print(f"message: {result.get('message')}")
                if result.get("data"):
                    print(f"Access Log ID: {result['data'].get('_id')}")
            except requests.RequestException as error:
                message = error.response.json().get("message") if error.response is not None else str(error)
                print(f"Geçiş kontrolü tamamlanamadı: {message}")
            finally:
                x_positions.clear()
    finally:
        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
