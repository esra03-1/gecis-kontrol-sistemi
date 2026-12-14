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


def find_user_by_name(users, full_name):
    target_name = full_name.strip().casefold()

    for user in users:
        user_full_name = f"{user.get('firstName', '')} {user.get('lastName', '')}".strip().casefold()

        if user_full_name == target_name:
            return user

    return None


def find_door_by_code(doors, code):
    target_code = code.strip().upper()

    for door in doors:
        if door.get("code", "").upper() == target_code:
            return door

    return None


def send_access_check(user, door, detected_name, confidence_score, device_info):
    payload = {
        "doorId": door["_id"],
        "accessMethod": "face",
        "detectedUserName": detected_name,
        "confidenceScore": confidence_score,
        "deviceInfo": device_info,
        "imagePath": ""
    }

    if user:
        payload["userId"] = user["_id"]

    response = api_request(
        "POST",
        "/access-control/check",
        json=payload,
        timeout=10
    )

    response.raise_for_status()
    return response.json()


def print_result(title, result):
    print("\n" + "=" * 60)
    print(title)
    print("=" * 60)
    print(f"success: {result.get('success')}")
    print(f"accessGranted: {result.get('accessGranted')}")
    print(f"message: {result.get('message')}")

    data = result.get("data")

    if data:
        print(f"accessStatus: {data.get('accessStatus')}")
        print(f"reason: {data.get('reason')}")
        print(f"accessLogId: {data.get('_id')}")


def main():
    print("GSKS-34 Yüz Tanıma Demo Senaryosu Başladı")

    try:
        users = get_users()
        doors = get_doors()
    except requests.exceptions.ConnectionError:
        print("Backend API'ye bağlanılamadı. Önce npm run dev çalıştır.")
        return
    except Exception as error:
        print(f"Veriler alınırken hata oluştu: {error}")
        return

    eda = find_user_by_name(users, "Eda Örnek")
    esra = find_user_by_name(users, "Esra Örnek")

    site_main = find_door_by_code(doors, "SITE_MAIN")
    manager_door = find_door_by_code(doors, "MANAGER_DOOR")

    if not site_main:
        print("SITE_MAIN kapısı bulunamadı.")
        return

    if not manager_door:
        print("MANAGER_DOOR kapısı bulunamadı.")
        return

    if not eda:
        print("Eda Örnek kullanıcısı bulunamadı.")
        return

    print("\nDemo için bulunan kayıtlar:")
    print(f"Eda ID: {eda['_id']} | role: {eda['role']} | active: {eda['isActive']}")

    if esra:
        print(f"Esra ID: {esra['_id']} | role: {esra['role']} | active: {esra['isActive']}")
    else:
        print("Esra kullanıcısı bulunamadı. Admin senaryosu atlanacak.")

    print(f"Site Kapısı ID: {site_main['_id']} | active: {site_main['isActive']}")
    print(f"Yönetici Kapısı ID: {manager_door['_id']} | active: {manager_door['isActive']}")

    # Senaryo 1
    result = send_access_check(
        user=eda,
        door=site_main,
        detected_name="Eda Örnek",
        confidence_score=94,
        device_info="Demo Kamera-1"
    )
    print_result("Senaryo 1: Eda site giriş kapısından geçer", result)

    # Senaryo 2
    result = send_access_check(
        user=eda,
        door=manager_door,
        detected_name="Eda Örnek",
        confidence_score=91,
        device_info="Demo Kamera-2"
    )
    print_result("Senaryo 2: Eda yönetici kapısından geçmeye çalışır", result)

    # Senaryo 3
    if esra:
        result = send_access_check(
            user=esra,
            door=manager_door,
            detected_name="Esra Örnek",
            confidence_score=96,
            device_info="Demo Kamera-2"
        )
        print_result("Senaryo 3: Esra admin olarak yönetici kapısından geçer", result)

    # Senaryo 4
    result = send_access_check(
        user=None,
        door=site_main,
        detected_name="Bilinmeyen kişi",
        confidence_score=35,
        device_info="Demo Kamera-1"
    )
    print_result("Senaryo 4: Bilinmeyen kişi geçmeye çalışır", result)

    print("\nGSKS-34 demo senaryosu tamamlandı.")
    print("MongoDB Atlas üzerinde gecis_kontrol_db -> accesslogs koleksiyonunu kontrol edebilirsin.")


if __name__ == "__main__":
    main()
