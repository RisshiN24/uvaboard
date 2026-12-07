import os
db_config = {
    "user": os.environ["DB_USER"],
    "password": os.environ["DB_PASSWORD"],
    "database": os.environ["DB_NAME"],
    "unix_socket": os.environ["DB_UNIX_SOCKET"] # /cloudsql/INSTANCE_CONNECTION_NAME
} if os.environ["PROD"] == "True" else {
    "host": os.environ["DB_HOST"],
    "port": int(os.environ["DB_PORT"]),
    "user": os.environ["DB_USER"],
    "password": os.environ["DB_PASSWORD"],
    "database": os.environ["DB_NAME"]
}