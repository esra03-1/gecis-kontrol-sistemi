import cv2
from pathlib import Path
from datetime import datetime


def main():
    # OpenCV'nin hazır yüz algılama modelini kullanıyoruz.
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    face_cascade = cv2.CascadeClassifier(cascade_path)

    if face_cascade.empty():
        print("Haar Cascade yüz algılama modeli yüklenemedi.")
        return

    # Windows'ta kamera açılma sorunlarını azaltmak için CAP_DSHOW kullanıldı.
    camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    if not camera.isOpened():
        print("Kamera açılamadı. Kamera iznini veya kamera bağlantısını kontrol edin.")
        return

    output_dir = Path("captured_faces")
    output_dir.mkdir(exist_ok=True)

    print("GSKS-30 yüz algılama testi başladı.")
    print("q: çıkış")
    print("s: algılanan yüzleri kaydet")

    last_faces = []
    last_gray = None

    while True:
        success, frame = camera.read()

        if not success:
            print("Kameradan görüntü alınamadı.")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        last_gray = gray

        faces = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(80, 80)
        )

        last_faces = faces

        for (x, y, w, h) in faces:
            cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
            cv2.putText(
                frame,
                "Yuz Algilandi",
                (x, y - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 0),
                2
            )

        face_count_text = f"Algilanan yuz sayisi: {len(faces)}"
        cv2.putText(
            frame,
            face_count_text,
            (20, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (255, 255, 255),
            2
        )

        cv2.imshow("GSKS-30 Kameradan Yuz Algilama Denemesi", frame)

        key = cv2.waitKey(1) & 0xFF

        if key == ord("s"):
            if len(last_faces) == 0:
                print("Kaydedilecek yüz bulunamadı.")
            else:
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

                for index, (x, y, w, h) in enumerate(last_faces, start=1):
                    face_image = last_gray[y:y + h, x:x + w]
                    file_path = output_dir / f"detected_face_{timestamp}_{index}.jpg"
                    cv2.imwrite(str(file_path), face_image)
                    print(f"Yüz görüntüsü kaydedildi: {file_path}")

        if key == ord("q"):
            print("Yüz algılama testi sonlandırıldı.")
            break

    camera.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()