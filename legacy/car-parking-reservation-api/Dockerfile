# For more information, please refer to https://aka.ms/vscode-docker-python
FROM python:3.12.3-slim-bookworm

ENV PORT=5000
EXPOSE 5000

# Keeps Python from generating .pyc files in the container
ENV PYTHONDONTWRITEBYTECODE=1

# Turns off buffering for easier container logging
ENV PYTHONUNBUFFERED=1

# install dependencies for mysqlclient
RUN apt update -y
RUN apt install python3-dev default-libmysqlclient-dev build-essential pkg-config -y

# Install pip requirements
RUN python -m pip install gunicorn
COPY requirements.txt .
RUN python -m pip install -r requirements.txt

WORKDIR /app
COPY . /app

COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

# Creates a non-root user with an explicit UID and adds permission to access the /app folder
# For more info, please refer to https://aka.ms/vscode-docker-python-configure-containers
RUN adduser -u 5678 --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

# COPY this and RENAME to `.env` and UPDATE the values before running the app

# --- ENV VAR ---
# api server environment config
ENV ENV=dev
ENV PORT=81
# api server config
ENV ADMIN_KEY=UPDATE_ME
ENV BCRYPT_SALT=10
ENV ADMIN_EMAIL=admin@example.com
ENV ADMIN_PASSWORD=UPDATE_ME
# api server stripe config
ENV STRIPE_PUBLIC_KEY=UPDATE_ME
ENV STRIPE_SECRET_KEY=UPDATE_ME
ENV STRIPE_WEBHOOK_SECRET=UPDATE_ME
# api server database config
ENV MYSQL_HOST=UPDATE_ME
ENV MYSQL_PORT=3306
ENV MYSQL_USER=dev
ENV MYSQL_PASSWORD=UPDATE_ME
ENV MYSQL_DATABASE=UPDATE_ME
ENV MYSQL_ROOT_PASSWORD=UPDATE_ME

ENTRYPOINT ["/app/docker-entrypoint.sh"]
