from datetime import datetime


def str_to_datetime(str_date: str):
    to_native = datetime.strptime(str_date, "%Y-%m-%d %H:%M:%S")
    return to_native
