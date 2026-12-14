from datetime import datetime
from pathlib import Path

import cv2
import requests
from api_client import api_request


def get_users():
    response = api_request("GET", "/users", timeout=10)
    response.raise_for_status()
    return response.json().get("data", [])


def get_doors():
    response = api_request("GET", "/doors", timeout=10)
    response.raise_for_status()
    return response.json().get("data", [])


def find_user_by_full_name(users, detected_name):
    detected_name = detected_name.strip().casefold()

    for user in users:
        full_name = f"{user.get('firstName', '')} {user.get('lastName', '')}".strip().casefold()

        if full_name == detected_name:
            return user

    return None


def find_door_by_code(doors, door_code):
    door_code = door_code.strip().upper()

    for door in doors:
        if door.get("code", "").upper() == door_code:
            return door

    return None


def send_face_result_to_backend(user, door, detected_name, confidence_score, image_path):
    payload = {
        "doorId": door["_id"],
        "accessMethod": "face",
        "detectedUserName": detected_name,
        "confidenceScore": confidence_score,
        "deviceInfo": "Kamera-1",
        "imagePath": image_path,
    }

    if user:
        payload["userId"] = user["_id"]

    response = api_request(
        "POST",
        "/access-control/check",
        json=payload,
        timeout=10,
    )

    response.raise_for_status()
    return response.json()


def print_users(users):
    print("\nSistemdeki kullanıcılar:")
    for user in users:
        full_name = f"{user.get('firstName')} {user.get('lastName')}"
        print(
            f"- {full_name} | role: {user.get('role')} | "
            f"active: {user.get('isActive')} | cardId: {user.get('cardId')}"
        )


def print_doors(doors):
    print("\nSistemdeki kapılar:")
    for door in doors:
        print(
            f"- {door.get('name')} | code: {door.get('code')} | "
            f"allowedRoles: {door.get('allowedRoles')} | active: {door.get('isActive')}"
        )


def main():
    print("GSKS-32 Yüz Tanıma Sonucunu Backend API'ye Gönderme Testi")

    try:
        users = get_users()
        doors = get_doors()
    except requests.exceptions.ConnectionError:
        print("Backend API'ye bağlanılamadı. Önce backend tarafında npm run dev çalıştır.")
        return
    except Exception as error:
        print(f"Backend verileri alınırken hata oluştu: {error}")
        return

    print_users(users)
    print_doors(doors)

    print("\nÖrnek kişi adları:")
    print("- Eda Örnek")
    print("- Esra Örnek")
    print("- Bilinmeyen kişi")

    detected_name = input("\nYüz tanıma sonucu algılanan kişi adını yaz: ")
    door_code = input("Kapı kodunu yaz. Örnek SITE_MAIN veya MANAGER_DOOR: ")

    matched_user = find_user_by_full_name(users, detected_name)
    selected_door = find_door_by_code(doors, door_code)

    if not selected_door:
        print("Kapı bulunamadı. Lütfen SITE_MAIN veya MANAGER_DOOR gibi geçerli bir kapı kodu gir.")
        return

    if matched_user:
        print(f"\nEşleşen kullanıcı: {matched_user['firstName']} {matched_user['lastName']}")
        print(f"User ID: {matched_user['_id']}")
        print(f"Rol: {matched_user['role']}")
        print(f"Aktif mi: {matched_user['isActive']}")
    else:
        print("\nKullanıcı eşleşmedi. Bilinmeyen kişi olarak backend'e gönderilecek.")

    print(f"Seçilen kapı: {selected_door['name']} - {selected_door['code']}")

    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    face_cascade = cv2.CascadeClassifier(cascade_path)

    if face_cascade.empty():
        print("Haar Cascade modeli yüklenemedi.")
        return

    camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    if not camera.isOpened():
        print("Kamera açılamadı. Kamera iznini kontrol et.")
        return

    output_dir = Path("captured_faces")
    output_dir.mkdir(exist_ok=True)

    print("\nKamera açıldı.")
    print("Yüz algılanınca 's' tuşuna basarsan sonuç backend API'ye gönderilir.")
    print("'q' tuşu ile çıkış yapılır.")

    last_face = None
    last_frame = None
    last_confidence_score = 0

    while True:
        success, frame = camera.read()

        if not success:
            print("Kameradan görüntü alınamadı.")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        faces = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(80, 80),
        )

        last_frame = frame.copy()

        if len(faces) > 0:
            x, y, w, h = faces[0]
            last_face = (x, y, w, h)

            # Haar Cascade gerçek güven skoru döndürmez.
            # Demo için yüz algılanırsa 90, algılanmazsa 0 kabul ediyoruz.
            last_confidence_score = 90

            cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
            cv2.putText(
                frame,
                f"Algilanan: {detected_name}",
                (x, y - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 0),
                2,
            )
        else:
            last_face = None
            last_confidence_score = 0

        cv2.putText(
            frame,
            "s: backend API'ye gonder | q: cikis",
            (20, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 255, 255),
            2,
        )

        cv2.imshow("GSKS-32 Face Result API Test", frame)

        key = cv2.waitKey(1) & 0xFF

        if key == ord("s"):
            if last_face is None:
                print("Yüz algılanmadı. Backend'e gönderim yapılmadı.")
                continue

            x, y, w, h = last_face
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            image_path = output_dir / f"api_face_result_{timestamp}.jpg"

            face_image = last_frame[y:y + h, x:x + w]
            cv2.imwrite(str(image_path), face_image)

            try:
                result = send_face_result_to_backend(
                    user=matched_user,
                    door=selected_door,
                    detected_name=detected_name,
                    confidence_score=last_confidence_score,
                    image_path=str(image_path),
                )

                print("\nBackend API sonucu:")
                print(f"accessGranted: {result.get('accessGranted')}")
                print(f"message: {result.get('message')}")

                if result.get("data"):
                    print(f"Access Log ID: {result['data'].get('_id')}")

            except Exception as error:
                print(f"Backend API'ye gönderim sırasında hata oluştu: {error}")

        if key == ord("q"):
            print("Test sonlandırıldı.")
            break

    camera.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
