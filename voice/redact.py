import logging
import os
import re


def redact(text: str) -> str:
    for name in (
        "OPENAI_API_KEY",
        "ELEVENLABS_API_KEY",
        "ELEVEN_API_KEY",
        "LIVEKIT_API_KEY",
        "LIVEKIT_API_SECRET",
        "VOICE_INTERNAL_TOKEN",
    ):
        value = os.environ.get(name)
        if value and value not in ("devkey", "secret"):
            text = text.replace(value, "[REDACTED]")
    return re.sub(
        r"\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b",
        "[REDACTED_TOKEN]",
        text,
    )


def protect_logs() -> None:
    previous = logging.getLogRecordFactory()

    def factory(*args, **kwargs):
        record = previous(*args, **kwargs)
        record.msg = redact(record.getMessage())
        record.args = ()
        if record.exc_info:
            import traceback

            record.exc_text = redact(
                "".join(traceback.format_exception(*record.exc_info))
            )
            record.exc_info = None
        return record

    logging.setLogRecordFactory(factory)
