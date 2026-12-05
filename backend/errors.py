from fastapi import HTTPException


def connection_error() -> HTTPException:
    return HTTPException(500, "Connection issue.")


async def id_lookup_pending() -> None:
    raise HTTPException(503, "This route is unavailable while its ID-based lookup is being updated.")
