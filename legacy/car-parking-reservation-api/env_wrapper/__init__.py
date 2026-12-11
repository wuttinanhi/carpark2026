"""
env module
"""


def load_env():
    from dotenv import load_dotenv

    load_dotenv(dotenv_path=".env")

    # import os
    # if os.getenv("env") == "production":
    #     load_dotenv(dotenv_path=".env")
    # else:
    #     load_dotenv(dotenv_path="dev.env")
