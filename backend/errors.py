from fastapi import HTTPException


def connection_error() -> HTTPException:
    return HTTPException(500, "Connection (or SQL-related) issue.")


def org_admin_required() -> HTTPException:
    return HTTPException(403, "Organization admin required.")


def event_not_found() -> HTTPException:
    return HTTPException(404, "Event not found.")


def tag_not_found() -> HTTPException:
    return HTTPException(404, "Tag not found.")


def account_mismatch() -> HTTPException:
    return HTTPException(403, "User ID must match your account.")
