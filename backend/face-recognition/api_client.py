import os

import requests


API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:5000/api").rstrip("/")
_session = requests.Session()
_authenticated = False


def _authenticate():
    global _authenticated
    if _authenticated:
        return

    token = os.getenv("GKS_API_TOKEN", "").strip()
    if token:
        _session.headers.update({"Authorization": f"Bearer {token}"})
        _authenticated = True
        return

    email = os.getenv("GKS_PANEL_EMAIL", "").strip()
    password = os.getenv("GKS_PANEL_PASSWORD", "")
    if not email or not password:
        raise RuntimeError(
            "GKS_API_TOKEN veya GKS_PANEL_EMAIL ve GKS_PANEL_PASSWORD ortam degiskenleri zorunludur."
        )

    response = _session.post(
        f"{API_BASE_URL}/auth/login",
        json={"email": email, "password": password},
        timeout=10,
    )
    response.raise_for_status()
    access_token = response.json().get("data", {}).get("token")
    if not access_token:
        raise RuntimeError("Panel girisi token dondurmedi.")
    _session.headers.update({"Authorization": f"Bearer {access_token}"})
    _authenticated = True


def api_request(method, path, **kwargs):
    _authenticate()
    return _session.request(method, f"{API_BASE_URL}{path}", **kwargs)
