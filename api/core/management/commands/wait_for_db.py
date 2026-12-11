"""Management command that blocks until the default database accepts connections."""

import time

from django.core.management.base import BaseCommand, CommandError
from django.db import connections
from django.db.utils import OperationalError


class Command(BaseCommand):
    """Wait until the configured database is ready to accept connections."""

    help = "Wait for the default database to become reachable."

    def add_arguments(self, parser) -> None:
        """Register CLI flags for retry count and sleep interval."""
        parser.add_argument("--retries", type=int, default=30)
        parser.add_argument("--interval", type=float, default=2.0)

    def handle(self, *args, **options) -> None:
        """Poll the default database connection until it succeeds or exhausts retries."""
        retries: int = options["retries"]
        interval: float = options["interval"]

        for attempt in range(1, retries + 1):
            try:
                connection = connections["default"]
                connection.ensure_connection()
                self.stdout.write(self.style.SUCCESS("Database is available."))
                return
            except OperationalError as exc:
                self.stdout.write(
                    f"Database unavailable (attempt {attempt}/{retries}): {exc}"
                )
                time.sleep(interval)

        raise CommandError(f"Database did not become ready after {retries} attempts.")
