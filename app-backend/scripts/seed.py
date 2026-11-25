"""Fill the database with a demo household for local development.

Run it with the API running: `make be-seed`, or `python -m scripts.seed` from
app-backend/. It deletes the demo household from an earlier run first.

Parents log in with a password (they normally sign up with an email code):
mom@example.com and dad@example.com. Kids log in with their username.
"""

import io
import json
import os
import urllib.request
import uuid
from datetime import date, timedelta

from PIL import Image, ImageDraw
from sqlalchemy import delete, select

from core.database import SessionLocal
from core.security import hash_secret
from models import Household, HouseholdMember, RateLimitEvent, User
from models.enums import UserRole
from services import households

API = os.environ.get("SEED_API_URL", "http://localhost:8000")
PARENT_PASSWORD = "capycoin-demo"
KID_PASSWORD = "capycoin-kid"
HOUSEHOLD = "The Capys"


def request(method, path, token=None, body=None, files=None):
    headers = {}
    data = None
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if files is not None:
        boundary = uuid.uuid4().hex
        data = _multipart(boundary, body or {}, files)
        headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data, headers, method=method)
    with urllib.request.urlopen(req) as response:
        payload = response.read()
    return json.loads(payload) if payload else None


def _multipart(boundary, fields, files):
    parts = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n'
            f"{value}\r\n".encode()
        )
    for name, (filename, content, mime) in files.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; '
            f'filename="{filename}"\r\nContent-Type: {mime}\r\n\r\n'.encode()
            + content
            + b"\r\n"
        )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts)


def login(name, password):
    return request("POST", "/auth/login", body={"login": name, "password": password})[
        "token"
    ]


def photo():
    image = Image.new("RGB", (800, 600), (211, 238, 231))
    draw = ImageDraw.Draw(image)
    draw.rectangle((120, 260, 680, 520), fill=(255, 216, 168))
    draw.rectangle((160, 200, 640, 300), fill=(14, 124, 107))
    draw.ellipse((560, 60, 700, 200), fill=(245, 183, 0))
    out = io.BytesIO()
    image.save(out, "JPEG")
    return out.getvalue()


def reset_and_create_parents():
    with SessionLocal() as db:
        old = db.scalars(select(Household).where(Household.name == HOUSEHOLD)).all()
        for household in old:
            households.delete_household_rows(db, household.id)
        db.execute(
            delete(User).where(User.email.in_(["mom@example.com", "dad@example.com"]))
        )
        # Failed logins from earlier test runs would lock the demo accounts.
        db.execute(delete(RateLimitEvent))
        mom = User(
            role=UserRole.PARENT,
            email="mom@example.com",
            display_name="Mom",
            password_hash=hash_secret(PARENT_PASSWORD),
        )
        dad = User(
            role=UserRole.PARENT,
            email="dad@example.com",
            display_name="Dad",
            password_hash=hash_secret(PARENT_PASSWORD),
        )
        db.add_all([mom, dad])
        db.commit()
        return dad.id


def add_member(household_id, user_id):
    with SessionLocal() as db:
        db.add(HouseholdMember(household_id=household_id, user_id=user_id))
        db.commit()


def main():
    dad_id = reset_and_create_parents()
    mom = login("mom@example.com", PARENT_PASSWORD)
    home = request(
        "POST",
        "/households",
        mom,
        {"name": HOUSEHOLD, "timezone": "Europe/Stockholm"},
    )
    hid = home["id"]
    add_member(hid, dad_id)
    dad = login("dad@example.com", PARENT_PASSWORD)
    base = f"/households/{hid}"

    kids = {}
    for name in ("Lia", "Mia", "Theo"):
        kid = request(
            "POST",
            f"{base}/kids",
            mom,
            {
                "display_name": name,
                "username": name.lower(),
                "password": KID_PASSWORD,
            },
        )
        kids[name] = kid["id"]
    today = date.today()

    def task(title, reward, recurrence, who, description=None, due_on=None):
        return request(
            "POST",
            f"{base}/tasks",
            mom,
            {
                "title": title,
                "description": description,
                "reward": reward,
                "recurrence": recurrence,
                "starts_on": (today - timedelta(days=7)).isoformat(),
                "due_on": due_on,
                "kid_ids": [kids[k] for k in who],
            },
        )["id"]

    feed = task("Feed the cat", 10, "daily", ["Lia", "Mia", "Theo"])
    tidy = task(
        "Tidy your room",
        20,
        "weekly",
        ["Lia", "Theo"],
        "Toys in the boxes, clothes in the basket, bed made.",
    )
    table = task("Set the table", 5, "daily", ["Lia"])
    task("Read for 20 minutes", 10, "daily", ["Lia", "Mia"])
    task(
        "Water the plants",
        15,
        "none",
        ["Theo"],
        "Living room and balcony. Use the green can.",
        (today + timedelta(days=3)).isoformat(),
    )

    prizes = {}
    for name, cost, description in [
        ("Pick the Friday movie", 60, None),
        ("30 min extra screen time", 50, None),
        ("Ice cream trip", 100, "A trip to the ice cream shop on the weekend."),
        ("LEGO minifigure", 40, None),
        ("Bike bell", 150, None),
        ("Sleepover with a friend", 300, None),
    ]:
        prizes[name] = request(
            "POST",
            f"{base}/prizes",
            mom,
            {"name": name, "cost": cost, "description": description},
        )["id"]

    def adjust(kid, amount, note, token=mom):
        request(
            "POST",
            f"{base}/kids/{kids[kid]}/adjustments",
            token,
            {"amount": amount, "note": note},
        )

    lia = login("lia", KID_PASSWORD)
    mia = login("mia", KID_PASSWORD)
    theo = login("theo", KID_PASSWORD)

    done = request(
        "POST", f"{base}/me/tasks/{table}/submissions", lia, body={}, files={}
    )
    request(
        "POST",
        f"{base}/task-submissions/{done['id']}/approve",
        mom,
        {"note": "Great job, thank you!"},
    )
    adjust("Lia", 120, "Coins saved before Capycoin")
    adjust("Lia", 20, "Helping Grandma in the garden")
    adjust("Lia", -10, "Library book came back late", dad)
    request(
        "POST",
        f"{base}/me/tasks/{tidy}/submissions",
        lia,
        body={"note": "I also vacuumed under the bed!"},
        files={"photo": ("room.jpg", photo(), "image/jpeg")},
    )
    request("POST", f"{base}/me/prizes/{prizes['LEGO minifigure']}/claims", lia)

    adjust("Theo", 130, "Birthday coins from Grandma")
    request("POST", f"{base}/me/tasks/{feed}/submissions", theo, body={}, files={})
    request("POST", f"{base}/me/prizes/{prizes['Ice cream trip']}/claims", theo)

    adjust("Mia", 60, "Coins saved before Capycoin")
    request("POST", f"{base}/me/prizes/{prizes['Pick the Friday movie']}/claims", mia)
    adjust("Mia", -20, "Broke the screen time rule", dad)

    print(f"Seeded {HOUSEHOLD}.")
    print(f"Parents: mom@example.com, dad@example.com / {PARENT_PASSWORD}")
    print(f"Kids: lia, mia, theo / {KID_PASSWORD}")


if __name__ == "__main__":
    main()
