import { renderMarkdown } from "./markdown.js";

/**
 * Computes client-side local time greeting so the greeting always reflects
 * the user's exact local wall-clock time.
 */
export function getLocalGreeting(username = "Friend", date = new Date()) {
  const hour = date.getHours();
  const safeName = (username || "Friend").trim() || "Friend";

  if (hour >= 5 && hour < 12) {
    return {
      period: "morning",
      badge: "Morning Glow",
      icon: "🌅",
      headline: `Good Morning, ${safeName}`,
      subNote: "A fresh sunrise and endless possibilities await you today."
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      period: "afternoon",
      badge: "Afternoon Focus",
      icon: "☀️",
      headline: `Good Afternoon, ${safeName}`,
      subNote: "Keep your momentum gentle and steady through the afternoon."
    };
  }
  return {
    period: "evening",
    badge: hour >= 22 || hour < 5 ? "Peaceful Late Evening" : "Evening Calm",
    icon: "🌙",
    headline: `Good Evening, ${safeName}`,
    subNote: "Time to reflect, recharge, and enjoy calm company."
  };
}

export function createChatController({
  state,
  api,
  onAction,
  onConversationUpdated,
  onToast
}) {
  const els = {
    chatScroll: document.getElementById("chat-scroll"),
    messagesList: document.getElementById("messages-list"),
    welcomeStage: document.getElementById("welcome-stage"),
    promptStarters: document.getElementById("prompt-starters"),
    chatForm: document.getElementById("chat-form"),
    chatInput: document.getElementById("chat-input"),
    sendBtn: document.getElementById("send-btn"),
    voiceBtn: document.getElementById("voice-input-btn"),
    personaSelect: document.getElementById("persona-select"),
    moodChips: document.getElementById("mood-chips"),
    checkinStatus: document.getElementById("buddy-checkin-status"),
    conversationList: document.getElementById("conversation-list"),
    newChatBtn: document.getElementById("new-chat-btn")
  };

  let isSending = false;

  function scrollToBottom() {
    requestAnimationFrame(() => {
      els.chatScroll.scrollTop = els.chatScroll.scrollHeight;
    });
  }

  function renderConversationsSidebar() {
    els.conversationList.innerHTML = "";
    if (!state.conversations.length) {
      const empty = document.createElement("div");
      empty.className = "conv-item";
      empty.style.opacity = "0.6";
      empty.style.cursor = "default";
      empty.textContent = "No chats yet — say hi!";
      els.conversationList.appendChild(empty);
      return;
    }

    for (const conv of state.conversations) {
      const item = document.createElement("div");
      item.className = `conv-item${conv.id === state.activeConversationId ? " active" : ""}`;

      const titleSpan = document.createElement("span");
      titleSpan.className = "conv-title";
      titleSpan.textContent = conv.title || "New Conversation";

      const delBtn = document.createElement("button");
      delBtn.className = "conv-delete-btn";
      delBtn.title = "Delete chat";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await api.deleteConversation(conv.id);
        state.conversations = state.conversations.filter((c) => c.id !== conv.id);
        if (state.activeConversationId === conv.id) {
          state.activeConversationId = null;
          renderActiveConversation();
        }
        renderConversationsSidebar();
        onToast("Conversation deleted");
      });

      item.appendChild(titleSpan);
      item.appendChild(delBtn);
      item.addEventListener("click", () => {
        state.activeConversationId = conv.id;
        renderConversationsSidebar();
        renderActiveConversation();
      });

      els.conversationList.appendChild(item);
    }
  }

  function buildMessageRow(msg, isLastAssistant = false) {
    const row = document.createElement("div");
    row.className = `message-row ${msg.role}`;

    const avatar = document.createElement("div");
    avatar.className = `msg-avatar ${msg.role === "assistant" ? "assistant-avatar" : "user-avatar"}`;
    if (msg.role === "assistant") {
      avatar.innerHTML = '<img src="/favicon.svg" alt="Lumina" />';
    } else {
      avatar.textContent = (state.profile.username || "F").charAt(0).toUpperCase();
    }

    const content = document.createElement("div");
    content.className = "msg-content";

    const header = document.createElement("div");
    header.className = "msg-header";
    const sender = document.createElement("span");
    sender.className = "msg-sender";
    sender.textContent = msg.role === "assistant" ? "Lumina" : state.profile.username || "You";
    header.appendChild(sender);

    const body = document.createElement("div");
    body.className = "msg-body";
    body.innerHTML =
      msg.role === "assistant" ? renderMarkdown(msg.content) : renderMarkdown(msg.content);

    // Wire copy buttons on code blocks
    body.querySelectorAll("[data-copy-code]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const codeText = btn.closest(".code-block-wrap")?.querySelector("code")?.textContent || "";
        await navigator.clipboard?.writeText(codeText).catch(() => {});
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1400);
      });
    });

    content.appendChild(header);
    content.appendChild(body);

    if (Array.isArray(msg.actions) && msg.actions.length) {
      const actionBar = document.createElement("div");
      actionBar.className = "msg-action-pills";
      for (const act of msg.actions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inline-launch-btn";
        btn.textContent = act.label;
        btn.addEventListener("click", () => onAction(act));
        actionBar.appendChild(btn);
      }
      content.appendChild(actionBar);
    }

    if (msg.role === "assistant") {
      const tools = document.createElement("div");
      tools.className = "msg-footer-tools";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "msg-tool-btn";
      copyBtn.textContent = "Copy reply";
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard?.writeText(msg.content).catch(() => {});
        onToast("Reply copied to clipboard");
      });
      tools.appendChild(copyBtn);

      if (isLastAssistant) {
        const regenBtn = document.createElement("button");
        regenBtn.type = "button";
        regenBtn.className = "msg-tool-btn";
        regenBtn.textContent = "↻ Regenerate";
        regenBtn.addEventListener("click", () => {
          const conv = state.conversations.find((c) => c.id === state.activeConversationId);
          const lastUser = [...(conv?.messages || [])].reverse().find((m) => m.role === "user");
          if (lastUser) {
            sendMessage(lastUser.content);
          }
        });
        tools.appendChild(regenBtn);
      }

      content.appendChild(tools);
    }

    row.appendChild(avatar);
    row.appendChild(content);
    return row;
  }

  function renderActiveConversation() {
    const conv = state.conversations.find((c) => c.id === state.activeConversationId) || null;
    els.messagesList.innerHTML = "";

    const hasMessages = Boolean(conv && conv.messages && conv.messages.length);
    els.promptStarters.classList.toggle("hidden", hasMessages);

    if (!hasMessages) {
      return;
    }

    const msgs = conv.messages;
    msgs.forEach((msg, idx) => {
      const isLastAssistant = msg.role === "assistant" && idx === msgs.length - 1;
      els.messagesList.appendChild(buildMessageRow(msg, isLastAssistant));
    });
    scrollToBottom();
  }

  function appendTypingRow() {
    const row = document.createElement("div");
    row.className = "message-row assistant";
    row.innerHTML = `
      <div class="msg-avatar assistant-avatar"><img src="/favicon.svg" alt="Lumina" /></div>
      <div class="msg-content">
        <div class="msg-header"><span class="msg-sender">Lumina</span></div>
        <div class="typing-dots"><span></span><span></span><span></span></div>
      </div>
    `;
    els.messagesList.appendChild(row);
    scrollToBottom();
    return row;
  }

  async function animateAssistantStream(msg) {
    const row = buildMessageRow({ ...msg, content: "" }, true);
    const body = row.querySelector(".msg-body");
    els.messagesList.appendChild(row);

    const words = String(msg.content || "").split(/(\s+)/);
    let current = "";
    const stepSize = Math.max(2, Math.ceil(words.length / 26));

    for (let i = 0; i < words.length; i += stepSize) {
      current += words.slice(i, i + stepSize).join("");
      body.innerHTML = renderMarkdown(current);
      scrollToBottom();
      await new Promise((r) => setTimeout(r, 16));
    }

    // Re-render final full row cleanly so code copy buttons and actions attach properly
    row.replaceWith(buildMessageRow(msg, true));
    scrollToBottom();
  }

  async function sendMessage(rawText) {
    const text = String(rawText || "").trim();
    if (!text || isSending) return;
    isSending = true;
    els.sendBtn.disabled = true;
    els.promptStarters.classList.add("hidden");

    const tempUserMsg = { role: "user", content: text };
    els.messagesList.appendChild(buildMessageRow(tempUserMsg));
    const typingRow = appendTypingRow();

    try {
      const apiKey = localStorage.getItem("lumina_api_key") || "";
      const model = localStorage.getItem("lumina_model") || "";
      const res = await api.sendChat({
        conversationId: state.activeConversationId,
        message: text,
        persona: state.profile.persona,
        provider: state.profile.provider,
        apiKey,
        model
      });

      typingRow.remove();

      if (res.warning) {
        onToast(res.warning);
      }

      const conv = res.conversation;
      state.activeConversationId = conv.id;
      const idx = state.conversations.findIndex((c) => c.id === conv.id);
      if (idx >= 0) {
        state.conversations[idx] = conv;
      } else {
        state.conversations.unshift(conv);
      }

      renderConversationsSidebar();
      await animateAssistantStream(res.assistantMessage);
      onConversationUpdated();
    } catch (err) {
      typingRow.remove();
      onToast(err.message || "Could not send message");
    } finally {
      isSending = false;
      els.sendBtn.disabled = false;
    }
  }

  function syncMoodUI() {
    const todayMood = state.todayCheckIn?.mood || null;
    els.moodChips.querySelectorAll(".mood-chip").forEach((chip) => {
      chip.classList.toggle("selected", chip.dataset.mood === todayMood);
    });
    if (todayMood) {
      els.checkinStatus.textContent = `Checked in today as "${todayMood}". Feel free to share more anytime!`;
    } else {
      els.checkinStatus.textContent =
        "Tap how you're feeling today or chat freely below — I'm always here for you!";
    }
  }

  function bindEvents() {
    els.chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = els.chatInput.value;
      if (!val.trim()) return;
      els.chatInput.value = "";
      els.chatInput.style.height = "auto";
      sendMessage(val);
    });

    els.chatInput.addEventListener("input", () => {
      els.chatInput.style.height = "auto";
      els.chatInput.style.height = `${Math.min(els.chatInput.scrollHeight, 160)}px`;
    });

    els.chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        els.chatForm.requestSubmit();
      }
    });

    els.promptStarters.querySelectorAll(".starter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        sendMessage(pill.dataset.prompt);
      });
    });

    els.newChatBtn.addEventListener("click", () => {
      state.activeConversationId = null;
      renderConversationsSidebar();
      renderActiveConversation();
      onAction({ type: "switch_view", view: "chat" });
      els.chatInput.focus();
    });

    els.personaSelect.addEventListener("change", async () => {
      const persona = els.personaSelect.value;
      state.profile.persona = persona;
      await api.updateProfile({ persona });
      onToast(`Switched mode to ${els.personaSelect.options[els.personaSelect.selectedIndex].text}`);
    });

    els.moodChips.querySelectorAll(".mood-chip").forEach((chip) => {
      chip.addEventListener("click", async () => {
        const mood = chip.dataset.mood;
        const emoji = chip.dataset.emoji;
        const result = await api.submitCheckIn({ mood });
        state.todayCheckIn = result.entry;
        state.streak = result.streak;
        if (!state.recentCheckIns.some((c) => c.dateKey === result.entry.dateKey)) {
          state.recentCheckIns.unshift(result.entry);
        } else {
          state.recentCheckIns = state.recentCheckIns.map((c) =>
            c.dateKey === result.entry.dateKey ? result.entry : c
          );
        }
        syncMoodUI();
        onConversationUpdated();

        // Also show interactive buddy response right in the message feed
        const replyText = chip.dataset.reply || `${emoji} I'm ${mood.toLowerCase()} today!`;
        await sendMessage(replyText);
      });
    });

    // Optional Voice Input
    els.voiceBtn.addEventListener("click", () => {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        onToast("Voice dictation is not supported in this browser.");
        return;
      }
      const recognition = new SpeechRec();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      onToast("Listening... speak now");
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          els.chatInput.value = `${els.chatInput.value} ${transcript}`.trim();
          els.chatInput.focus();
        }
      };
      recognition.onerror = () => {
        onToast("Could not capture voice input.");
      };
      recognition.start();
    });
  }

  bindEvents();

  return {
    renderConversationsSidebar,
    renderActiveConversation,
    syncMoodUI,
    sendMessage
  };
}
