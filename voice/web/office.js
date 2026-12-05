"use strict";

(() => {
  const params = new URLSearchParams(location.search);
  const roomName = params.get("room");
  const token = params.get("token");
  const callId = roomName?.replace(/^pika-/, "");
  // Keep the short-lived participant invitation out of subsequent referrers.
  history.replaceState(null, "", `/office?room=${encodeURIComponent(roomName || "")}`);
  const answer = document.getElementById("answer");
  const hangup = document.getElementById("hangup");
  const sendText = document.getElementById("send-text");
  const status = document.getElementById("status");
  let room;
  let stopPolling;

  if (!callId || !token) {
    PikaVoice.showError(new Error("Missing office invitation. Open the original office join link."));
    answer.disabled = true;
    hangup.disabled = true;
    return;
  }

  stopPolling = PikaVoice.poll(callId, (state) => {
    if (state.status === "ended") {
      status.textContent = "Call ended";
      answer.disabled = hangup.disabled = sendText.disabled = true;
      if (room) room.disconnect();
    }
  });

  answer.onclick = async () => {
    answer.disabled = true;
    document.getElementById("error").textContent = "";
    try {
      if (!window.isSecureContext || !navigator.mediaDevices) {
        throw new Error("Microphone access requires HTTPS (trust the local certificate) or localhost.");
      }
      const state = await PikaVoice.request(`/calls/${callId}`);
      if (state.status === "ended") throw new Error("This call has already ended.");
      status.textContent = "Connecting and requesting microphone permission…";
      room = PikaVoice.createRoom();
      await room.startAudio();
      const health = await PikaVoice.request("/health");
      // Acquire the mic before joining, so the agent cannot speak before permission succeeds.
      const track = await LivekitClient.createLocalAudioTrack({
        echoCancellation: true, noiseSuppression: true, autoGainControl: true,
      });
      try {
        await room.connect(health.livekitUrl, token);
        await room.localParticipant.publishTrack(track);
      } catch (error) {
        track.stop();
        throw error;
      }
      status.textContent = "Connected — speak as the office";
      sendText.disabled = false;
      room.on(LivekitClient.RoomEvent.Disconnected, () => {
        status.textContent = "Disconnected";
        sendText.disabled = true;
      });
    } catch (error) {
      PikaVoice.showError(error);
      if (room) await room.disconnect();
      answer.disabled = false;
      status.textContent = "Could not answer";
    }
  };

  hangup.onclick = async () => {
    hangup.disabled = true;
    status.textContent = "Ending call and saving the inquiry result…";
    try {
      await PikaVoice.request(`/office/${callId}/end`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (room) await room.disconnect();
      sendText.disabled = true;
      status.textContent = "Call ended";
    } catch (error) {
      PikaVoice.showError(error);
      hangup.disabled = false;
    }
  };

  sendText.onclick = async () => {
    const field = document.getElementById("text-answer");
    if (!field.value.trim() || !room) return;
    sendText.disabled = true;
    try {
      await room.localParticipant.sendText(field.value, { topic: "lk.chat" });
      field.value = "";
    } catch (error) {
      PikaVoice.showError(error);
    } finally {
      sendText.disabled = false;
    }
  };

  window.addEventListener("pagehide", () => {
    stopPolling();
    if (room) room.disconnect();
  });
})();
