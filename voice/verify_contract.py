"""Checks the running demo's HTTP contract without calling a model."""

import asyncio
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import httpx2
import jwt


async def verify(*, transport=None, calls_dir=Path(__file__).parent / "calls"):
    base = "http://127.0.0.1:8787"
    async with httpx2.AsyncClient(
        transport=transport, timeout=35, trust_env=False
    ) as client:

        async def get(path, expected=200, **kwargs):
            response = await client.get(base + path, **kwargs)
            assert response.status_code == expected, (
                path.split("?")[0],
                response.status_code,
            )
            return response.text, response.headers

        async def post(path, body=None, expected=200, **kwargs):
            response = await client.post(base + path, json=body, **kwargs)
            assert response.status_code == expected, (path, response.status_code)
            return response.json()

        health, _ = await get("/health")
        assert set(json.loads(health)) == {"ok", "livekitUrl", "accessCodeRequired"}
        assert json.loads(health)["accessCodeRequired"] is False
        assert json.loads(health)["ok"] is True
        for path in (
            "/test",
            "/assets/livekit.js",
            "/assets/common.js",
            "/assets/office.js",
            "/assets/test.js",
        ):
            await get(path)
        await get("/office?room=invalid&token=invalid", 403)
        await get("/internal/calls/00000000-0000-0000-0000-000000000000", 403)
        await get("/calls/not-a-uuid", 404)
        _, headers = await get("/health", headers={"Origin": "http://localhost:4173"})
        assert headers["Access-Control-Allow-Origin"] == "http://localhost:4173"
        _, headers = await get(
            "/health", headers={"Origin": "https://untrusted.example"}
        )
        assert "Access-Control-Allow-Origin" not in headers
        request = {
            "office": "Demo office",
            "division": "Demo division",
            "topic": "No-dial contract check",
            "site": {"name": "Inzai demo"},
            "questions": [{"id": "one", "text": "Question one?"}],
            "documents": [],
        }
        await post("/calls", {**request, "language": "fr"}, 422)
        await post(
            "/calls", {**request, "questions": [request["questions"][0]] * 2}, 422
        )
        await post(
            "/calls", request, 403, headers={"Origin": "https://untrusted.example"}
        )
        created = await post("/calls", request, 201)
        call_id = created["callId"]
        assert set(created) == {
            "callId",
            "room",
            "livekitUrl",
            "callerToken",
            "officeJoinUrl",
        }
        try:
            caller = jwt.decode(
                created["callerToken"], options={"verify_signature": False}
            )
            assert caller["video"]["canSubscribe"] is True
            assert caller["video"]["canPublish"] is False
            assert caller["video"]["canPublishData"] is False
            query = parse_qs(urlsplit(created["officeJoinUrl"]).query)
            office = jwt.decode(query["token"][0], options={"verify_signature": False})
            assert office["video"]["canPublishSources"] == ["microphone"]
            assert office["video"]["canPublishData"] is True
            await get(f"/office?{urlsplit(created['officeJoinUrl']).query}")
            await asyncio.sleep(3)
            body, _ = await get(f"/calls/{call_id}")
            state = json.loads(body)
            assert state["status"] == "ringing" and state["transcript"] == []
            assert set(state) == {
                "status",
                "transcript",
                "answers",
                "summary",
                "next_steps",
                "error",
            }
            state = await post(f"/calls/{call_id}/end")
            assert state["status"] == "ended" and state["summary"]
            assert state["answers"] == [] and state["next_steps"]
            repeated = await post(f"/calls/{call_id}/end")
            assert repeated["summary"] == state["summary"]
            saved = (calls_dir / f"{call_id}.json").read_text()
            assert created["callerToken"] not in saved
            assert query["token"][0] not in saved
            print(
                "HTTP contract, CORS, validation, office invitation, listen-only grants, ringing cancellation, idempotent end, and token-free persistence: PASS"
            )
        finally:
            await post(f"/calls/{call_id}/end")


if __name__ == "__main__":
    asyncio.run(verify())
