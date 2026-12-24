from collections.abc import Mapping
from http import HTTPStatus

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException


class FieldError(BaseModel):
    location: list[str | int]
    code: str


class ErrorDetails(BaseModel):
    code: str
    message: str
    request_id: str
    fields: list[FieldError] | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetails


class APIError(Exception):
    """An application error with a message safe to display to clients."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(code)
        self.status_code = status_code
        self.code = code
        self.message = message


def error_response(
    status_code: int,
    code: str,
    message: str,
    request_id: str,
    *,
    fields: list[FieldError] | None = None,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    payload = ErrorResponse(
        error=ErrorDetails(code=code, message=message, request_id=request_id, fields=fields)
    )
    return JSONResponse(
        payload.model_dump(exclude_none=True), status_code=status_code, headers=headers
    )


async def handle_api_error(request: Request, exc: APIError) -> JSONResponse:
    return error_response(exc.status_code, exc.code, exc.message, request.state.request_id)


async def handle_http_error(request: Request, exc: HTTPException) -> JSONResponse:
    try:
        status = HTTPStatus(exc.status_code)
        code, message = status.name.lower(), status.phrase
    except ValueError:
        code, message = "http_error", "The request could not be completed."
    if exc.status_code == 429:
        code, message = "rate_limited", "Too many requests. Try again later."
    return error_response(
        exc.status_code, code, message, request.state.request_id, headers=exc.headers
    )


async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    fields = [
        FieldError(
            location=list(error["loc"][:1] if error["type"] == "extra_forbidden" else error["loc"]),
            code=error["type"],
        )
        for error in exc.errors()
    ]
    return error_response(
        422,
        "validation_error",
        "One or more request fields are invalid.",
        request.state.request_id,
        fields=fields,
    )
