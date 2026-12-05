from fastapi import HTTPException


def connection_error() -> HTTPException:
    return HTTPException(500, "Connection issue.")
