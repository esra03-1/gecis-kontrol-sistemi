"""Kamera üzerinden bir kullanıcı için birden çok yüz örneği kaydeder.

Örnekler doğrudan backend'deki yüz kayıt endpointine gönderilir. Backend,
örnekleri face-recognition/dataset/users/USER_ID altında tutar ve kullanıcının
yüz kayıt durumunu günceller.
"""

import argparse
import base64

import cv2
import requests

from api_client import api_request


def frame_to_data_url(frame):
    success, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 88])
    if not success:
        raise RuntimeError("Kamera karesi JPEG formatına dönüştürülemedi.")
    encoded_text = base64.b64encode(encoded.tobytes()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded_text}"


def parse_args():
    parser = argparse.ArgumentParser(description="Kullanıcı için kamera ile yüz örneği kaydeder.")
    parser.add_argument("user_id", help="MongoDB kullanıcı ID değeri")
    parser.add_argument("--camera-index", type=int, default=0)
    return parser.parse_args()


def main():
    args = parse_args()
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    if cascade.empty():
        print("Yüz algılama modeli yüklenemedi.")
        return

    camera = cv2.VideoCapture(args.camera_index, cv2.CAP_DSHOW)
    if not camera.isOpened():
        print("Kamera açılamadı. Kamera iznini ve bağlantısını kontrol edin.")
        return

    sample_count = 0
    required_sample_count = 3
    print("Yüz kayıt ekranı açıldı.")
    print("Önden, hafif sağdan ve hafif soldan farklı örnekler alın.")
    print("Yüz algılanırken 's' ile örnek kaydedin, 'q' ile çıkın.")

    try:
        while True:
            success, frame = camera.read()
            if not success:
                print("Kameradan görüntü alınamadı.")
                break

            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
            for x, y, width, height in faces:
                cv2.rectangle(frame, (x, y), (x + width, y + height), (60, 220, 120), 2)

            cv2.putText(
                frame,
                f"Ornek: {sample_count}/{required_sample_count} | s: kaydet | q: cikis",
                (18, 34),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.62,
                (255, 255, 255),
                2,
            )
            cv2.imshow("Yuz Kaydi - GSKS", frame)
            key = cv2.waitKey(1) & 0xFF

            if key == ord("q"):
                break
            if key != ord("s"):
                continue
            if len(faces) != 1:
                print("Kayıt için kamerada yalnızca bir yüz görünmelidir.")
                continue
            if sample_count >= required_sample_count:
                print(f"En fazla {required_sample_count} yüz örneği kaydedilebilir.")
                continue

            try:
                response = api_request(
                    "POST",
                    f"/access-control/face-enroll/{args.user_id}",
                    json={"image": frame_to_data_url(frame)},
                    timeout=20,
                )
                response.raise_for_status()
                result = response.json()
                data = result.get("data", {})
                sample_count = data.get("sampleCount", sample_count)
                required_sample_count = data.get("requiredSampleCount", required_sample_count)
                print(result.get("message", "Yüz örneği kaydedildi."))
                print(f"Kayıtlı örnek: {sample_count}/{required_sample_count}")
                if data.get("ready"):
                    print("Yüz kaydı tamamlandı. Kullanıcı yüzle geçiş için hazır.")
            except requests.RequestException as error:
                message = error.response.json().get("message") if error.response is not None else str(error)
                print(f"Yüz örneği kaydedilemedi: {message}")
    finally:
        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
