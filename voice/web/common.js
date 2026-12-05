"use strict";

window.PikaVoice = {
  async request(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail));
    }
    return body;
  },

  showError(error) {
    document.getElementById("error").textContent = error.message || String(error);
  },

  renderTranscript(transcript) {
    const container = document.getElementById("captions");
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    container.replaceChildren();
    for (const entry of transcript) {
      const line = document.createElement("div");
      line.className = "caption";
      const speaker = document.createElement("strong");
      speaker.textContent = entry.speaker === "agent" ? "PikaSite AI: " : "Office: ";
      line.append(speaker, document.createTextNode(entry.text));
      container.append(line);
    }
    if (nearBottom) container.scrollTop = container.scrollHeight;
  },

  createRoom() {
    const { Room, RoomEvent, Track } = LivekitClient;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    let live = document.getElementById("live-caption");
    if (!live) {
      live = document.createElement("div");
      live.id = "live-caption";
      live.className = "caption";
      live.setAttribute("aria-live", "polite");
      document.getElementById("captions").before(live);
    }
    room.registerTextStreamHandler("lk.transcription", async (reader, participant) => {
      const label = participant.identity.startsWith("agent-") ? "PikaSite AI: " : "Office: ";
      let text = "";
      try {
        for await (const chunk of reader) {
          text += chunk;
          live.textContent = label + text;
        }
      } catch (error) {
        PikaVoice.showError(new Error(`Live captions interrupted: ${error.message}`));
      }
    });
    room.on(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind !== Track.Kind.Audio) return;
      const element = track.attach();
      element.autoplay = true;
      element.controls = true;
      document.getElementById("audio").append(element);
      element.play().catch(() => {
        document.getElementById("enable-audio").hidden = false;
      });
    });
    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      for (const element of track.detach()) element.remove();
    });
    room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
      document.getElementById("enable-audio").hidden = room.canPlaybackAudio;
    });
    document.getElementById("enable-audio").onclick = () => {
      room.startAudio().catch(PikaVoice.showError);
    };
    return room;
  },

  poll(callId, onState) {
    let stopped = false;
    let timer;
    const tick = async () => {
      try {
        const state = await PikaVoice.request(`/calls/${callId}`);
        PikaVoice.renderTranscript(state.transcript);
        onState(state);
        if (state.error) PikaVoice.showError(new Error(state.error));
        if (state.status === "ended") stopped = true;
      } catch (error) {
        PikaVoice.showError(error);
      }
      if (!stopped) timer = setTimeout(tick, 600);
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  },
};
