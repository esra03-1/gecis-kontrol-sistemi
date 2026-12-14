import requests
from api_client import api_request


def get_users():
    response = api_request("GET", "/users")
    response.raise_for_status()
    return response.json()["data"]


def get_doors():
    response = api_request("GET", "/doors")
    response.raise_for_status()
    return response.json()["data"]


def find_user_by_full_name(users, detected_name):
    detected_name = detected_name.strip().lower()

    for user in users:
        full_name = f"{user.get('firstName', '')} {user.get('lastName', '')}".strip().lower()

        if full_name == detected_name:
            return user

    return None


def find_door_by_code(doors, door_code):
    door_code = door_code.strip().upper()

    for door in doors:
        if door.get("code", "").upper() == door_code:
            return door

    return None


def send_access_control_request(user, door, detected_name, confidence_score):
    payload = {
        "doorId": door["_id"],
        "accessMethod": "face",
        "detectedUserName": detected_name,
        "confidenceScore": confidence_score,
        "deviceInfo": "Kamera-1",
        "imagePath": ""
    }

    if user:
        payload["userId"] = user["_id"]

    response = api_request("POST", "/access-control/check", json=payload)
    response.raise_for_status()

    return response.json()


def show_users(users):
    print("\nSistemdeki kullanıcılar:")
    for user in users:
        full_name = f"{user['firstName']} {user['lastName']}"
        print(
            f"- {full_name} | role: {user['role']} | "
            f"active: {user['isActive']} | cardId: {user.get('cardId', '')}"
        )


def show_doors(doors):
    print("\nSistemdeki kapılar:")
    for door in doors:
        print(
            f"- {door['name']} | code: {door['code']} | "
            f"allowedRoles: {door['allowedRoles']} | active: {door['isActive']}"
        )


def main():
    print("GSKS-31 Yüz Tanıma Sonucunu Kullanıcı Bilgisiyle Eşleştirme Testi")

    try:
        users = get_users()
        doors = get_doors()

        show_users(users)
        show_doors(doors)

        print("\nÖrnek kişi adları:")
        print("- Eda Örnek")
        print("- Esra Örnek")
        print("- Bilinmeyen kişi")

        detected_name = input("\nYüz tanıma sonucu algılanan kişi adını yaz: ")
        door_code = input("Kapı kodunu yaz. Örnek SITE_MAIN veya MANAGER_DOOR: ")
        confidence_input = input("Güven skoru yaz. Örnek 94: ")

        try:
            confidence_score = float(confidence_input)
        except ValueError:
            confidence_score = 0

        matched_user = find_user_by_full_name(users, detected_name)
        selected_door = find_door_by_code(doors, door_code)

        if not selected_door:
            print("Kapı bulunamadı. Lütfen geçerli bir kapı kodu gir.")
            return

        if matched_user:
            print(f"\nEşleşen kullanıcı bulundu: {matched_user['firstName']} {matched_user['lastName']}")
            print(f"User ID: {matched_user['_id']}")
            print(f"Rol: {matched_user['role']}")
        else:
            print("\nKullanıcı eşleşmedi. Bilinmeyen kişi olarak işlem yapılacak.")

        result = send_access_control_request(
            matched_user,
            selected_door,
            detected_name,
            confidence_score
        )

        print("\nBackend yetki kontrol sonucu:")
        print(f"accessGranted: {result.get('accessGranted')}")
        print(f"message: {result.get('message')}")

        if result.get("data"):
            print(f"Access Log ID: {result['data'].get('_id')}")

    except requests.exceptions.ConnectionError:
        print("Backend API'ye bağlanılamadı. Önce npm run dev ile backend'i çalıştır.")
    except requests.exceptions.HTTPError as error:
        print(f"HTTP hatası oluştu: {error}")
    except Exception as error:
        print(f"Hata oluştu: {error}")


if __name__ == "__main__":
    main()
