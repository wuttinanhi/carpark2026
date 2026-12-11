"""
mock script
"""

if __name__ == "__main__":
    from env_wrapper import load_env

    load_env()

    from mock.mock import Mock

    print("Resetting database...")
    Mock.reset_db()

    print("Setting up database...")
    Mock.setup_db()

    print("Mocking data...")
    Mock.mock_db()
