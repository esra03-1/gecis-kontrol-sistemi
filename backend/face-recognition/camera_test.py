import cv2


def main():
    # Windows'ta kamera açılmasında sorun olursa CAP_DSHOW yardımcı olabilir.
    camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    if not camera.isOpened():
        print("Kamera açılamadı. Kamera iznini veya kamera bağlantısını kontrol edin.")
        return

    print("Kamera testi başladı.")
    print("Çıkmak için 'q' tuşuna bas.")
    print("Ekran görüntüsü almak için 's' tuşuna bas.")

    while True:
        success, frame = camera.read()

        if not success:
            print("Kameradan görüntü alınamadı.")
            break

        cv2.imshow("GSKS-28 OpenCV Kamera Testi", frame)

        key = cv2.waitKey(1) & 0xFF

        if key == ord("s"):
            cv2.imwrite("kamera_test_goruntusu.jpg", frame)
            print("kamera_test_goruntusu.jpg kaydedildi.")

        if key == ord("q"):
            print("Kamera testi sonlandırıldı.")
            break

    camera.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()