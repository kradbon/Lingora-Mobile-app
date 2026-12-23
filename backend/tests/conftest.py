"""Optional ephemeral PostgreSQL cluster. Never read or connect to DATABASE_URL."""
import os
from pathlib import Path
from secrets import token_urlsafe
import shutil
import socket
import subprocess
from tempfile import TemporaryDirectory
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, text, URL


def pytest_addoption(parser):
    parser.addoption("--local-postgres-bin", help="Directory with initdb and pg_ctl for disposable tests")


class Cluster:
    def __init__(self, binaries, root):
        self.binaries = binaries
        self.root = root
        self.data = root / "data"
        self.password = token_urlsafe(32)
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            self.port = s.getsockname()[1]
        self.control = URL.create("postgresql+psycopg2", username="fixture", password=self.password,
                                  host="127.0.0.1", port=self.port, database="postgres")

    def run(self, tool, *args):
        binary = self.binaries / (tool + (".exe" if os.name == "nt" else ""))
        env = {k:v for k,v in os.environ.items() if not k.startswith("PG")}
        subprocess.run([str(binary), *args], check=True, env=env, cwd=self.root, timeout=90,
                       creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)

    def init(self):
        pw = self.root / "init-password"
        pw.write_text(self.password + "\n", encoding="ascii")
        try:
            self.run("initdb", "-D", self.data, "-U", "fixture", "--pwfile", pw,
                     "-A", "scram-sha-256", "--no-locale", "-E", "UTF8")
        finally:
            pw.unlink(missing_ok=True)
        self.start()

    def start(self):
        log = self.root / "postgres.log"
        try:
            self.run("pg_ctl", "start", "-w", "-D", self.data, "-l", log,
                     "-o", f"-h 127.0.0.1 -p {self.port}")
        except subprocess.CalledProcessError:
            if log.exists():
                print(log.read_text(errors="replace")[-1200:])
            raise

    def stop(self):
        if (self.data / "postmaster.pid").is_file():
            self.run("pg_ctl", "stop", "-w", "-m", "fast", "-D", self.data)

    def new_engine(self):
        name = "fixture_" + uuid4().hex
        admin = create_engine(self.control, isolation_level="AUTOCOMMIT")
        try:
            with admin.connect() as connection:
                connection.execute(text(f'CREATE DATABASE "{name}"'))
        finally:
            admin.dispose()
        return create_engine(self.control.set(database=name))

    def restore_copy(self):
        self.stop()
        backup = self.root / "backup"
        shutil.copytree(self.data, backup)
        self.data = self.root / "restored"
        shutil.copytree(backup, self.data)
        self.start()


@pytest.fixture(scope="session")
def cluster(request):
    directory = request.config.getoption("--local-postgres-bin")
    if not directory:
        yield None
        return
    binaries = Path(directory).resolve(strict=True)
    with TemporaryDirectory(prefix="lingora-pg-") as tmp:
        instance = Cluster(binaries, Path(tmp))
        try:
            instance.init()
            yield instance
        finally:
            instance.stop()


@pytest.fixture()
def test_engine(cluster, tmp_path):
    engine = cluster.new_engine() if cluster else create_engine("sqlite:///" + (tmp_path / "fixture.db").as_posix())
    try:
        yield engine
    finally:
        engine.dispose()
