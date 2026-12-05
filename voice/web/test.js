"use strict";

(() => {
  const call = document.getElementById("call");
  const end = document.getElementById("end");
  const status = document.getElementById("status");
  let callId;
  let room;
  let stopPolling;

  const codeLabel = document.getElementById("code-label");
  PikaVoice.request("/health").then(health => { codeLabel.hidden = !health.accessCodeRequired; }).catch(PikaVoice.showError);
  const headers = () => codeLabel.hidden ? {} : { "X-Pika-Access-Code": document.getElementById("code").value };

  call.onclick = async () => {
    call.disabled = true;
    document.getElementById("error").textContent = "";
    document.getElementById("office-link").replaceChildren();
    PikaVoice.renderTranscript([]);
    document.getElementById("result").textContent = "{}";
    try {
      const language = document.getElementById("language").value;
      const japanese = language === "ja";
      const request = {
        office: japanese ? "印西地区消防組合（デモ）" : "Inzai fire department (demo)",
        division: japanese ? "予防課" : "Fire prevention division",
        topic: japanese ? "設備の火災対策" : "fire safety",
        language,
        site: {
          greeting: japanese ? "こんにちは、データセンター開発会社の用地企画担当のAIアシスタントです。" : "Hello, I’m an AI assistant for a data center developer’s site planning team.",
          purpose: japanese ? "印西市でデータセンターを検討しており、先に設備の火災対策について伺いたいです。" : "We’re considering a data center in Inzai and want to check fire safety before we go further.",
          closing: japanese ? "資料はどなたにお送りすればよいでしょうか。" : "Who should we send our documents to?",
        },
        questions: [
          { id: "consultation", text: japanese ? "設計を始める前に消防への相談が必要ですか。" : "Should we meet with you before starting design?", prediction: japanese ? "設計前の相談が必要" : "A meeting is needed before design." },
          { id: "documents", text: japanese ? "最初の相談には何を持参すればよいですか。" : "What should we bring to the first meeting?", prediction: null },
          { id: "fuel", text: japanese ? "発電機の燃料について何をお伝えすればよいですか。" : "What do you need to know about the generator fuel?", prediction: japanese ? "燃料の種類と量の確認が必要" : "Fuel type and amount must be confirmed." },
        ],
        documents: [{ name: "Preliminary site plan", available: true, contents_provided: false }],
      };
      status.textContent = "Creating confirmed browser call…";
      const created = await PikaVoice.request("/calls", { method: "POST", headers: headers(), body: JSON.stringify(request) });
      callId = created.callId;
      end.disabled = false;
      const link = document.createElement("a");
      link.href = created.officeJoinUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open office page — teammate answers here";
      document.getElementById("office-link").append(link);
      room = PikaVoice.createRoom();
      await room.startAudio();
      await room.connect(created.livekitUrl, created.callerToken);
      status.textContent = "Ringing — waiting for the office teammate";
      if (stopPolling) stopPolling();
      stopPolling = PikaVoice.poll(callId, (state) => {
        status.textContent = state.status === "ringing" ? "Ringing — waiting for office Answer" : state.status === "in_progress" ? "Call in progress (listen-only)" : "Call ended — inquiry result saved";
        document.getElementById("result").textContent = JSON.stringify(state, null, 2);
        if (state.status === "ended") {
          end.disabled = true;
          call.disabled = false;
          room.disconnect();
        }
      });
    } catch (error) {
      PikaVoice.showError(error);
      status.textContent = "Call could not start";
      call.disabled = false;
      if (callId) {
        try {
          await PikaVoice.request(`/calls/${callId}/end`, { method: "POST", headers: headers() });
        } catch (endError) {
          PikaVoice.showError(endError);
        }
      }
      if (room) await room.disconnect();
    }
  };

  end.onclick = async () => {
    end.disabled = true;
    status.textContent = "Ending call and saving structured results…";
    try {
      const state = await PikaVoice.request(`/calls/${callId}/end`, { method: "POST", headers: headers() });
      document.getElementById("result").textContent = JSON.stringify(state, null, 2);
    } catch (error) {
      PikaVoice.showError(error);
      end.disabled = false;
    }
  };

  window.addEventListener("pagehide", () => {
    if (stopPolling) stopPolling();
    if (room) room.disconnect();
  });
})();
