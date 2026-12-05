"""Real network verification; office answers are injected via LiveKit text streams."""

import argparse
import asyncio
import json
from pathlib import Path
import time
from urllib.parse import parse_qs, urlsplit
import wave

import aiohttp
from livekit import rtc
import numpy as np

ROOT = Path(__file__).resolve().parent


async def verify(
    base: str, language: str, early_end: bool, audio_office: bool, ask_unknown: bool
) -> None:
    japanese = language == "ja"
    sample = {
        "office": "印西地区消防組合（デモ）"
        if japanese
        else "Inzai fire department (demo)",
        "division": "予防課" if japanese else "Fire prevention division",
        "topic": "データセンター候補地の消防事前相談"
        if japanese
        else "Fire-safety consultation for a proposed data center",
        "language": language,
        "site": {
            "name": "Inzai demo candidate A",
            "municipality": "Inzai, Chiba, Japan",
            "proposed_use": "data center",
            "developer": "PikaSite demo developer",
            "fuel_quantity": "not yet finalized",
            "generator_specification": "unknown",
        },
        "questions": [
            {
                "id": "consultation",
                "text": "設計前に消防の事前相談は必要でしょうか。"
                if japanese
                else "Is preliminary consultation needed before design?",
                "prediction": "事前相談が必要"
                if japanese
                else "Consultation is required.",
            },
            {
                "id": "documents",
                "text": "初回の相談に必要な資料を教えていただけますでしょうか。"
                if japanese
                else "Which documents are needed for the initial consultation?",
                "prediction": None,
            },
            {
                "id": "fuel",
                "text": "燃料の危険物確認に必要な情報は何でしょうか。"
                if japanese
                else "What information is needed to assess hazardous materials for generator fuel?",
                "prediction": "燃料の種類と最大貯蔵量が必要"
                if japanese
                else "Fuel type and maximum storage quantity are sufficient.",
            },
        ],
        "documents": [{"name": "Preliminary site plan", "available": True}],
    }
    office_answers = [
        "はい、設計前に事前相談が必要です。計画概要を用意して、予防課に相談してください。"
        if japanese
        else "Yes, preliminary consultation is required before design. Prepare a project outline and consult the fire prevention division.",
        "案内図、配置図、建物の概要、発電機と燃料設備の計画を持参してください。"
        if japanese
        else "Bring a location map, site layout, building outline, and plans for the generators and fuel equipment.",
        "燃料の種類と最大貯蔵量に加え、貯蔵タンクの設置方法と位置も必要です。確認は資料をいただいてからです。"
        if japanese
        else "Fuel type and maximum quantity alone are not sufficient. We also need the tank installation method and location. We can assess the requirements only after reviewing the documents.",
    ]
    office, listener = rtc.Room(), rtc.Room()
    streams: list[rtc.AudioStream] = []
    audio_tasks: list[asyncio.Task] = []
    frames = 0
    nonzero_frames = 0
    caption_chunks = 0
    caption_tasks: list[asyncio.Task] = []
    call_id = None
    source = None

    async def receive_captions(reader):
        nonlocal caption_chunks
        async for chunk in reader:
            if chunk:
                caption_chunks += 1

    listener.register_text_stream_handler(
        "lk.transcription",
        lambda reader, identity: caption_tasks.append(
            asyncio.create_task(receive_captions(reader))
        ),
    )

    async def receive_audio(track):
        nonlocal frames, nonzero_frames
        stream = rtc.AudioStream(track, sample_rate=24000, num_channels=1)
        streams.append(stream)
        async for event in stream:
            frames += 1
            samples = np.frombuffer(event.frame.data, dtype=np.int16)
            if np.max(np.abs(samples.astype(np.int32))) > 100:
                nonzero_frames += 1

    @listener.on("track_subscribed")
    def on_track(track, publication, participant):
        if track.kind == rtc.TrackKind.KIND_AUDIO:
            audio_tasks.append(asyncio.create_task(receive_audio(track)))

    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=40)) as client:

        async def request(path: str, method="GET", data=None):
            async with client.request(method, base + path, json=data) as response:
                body = await response.json()
                if response.status >= 400:
                    raise RuntimeError(
                        f"{method} {path}: HTTP {response.status}: {body}"
                    )
                return body

        async def wait_for(predicate, label: str, timeout=90):
            deadline = time.monotonic() + timeout
            while time.monotonic() < deadline:
                state = await request(f"/calls/{call_id}")
                if state["error"]:
                    raise RuntimeError(f"Agent error: {state['error']}")
                if predicate(state):
                    return state
                await asyncio.sleep(0.5)
            raise TimeoutError(f"Timed out waiting for {label}")

        try:
            created = await request("/calls", "POST", sample)
            call_id = created["callId"]
            print(f"Created real LiveKit call: {call_id}; language={language}")
            await listener.connect(created["livekitUrl"], created["callerToken"])
            query = parse_qs(urlsplit(created["officeJoinUrl"]).query)
            await office.connect(created["livekitUrl"], query["token"][0])
            if audio_office:
                source = rtc.AudioSource(24000, 1)
                track = rtc.LocalAudioTrack.create_audio_track(
                    "office-microphone", source
                )
                options = rtc.TrackPublishOptions(
                    source=rtc.TrackSource.SOURCE_MICROPHONE
                )
                await office.local_participant.publish_track(track, options)
            await wait_for(
                lambda state: state["status"] == "in_progress"
                and any(item["speaker"] == "agent" for item in state["transcript"])
                and nonzero_frames > 10,
                "agent greeting transcript and non-silent listen-in audio",
            )
            print(
                f"Agent joined and spoke: {nonzero_frames} non-silent received audio frames."
            )
            if ask_unknown:
                office_question = (
                    "その候補地の燃料の最大貯蔵量は何リットルですか。"
                    if japanese
                    else "What is the exact maximum fuel storage quantity for this site, in liters?"
                )
                await office.local_participant.send_text(
                    office_question, topic="lk.chat"
                )
                unknown_reply = await wait_for(
                    lambda state: any(
                        item["speaker"] == "agent"
                        and (
                            ("確認" in item["text"] and "連絡" in item["text"])
                            if japanese
                            else "confirm" in item["text"].lower()
                            and "get back" in item["text"].lower()
                        )
                        for item in state["transcript"]
                    ),
                    "unknown-site-fact response",
                )
                assert unknown_reply["answers"] == [], (
                    "Office's question was wrongly recorded as an answer"
                )
                print(
                    "Unknown fuel quantity: agent promised to confirm, without inventing a quantity."
                )
            for index, text in enumerate(office_answers):
                if early_end and index > 0:
                    break
                if audio_office:
                    path = ROOT / ".run" / f"office-{call_id}-{index}.wav"
                    voice = "Kyoko" if japanese else "Samantha"
                    process = await asyncio.create_subprocess_exec(
                        "say",
                        "-v",
                        voice,
                        "-r",
                        "160",
                        "-o",
                        str(path),
                        "--file-format=WAVE",
                        "--data-format=LEI16@24000",
                        text,
                        stdout=asyncio.subprocess.DEVNULL,
                        stderr=asyncio.subprocess.PIPE,
                    )
                    _, error = await process.communicate()
                    if process.returncode:
                        raise RuntimeError(
                            f"Office audio synthesis failed: {error.decode()}"
                        )
                    try:
                        with wave.open(str(path), "rb") as audio:
                            assert audio.getframerate() == 24000
                            assert (
                                audio.getnchannels() == 1 and audio.getsampwidth() == 2
                            )
                            while data := audio.readframes(480):
                                await source.capture_frame(
                                    rtc.AudioFrame(
                                        data=data,
                                        sample_rate=24000,
                                        num_channels=1,
                                        samples_per_channel=len(data) // 2,
                                    )
                                )
                        await source.wait_for_playout()
                    finally:
                        path.unlink(missing_ok=True)
                else:
                    await office.local_participant.send_text(text, topic="lk.chat")
                state = await wait_for(
                    lambda state: len(state["answers"]) > index,
                    f"record_answer for question {index + 1}",
                )
                print(
                    f"Answer {index + 1} recorded: {state['answers'][index]['matches_prediction']}"
                )
                if index < len(office_answers) - 1 and not early_end:
                    last_office = max(
                        item["t"]
                        for item in state["transcript"]
                        if item["speaker"] == "office"
                    )
                    keyword = (
                        ("資料" if index == 0 else "燃料")
                        if japanese
                        else ("document" if index == 0 else "fuel")
                    )
                    await wait_for(
                        lambda state: any(
                            item["speaker"] == "agent"
                            and item["t"] > last_office
                            and keyword in item["text"].lower()
                            and any(
                                marker in item["text"]
                                for marker in ("?", "？", "か。", "か？")
                            )
                            for item in state["transcript"]
                        ),
                        f"next spoken question about {keyword}",
                    )
            if early_end:
                state = await request(f"/calls/{call_id}/end", "POST")
            else:
                state = await wait_for(
                    lambda state: state["status"] == "ended",
                    "finish_call and goodbye",
                    90,
                )
                state = await request(f"/calls/{call_id}/end", "POST")
            assert state["summary"].strip(), "Missing summary"
            assert len(state["answers"]) == (1 if early_end else 3), state
            assert all(
                answer["question_id"] == sample["questions"][i]["id"]
                for i, answer in enumerate(state["answers"])
            ), "Answers out of question order"
            assert any(item["speaker"] == "office" for item in state["transcript"])
            assert state["status"] == "ended"
            assert caption_chunks > 0, (
                "No live captions received by the listen-only participant"
            )
            saved = json.loads((ROOT / "calls" / f"{call_id}.json").read_text())
            assert saved["answers"] == state["answers"]
            assert saved["summary"] == state["summary"]
            report = {
                "callId": call_id,
                "livekit_url": created["livekitUrl"],
                "language": language,
                "office_input": (
                    "Synthesized macOS speech published as LiveKit microphone audio"
                    if audio_office
                    else "LiveKit lk.chat text stream"
                ),
                "audio_frames_received": frames,
                "non_silent_audio_frames": nonzero_frames,
                "live_caption_chunks_received": caption_chunks,
                "fallback": saved["fallback"],
                "early_end": early_end,
                "unknown_fact_checked": ask_unknown,
                "result": state,
            }
            report_path = (
                ROOT
                / ".run"
                / f"verification-{language}{'-early' if early_end else ''}{'-audio' if audio_office else ''}.json"
            )
            report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2))
            print(json.dumps(report, ensure_ascii=False, indent=2))
        finally:
            if call_id:
                await request(f"/calls/{call_id}/end", "POST")
            await office.disconnect()
            await listener.disconnect()
            if source:
                await source.aclose()
            for stream in streams:
                await stream.aclose()
            for task in audio_tasks:
                task.cancel()
            for task in caption_tasks:
                task.cancel()
            await asyncio.gather(*audio_tasks, *caption_tasks, return_exceptions=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:8787")
    parser.add_argument("--language", choices=("ja", "en"), default="ja")
    parser.add_argument("--early-end", action="store_true")
    parser.add_argument("--audio-office", action="store_true")
    parser.add_argument("--ask-unknown", action="store_true")
    args = parser.parse_args()
    asyncio.run(
        verify(
            args.base,
            args.language,
            args.early_end,
            args.audio_office,
            args.ask_unknown,
        )
    )
