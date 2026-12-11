import datetime
from http.client import BAD_REQUEST, INTERNAL_SERVER_ERROR

from apscheduler.schedulers.background import BackgroundScheduler
from flask import Flask, request
from flask.logging import create_logger
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_socketio import SocketIO, emit
from marshmallow import ValidationError
from werkzeug.exceptions import HTTPException

from controllers import (
    auth_controller,
    car_controller,
    chat_controller,
    parking_lot_controller,
    payment_controller,
    reservation_controller,
    settings_controller,
    user_controller,
)
from controllers.chat_controller_websocket import ChatHandler
from database.database import database_check_migrate_needed, database_start_migrate
from env_wrapper import load_env
from schedulers.check_invoice import check_invoice
from services.admin_service import AdminService
from services.payment_service import PaymentService
from services.settings_service import SettingService

# load env
load_env()

# initialize database
if database_check_migrate_needed():
    print("Database migration needed, running migrations...")
    database_start_migrate()
else:
    print("Database migration not needed.")

# create app
app = Flask(
    __name__, static_folder="static", template_folder="static", static_url_path=""
)

# CORS setup
CORS(app, resources={r"/*": {"origins": "*"}})

# create logger
app.logger = create_logger(app)  # type: ignore

# apply rate limiter
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["5000 per hour"],
    storage_uri="memory://",
    strategy="fixed-window",
)

# if settings not exists then create new one
SettingService.setup_default_settings()

# setup payment
PaymentService.setup_payment()

# setup admin user
AdminService.setup_admin()

# register blueprint routes
app.register_blueprint(auth_controller.blueprint)
app.register_blueprint(car_controller.blueprint)
app.register_blueprint(parking_lot_controller.blueprint)
app.register_blueprint(reservation_controller.blueprint)
app.register_blueprint(settings_controller.blueprint)
app.register_blueprint(payment_controller.blueprint)
app.register_blueprint(chat_controller.blueprint)
app.register_blueprint(user_controller.blueprint)

# socketio setup
app.config["SECRET_KEY"] = "secret!"
socketio = SocketIO(app, logger=False, cors_allowed_origins="*")

# register socketio chat handler
socketio.on_namespace(ChatHandler())

# scheduler setup


scheduler = BackgroundScheduler()

scheduler.add_job(func=check_invoice, trigger="interval", seconds=30)

scheduler.start()


# shutdown database session when request context end
@app.teardown_appcontext
def flask_app_shutdown(__exception=None):
    # db_session.remove()
    # socketio.stop()
    # scheduler.shutdown()
    pass


# root path
@app.route("/")
def hello_world():
    return {"app": "car-parking-reservation-api", "version": "1.0"}


# log every request
@app.before_request
def log_request_info():
    # get date
    date = datetime.datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    # get url
    url = request.url
    # get ip address
    ip = request.remote_addr
    # get request method
    method = request.method
    # logging request
    app.logger.info("%s %s %s %s", date, ip, method, url)


# rate limit error handler
@app.errorhandler(429)
def ratelimit_handler(__error):
    return {"error": "rate limit exceeded!"}, 429


# global error handler
@app.errorhandler(Exception)
def error_handle(e: Exception):
    # web error
    if issubclass(type(e), ValidationError):
        err: ValidationError = e  # type: ignore
        return err.messages_dict, BAD_REQUEST

    if issubclass(type(e), HTTPException):
        return {"error": str(e.description)}, e.code  # type: ignore

    # internal error
    app.logger.error(e)

    # import traceback
    # traceback.print_exc()

    return {"error": "Internal server exception!"}, INTERNAL_SERVER_ERROR


# socketio error handler
@socketio.on_error()  # type: ignore
def on_error(e: Exception):
    emit("exception", {"exception": str(e)}, to=request.sid)  # type: ignore
