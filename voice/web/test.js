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
        topic: japanese ? "データセンター候補地の消防事前相談" : "Preliminary fire-safety consultation for a proposed data center",
        language,
        site: {
          name: "Inzai demo candidate A", municipality: "Inzai, Chiba, Japan",
          proposed_use: "Data center", generators: "Planned; specifications unknown",
          fuel_quantity: "Not yet finalized", developer: "PikaSite demo developer",
        },
        questions: [
          { id: "consultation", text: japanese ? "この候補地でデータセンターを計画する場合、設計前に消防の事前相談は必要でしょうか。" : "Is a preliminary fire department consultation needed before designing a data center at this site?", prediction: japanese ? "設計前の事前相談が必要" : "Consultation is needed before design." },
          { id: "documents", text: japanese ? "初回の事前相談には、どの資料を用意すればよろしいでしょうか。" : "Which documents should we prepare for the initial consultation?", prediction: null },
          { id: "fuel", text: japanese ? "非常用発電機の燃料について、危険物の確認に必要な情報を教えていただけますでしょうか。" : "What information is needed to assess hazardous-material requirements for backup-generator fuel?", prediction: japanese ? "燃料の種類と最大貯蔵量の確認が必要" : "Fuel type and maximum storage quantity must be confirmed." },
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
