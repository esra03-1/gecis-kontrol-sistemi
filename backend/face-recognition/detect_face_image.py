import argparse
import json
import re
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
FACE_SIZE = (160, 160)


def emit(payload, exit_code=0):
    print(json.dumps(payload, ensure_ascii=True))
    raise SystemExit(exit_code)


def load_input_image():
    image_bytes = sys.stdin.buffer.read()
    if not image_bytes:
        emit({"success": False, "code": "EMPTY_IMAGE", "error": "Goruntu verisi bos."}, 1)

    image_array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)
    if image is None:
        emit({"success": False, "code": "INVALID_IMAGE", "error": "Goruntu acilamadi."}, 1)
    return image


def load_face_cascade():
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    cascade = cv2.CascadeClassifier(cascade_path)
    if cascade.empty():
        emit({"success": False, "code": "MODEL_ERROR", "error": "Yuz tespit modeli yuklenemedi."}, 1)
    return cascade


def detect_faces(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    cascade = load_face_cascade()
    faces = cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(60, 60),
    )
    return gray, sorted(faces, key=lambda face: int(face[2] * face[3]), reverse=True)


def normalize_face(gray, face):
    x, y, width, height = [int(value) for value in face]
    padding_x = int(width * 0.12)
    padding_y = int(height * 0.12)
    left = max(0, x - padding_x)
    top = max(0, y - padding_y)
    right = min(gray.shape[1], x + width + padding_x)
    bottom = min(gray.shape[0], y + height + padding_y)
    cropped = gray[top:bottom, left:right]
    resized = cv2.resize(cropped, FACE_SIZE, interpolation=cv2.INTER_AREA)
    return cv2.equalizeHist(resized)


def detection_payload(image, faces):
    height, width = image.shape[:2]
    return {
        "success": True,
        "faceDetected": len(faces) > 0,
        "faceCount": len(faces),
        "faces": [
            {"x": int(x), "y": int(y), "width": int(w), "height": int(h)}
            for x, y, w, h in faces
        ],
        "imageWidth": int(width),
        "imageHeight": int(height),
    }


def run_detect(image):
    _, faces = detect_faces(image)
    emit(detection_payload(image, faces))


def run_enroll(image, dataset_path, user_id, max_samples):
    if not re.fullmatch(r"[a-fA-F0-9]{24}", user_id or ""):
        emit({"success": False, "code": "INVALID_USER", "error": "Gecersiz kullanici ID bilgisi."}, 1)

    gray, faces = detect_faces(image)
    if not faces:
        emit({"success": False, "code": "NO_FACE", "error": "Goruntude yuz algilanamadi."}, 2)
    if len(faces) > 1:
        emit({"success": False, "code": "MULTIPLE_FACES", "error": "Yuz kaydinda yalnizca bir kisi gorunmelidir."}, 2)

    dataset_root = Path(dataset_path).resolve()
    user_directory = (dataset_root / user_id).resolve()
    if user_directory.parent != dataset_root:
        emit({"success": False, "code": "INVALID_PATH", "error": "Yuz kaydi dizini dogrulanamadi."}, 1)

    user_directory.mkdir(parents=True, exist_ok=True)
    max_samples = max(1, int(max_samples))
    sample_count = sum(
        1
        for item in user_directory.iterdir()
        if item.is_file() and item.suffix.lower() in IMAGE_EXTENSIONS
    )
    if sample_count >= max_samples:
        emit({
            "success": False,
            "code": "MAX_SAMPLES",
            "error": f"En fazla {max_samples} yuz ornegi kaydedilebilir.",
        }, 2)

    normalized_face = normalize_face(gray, faces[0])
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    file_path = user_directory / f"face_{timestamp}_{uuid.uuid4().hex[:8]}.jpg"
    if not cv2.imwrite(str(file_path), normalized_face):
        emit({"success": False, "code": "WRITE_ERROR", "error": "Yuz ornegi kaydedilemedi."}, 1)

    sample_count = sum(
        1
        for item in user_directory.iterdir()
        if item.is_file() and item.suffix.lower() in IMAGE_EXTENSIONS
    )
    emit({
        "success": True,
        "faceDetected": True,
        "faceCount": 1,
        "sampleCount": sample_count,
    })


def load_training_data(dataset_path, min_samples=1):
    dataset_root = Path(dataset_path).resolve()
    dataset_root.mkdir(parents=True, exist_ok=True)
    training_images = []
    training_labels = []
    users_by_label = {}
    registered_user_count = 0

    user_directories = sorted(
        item
        for item in dataset_root.iterdir()
        if item.is_dir() and re.fullmatch(r"[a-fA-F0-9]{24}", item.name)
    )
    for user_directory in user_directories:
        user_images = []
        for image_path in sorted(user_directory.iterdir()):
            if not image_path.is_file() or image_path.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            face_image = cv2.imread(str(image_path), cv2.IMREAD_GRAYSCALE)
            if face_image is None:
                continue
            user_images.append(cv2.resize(face_image, FACE_SIZE, interpolation=cv2.INTER_AREA))

        if user_images:
            registered_user_count += 1
        if len(user_images) < min_samples:
            continue

        user_images = user_images[:max(1, min_samples)]
        label = len(users_by_label)
        training_images.extend(user_images)
        training_labels.extend([label] * len(user_images))
        users_by_label[label] = user_directory.name

    return (
        training_images,
        np.array(training_labels, dtype=np.int32),
        users_by_label,
        registered_user_count,
    )


def run_recognize(image, dataset_path, threshold, min_samples):
    gray, faces = detect_faces(image)
    if not faces:
        emit({
            "success": True,
            "faceDetected": False,
            "faceCount": 0,
            "matched": False,
            "message": "Goruntude yuz algilanamadi.",
            "confidenceScore": 0,
            "distance": None,
            "enrolledUserCount": 0,
        })
    if len(faces) > 1:
        emit({
            "success": True,
            "faceDetected": True,
            "faceCount": len(faces),
            "matched": False,
            "message": "Tanima icin kamerada yalnizca bir kisi gorunmelidir.",
            "confidenceScore": 0,
            "distance": None,
            "enrolledUserCount": 0,
        })

    training_images, training_labels, users_by_label, registered_user_count = load_training_data(
        dataset_path,
        min_samples=max(1, min_samples),
    )
    if not training_images:
        emit({
            "success": True,
            "faceDetected": True,
            "faceCount": 1,
            "matched": False,
            "message": (
                "Yuz kaydi tamamlanmis kullanici bulunmuyor."
                if registered_user_count
                else "Sistemde kayitli yuz ornegi bulunmuyor."
            ),
            "confidenceScore": 0,
            "distance": None,
            "enrolledUserCount": 0,
            "registeredUserCount": registered_user_count,
            "requiredSampleCount": max(1, min_samples),
        })

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.train(training_images, training_labels)
    normalized_face = normalize_face(gray, faces[0])
    label, distance = recognizer.predict(normalized_face)
    user_id = users_by_label.get(int(label))
    matched = bool(user_id and float(distance) <= float(threshold))
    confidence_score = round(max(0.0, min(100.0, 100.0 - float(distance))), 2)

    emit({
        "success": True,
        "faceDetected": True,
        "faceCount": 1,
        "matched": matched,
        "userId": user_id if matched else None,
        "confidenceScore": confidence_score,
        "distance": round(float(distance), 2),
        "enrolledUserCount": len(users_by_label),
        "registeredUserCount": registered_user_count,
        "requiredSampleCount": max(1, min_samples),
        "message": "Yuz eslesti." if matched else "Yuz kayitli kullanicilarla eslesmedi.",
    })


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["detect", "enroll", "recognize"])
    parser.add_argument("--dataset")
    parser.add_argument("--user-id")
    parser.add_argument("--max-samples", type=int, default=3)
    parser.add_argument("--threshold", type=float, default=70.0)
    parser.add_argument("--min-samples", type=int, default=1)
    return parser.parse_args()


def main():
    args = parse_args()
    image = load_input_image()
    if args.mode == "detect":
        run_detect(image)
    if not args.dataset:
        emit({"success": False, "code": "MISSING_DATASET", "error": "Dataset dizini zorunludur."}, 1)
    if args.mode == "enroll":
        run_enroll(image, args.dataset, args.user_id, args.max_samples)
    if args.mode == "recognize":
        run_recognize(image, args.dataset, args.threshold, args.min_samples)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:
        emit({"success": False, "code": "UNEXPECTED_ERROR", "error": str(error)}, 1)
