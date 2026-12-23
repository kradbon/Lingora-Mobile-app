"""Run the real ASGI app with a fresh local database and generated credentials."""
from secrets import token_urlsafe
from time import time
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


ORIGIN = "https://lingora.test"
FORM = {"origin": ORIGIN}


@pytest.fixture()
def api(tmp_path, monkeypatch, test_engine):
    monkeypatch.chdir(tmp_path)
    for key, value in {
        "DATABASE_URL": "sqlite://", "SECRET_KEY": token_urlsafe(48),
        "ENVIRONMENT": "test", "ALLOWED_ORIGINS": ORIGIN, "SEED_DEMO_USER": "false",
        "ADMIN_ENABLED": "true", "ADMIN_EMAIL": "admin@example.org",
        "ADMIN_PASSWORD": token_urlsafe(32),
    }.items():
        monkeypatch.setenv(key, value)
    from app import main, database
    from app.config import settings
    engine = test_engine
    sessions = sessionmaker(bind=engine)
    for module in (main, database):
        monkeypatch.setattr(module, "engine", engine)
        monkeypatch.setattr(module, "SessionLocal", sessions)
    monkeypatch.setattr(settings, "seed_demo_user", False)
    monkeypatch.setattr(settings, "secret_key", token_urlsafe(48))
    try:
        with TestClient(main.app, base_url=ORIGIN, follow_redirects=False) as client:
            yield client, sessions, settings
    finally:
        engine.dispose()


def account(client, name="First"):
    body = {"name": name, "email": name.lower()+"@example.org", "password": token_urlsafe(16)}
    response = client.post("/auth/register", json=body)
    assert response.status_code == 200
    data = response.json()
    assert set(data["user"]) == {"email", "id", "name"}
    return body, data["user"]["id"], {"authorization": "Bearer "+data["token"]}


def admin_login(client, settings):
    form = {"email": settings.admin_email, "password": settings.admin_password}
    assert client.post("/admin/login", data=form).status_code == 403
    response = client.post("/admin/login", data=form, headers=FORM)
    assert response.status_code == 303
    cookie = response.headers["set-cookie"].lower()
    assert all(part in cookie for part in ("secure", "httponly", "samesite=strict", "path=/admin"))
    return client.cookies.get("lingora_admin_token")


def test_registration_login_and_revocation(api):
    client, _, _ = api
    body, uid, first = account(client)
    assert client.post("/auth/register", json=body).status_code == 400
    assert client.post("/auth/register", json={**body, "password": "short"}).status_code == 422
    assert client.post("/auth/login", json={**body, "password": "wrong"}).status_code == 401
    second = client.post("/auth/login-mobile", json=body)
    assert second.status_code == 200
    other = {"authorization": "Bearer "+second.json()["token"]}
    assert client.get("/auth/me", headers=first).json()["id"] == uid
    assert client.post("/auth/logout").status_code == 401
    assert client.post("/auth/logout", headers=first).status_code == 200
    assert client.get("/auth/me", headers=first).status_code == 401
    assert client.get("/auth/me", headers=other).status_code == 200


def test_disabled_and_expired(api):
    from app.models import User, LoginSession
    client, sessions, settings = api
    body, uid, auth = account(client)
    with sessions() as db:
        user = db.get(User, uid)
        assert user.hashed_password != body["password"]
        user.is_active = False
        db.commit()
        assert client.post("/auth/login-mobile", json=body).status_code == 401
        assert client.get("/api/progress", headers=auth).status_code == 401
        user.is_active = True
        db.query(LoginSession).update({"expires_at": int(time())-1})
        db.commit()
        assert client.get("/auth/me", headers=auth).status_code == 401
    from jose import jwt
    fresh = client.post("/auth/login", json=body).json()["token"]
    claims = jwt.get_unverified_claims(fresh)
    expired = jwt.encode({**claims,"exp":int(time())-120}, settings.secret_key, algorithm="HS256")
    assert client.get("/auth/me", headers={"authorization": "Bearer "+expired}).status_code == 401


def test_progress_is_private_and_graded_by_server(api):
    client, _, _ = api
    _, _, first = account(client)
    _, _, second = account(client, "Second")
    assert client.get("/api/progress").status_code == 401
    unit = client.get("/api/units",headers=first).json()[0]["id"]
    url = "/api/units/"+unit
    quiz = client.get(url, headers=first).json()["quiz"]
    assert "answer" not in quiz
    for answer in [-1, len(quiz["choices"]), True, "0"]:
        assert client.post(url+"/answer",json={"answer":answer},headers=first).status_code == 422
    assert client.post(url+"/answer",json={"answer":0},headers=first).status_code == 200
    assert client.get("/api/progress",headers=first).json()[0]["attempts"] == 1
    assert client.get("/api/progress",headers=second).json() == []


def test_admin_boundary_reset_and_logout(api):
    client, _, settings = api
    body, uid, auth = account(client)
    assert client.get("/admin/", headers=auth).status_code == 303
    client.cookies.set("lingora_admin_token", auth["authorization"].split()[1])
    assert client.get("/admin/export/users.csv").status_code == 303
    client.cookies.clear()
    cookie = admin_login(client, settings)
    assert client.get("/admin/").status_code == 200
    assert client.get("/auth/me",headers={"authorization":"Bearer "+cookie}).status_code == 401
    url = f"/admin/users/{uid}/password"
    data = {"password": token_urlsafe(18)}
    assert client.post(url, data=data, headers={"origin":"https://other.test"}).status_code == 403
    assert client.get("/auth/me", headers=auth).status_code == 200
    assert client.post(url, data=data, headers=FORM).status_code == 303
    assert client.get("/auth/me", headers=auth).status_code == 401
    assert client.post("/auth/login", json=body).status_code == 401
    assert client.post("/auth/login", json={**body, **data}).status_code == 200
    assert client.post("/admin/logout",headers=FORM).status_code == 303
    client.cookies.set("lingora_admin_token", cookie)
    assert client.get("/admin/").status_code == 303


def test_invalid_settings(api):
    from app.config import Settings
    for bad in ({"SECRET_KEY":"weak"}, {"ALLOWED_ORIGINS":"*"}, {"SEED_DEMO_USER":"true"},
                {"ACCESS_TOKEN_EXPIRE_MINUTES":0}, {"ADMIN_PASSWORD":"short"}):
        with pytest.raises(ValidationError):
            Settings(_env_file=None, **bad)


def test_mobile_grading_and_legacy_compatibility(api):
    from app.routers.study import mobile_v1, units_by_id

    client, _, _ = api
    _, _, headers = account(client)
    assert len(mobile_v1) == 140
    conflicts = []
    for unit_id, quiz in mobile_v1.items():
        path = f"/api/mobile/v1/units/{unit_id}/answer"
        old = units_by_id[unit_id]["quiz"]["answer"]
        if old != quiz["answer"]:
            conflicts.append(unit_id)
            before = client.post(f"/api/units/{unit_id}/answer", headers=headers, json={"answer": old})
            assert before.json()["correct"] is True
            if old < len(quiz["choices"]):
                wrong = client.post(path, headers=headers, json={"answer": old, "correct": True})
                assert wrong.json()["correct"] is False
            invalid = client.post(path, headers=headers, json={"answer": len(quiz["choices"])})
            assert invalid.status_code == 422
        answer = client.post(path, headers=headers, json={"answer": quiz["answer"]})
        assert answer.status_code == 200
        assert answer.json()["correct"] is True
        progress = answer.json()["progress"]
        assert progress["completed"] and progress["unit_id"] == unit_id
        assert progress["correct_answers"] == (2 if old != quiz["answer"] else 1)
    assert conflicts == ["l11-grid-q06", "l12-responsive-q05", "l13-input-forms-q04"]
    assert len(client.get("/api/progress", headers=headers).json()) == 140
    assert client.post(path,json={"answer":0}).status_code == 401
    assert client.post("/api/mobile/v1/units/unknown/answer",headers=headers,json={"answer":0}).status_code == 404


def test_upgrade_preserves_existing_user_and_progress(api, tmp_path, monkeypatch, cluster):
    from app import main
    from app.models import User, UnitProgress, LoginSession
    from app.security import get_password_hash
    from sqlalchemy import inspect

    legacy = cluster.new_engine() if cluster else create_engine("sqlite:///" + (tmp_path / "legacy.db").as_posix())
    monkeypatch.setattr(main, "engine", legacy)
    try:
        User.__table__.create(legacy)
        UnitProgress.__table__.create(legacy)
        old_hash = get_password_hash(token_urlsafe(16))
        with legacy.begin() as connection:
            connection.execute(User.__table__.insert(), {
                "id": 42, "name": "Existing", "email": "existing@example.org", "hashed_password": old_hash,
            })
            connection.execute(UnitProgress.__table__.insert(), {
                "user_id": 42, "unit_id": "existing.unit", "attempts": 9, "completed": True,
            })
        if cluster:
            with legacy.connect() as conn:
                with conn.begin() as tx:
                    main.Base.metadata.create_all(bind=conn)
                    assert inspect(conn).has_table("quiz_attempts")
                    tx.rollback()
            assert set(inspect(legacy).get_table_names()) == {"users", "unit_progress"}
        main.initialize_database()
        main.initialize_database()
        assert inspect(legacy).has_table(LoginSession.__tablename__)
        if cluster:
            legacy.dispose()
            api[1].kw["bind"].dispose()
            cluster.restore_copy()
            assert inspect(legacy).has_table("quiz_attempts")
        with sessionmaker(bind=legacy)() as db:
            assert db.get(User, 42).hashed_password == old_hash
            row = db.query(UnitProgress).filter_by(user_id=42).one()
            assert (row.unit_id, row.attempts, row.completed) == ("existing.unit", 9, True)
    finally:
        legacy.dispose()


def test_proxy_origin(api):
    from app.main import app
    from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware
    _, _, settings = api
    form = {"email": settings.admin_email, "password": settings.admin_password}
    headers = {"origin":ORIGIN, "x-forwarded-proto":"https"}
    for trusted, expected in (("testclient",303), ("127.0.0.1",403)):
        proxy = ProxyHeadersMiddleware(app, trusted_hosts=trusted)
        with TestClient(proxy, base_url="http://lingora.test", follow_redirects=False) as client:
            assert client.post("/admin/login", data=form, headers=headers).status_code == expected
            assert client.post("/admin/login", data=form, headers={**headers,"origin":"https://other.test"}).status_code == 403


def test_parallel_submissions_and_replay(api):
    from app.models import QuizAttempt
    client, sessions, _ = api
    _, uid, auth = account(client)
    path = "/api/mobile/v1/units/l01-html-intro-q01/answer"

    def post(data):
        response = client.post(path, headers=auth, json=data)
        assert response.status_code == 200
        return response.json()

    first = {"answer": 0, "attempt_id": str(uuid4())}
    with ThreadPoolExecutor(max_workers=6) as workers:
        responses = list(workers.map(post, [first] * 8))
        assert all(result == responses[0] for result in responses)
        assert responses[0]["progress"]["attempts"] == 1
        unique = [{"answer": i % 2, "attempt_id": str(uuid4())} for i in range(12)]
        results = list(workers.map(post, unique))
    assert sorted(r["progress"]["attempts"] for r in results) == list(range(2, 14))
    assert post(first) == responses[0]
    assert client.post(path, headers=auth, json={**first,"answer":1}).status_code == 409
    assert client.post(path.replace("q01","q02"), headers=auth, json=first).status_code == 409
    assert client.post(path.replace("/mobile/v1",""), headers=auth, json=first).status_code == 409
    assert client.post(path, headers=auth, json={**first,"attempt_id":"bad"}).status_code == 422
    progress = client.get("/api/progress", headers=auth).json()
    assert progress == [{"unit_id":"l01-html-intro-q01","attempts":13,"correct_answers":7,"completed":True}]
    with sessions() as db:
        assert db.query(QuizAttempt).filter_by(user_id=uid).count() == 13
    _, _, second = account(client,"Second")
    assert client.post(path, headers=second, json=first).json() == responses[0]


def test_failed_attempt_rolls_back_receipt(api):
    from app.models import QuizAttempt, UnitProgress
    from sqlalchemy import event
    client, sessions, _ = api
    _, _, auth = account(client)
    path = "/api/mobile/v1/units/l01-html-intro-q01/answer"
    payload = {"attempt_id": str(uuid4()), "answer": 0}

    def fail(*args):
        raise RuntimeError("Interrupted before commit")

    event.listen(sessions, "before_commit", fail)
    try:
        with pytest.raises(RuntimeError, match="Interrupted"):
            client.post(path, headers=auth, json=payload)
    finally:
        event.remove(sessions, "before_commit", fail)
    with sessions() as db:
        assert db.query(QuizAttempt).count() == db.query(UnitProgress).count() == 0
    assert client.post(path, headers=auth, json=payload).json()["progress"]["attempts"] == 1
