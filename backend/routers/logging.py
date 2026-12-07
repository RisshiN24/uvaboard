import logging
from collections.abc import Callable, Coroutine
from time import perf_counter
from typing import Any

from fastapi import Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from starlette.exceptions import HTTPException

logger = logging.getLogger("uvicorn.error.uvaboard.routes")


class LoggingRoute(APIRoute):
    def get_route_handler(self) -> Callable[[Request], Coroutine[Any, Any, Response]]:
        handler = super().get_route_handler()

        async def log_outcome(request: Request) -> Response:
            start = perf_counter()

            def log_status(status_code: int) -> None:
                level = logging.ERROR if status_code >= 500 else logging.INFO
                logger.log(
                    level,
                    "%s %s returned HTTP %d in %.1f ms",
                    request.method,
                    self.path_format,
                    status_code,
                    (perf_counter() - start) * 1000,
                )

            try:
                response = await handler(request)
            except HTTPException as exc:
                log_status(exc.status_code)
                raise
            except RequestValidationError:
                log_status(422)
                raise
            except Exception:
                log_status(500)
                raise

            log_status(response.status_code)
            return response

        return log_outcome
