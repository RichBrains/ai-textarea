(function () {
  if (window.AITextareaModalInitialized) return;
  window.AITextareaModalInitialized = true;
  let active = null; // { textarea, endpoint, token, actions }
  let elements = null; // modal refs

  function qsa(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }
  function el(tag, cls) {
    const x = document.createElement(tag);
    if (cls) x.className = cls;
    return x;
  }

  function ensureToolbar(textarea) {
    const id =
      textarea.id || "ai_textarea_" + Math.random().toString(36).slice(2);
    textarea.id = id;

    const wrapper =
      textarea.closest(".form-group, .form-row, .mb-3, .form-control") ||
      textarea.parentElement;
    if (
      wrapper.querySelector('.ai-textarea-toolbar [data-target="' + id + '"]')
    )
      return;

    const bar = el("div", "ai-textarea-toolbar");
    const btn = el("button", "ai-textarea-btn");
    btn.type = "button";
    btn.textContent = "✨ AI";
    btn.setAttribute("data-target", id);
    btn.addEventListener("click", () => openModal(textarea));
    bar.appendChild(btn);
    textarea.insertAdjacentElement("afterend", bar);
  }

  function buildModalOnce() {
    if (elements) return;
    const overlay = el("div", "ai-textarea-overlay");
    overlay.id = "ai-textarea-overlay";
    const modal = el("div", "ai-textarea-modal");
    modal.id = "ai-textarea-modal";
    const dialog = el("div", "ai-textarea-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "ai-textarea-title");

    const header = el("div", "ai-textarea-header");
    const title = el("div", "ai-textarea-title");
    title.id = "ai-textarea-title";
    title.textContent = "AI Assistant";
    const close = el("button", "ai-textarea-close");
    close.type = "button";
    close.innerHTML = "\u2715";
    close.addEventListener("click", closeModal);
    header.appendChild(title);
    header.appendChild(close);

    const body = el("div", "ai-textarea-body");

    const rowActions = el("div", "ai-textarea-row");
    const labelActions = el("div", "ai-textarea-label");
    labelActions.textContent = "Quick actions";
    const chipbar = el("div", "ai-textarea-chipbar");
    chipbar.id = "ai-textarea-chipbar";
    rowActions.appendChild(labelActions);
    rowActions.appendChild(chipbar);

    const rowPrompt = el("div", "ai-textarea-row");
    const labelPrompt = el("label", "ai-textarea-label");
    labelPrompt.setAttribute("for", "ai-textarea-prompt");
    labelPrompt.textContent = "Custom prompt";
    const inputPrompt = el("input", "ai-textarea-input");
    inputPrompt.id = "ai-textarea-prompt";
    inputPrompt.type = "text";
    inputPrompt.placeholder = "e.g., Make it more friendly";
    rowPrompt.appendChild(labelPrompt);
    rowPrompt.appendChild(inputPrompt);

    const rowResult = el("div", "ai-textarea-row");
    rowResult.id = "ai-textarea-result-row";
    rowResult.classList.add("ai-textarea-hidden");
    const labelResult = el("div", "ai-textarea-label");
    labelResult.textContent = "Result";
    const result = el("textarea", "ai-textarea-result");
    result.id = "ai-textarea-result";
    result.setAttribute("readonly", "readonly");
    rowResult.appendChild(labelResult);
    rowResult.appendChild(result);

    const status = el("div", "ai-textarea-status");
    status.id = "ai-textarea-status";

    body.appendChild(rowActions);
    body.appendChild(rowPrompt);
    body.appendChild(rowResult);
    body.appendChild(status);

    const footer = el("div", "ai-textarea-footer");
    const btnGenerate = el("button", "ai-textarea-btn ai-textarea-btn-primary");
    btnGenerate.textContent = "Generate";
    btnGenerate.type = "button";
    const btnReplace = el("button", "ai-textarea-btn");
    btnReplace.textContent = "Replace original";
    btnReplace.type = "button";
    btnReplace.disabled = true;
    const btnCopy = el("button", "ai-textarea-btn ai-textarea-btn-ghost");
    btnCopy.textContent = "Copy";
    btnCopy.type = "button";
    btnCopy.disabled = true;
    const btnCancel = el("button", "ai-textarea-btn");
    btnCancel.textContent = "Cancel";
    btnCancel.type = "button";

    footer.appendChild(btnCancel);
    footer.appendChild(btnCopy);
    footer.appendChild(btnReplace);
    footer.appendChild(btnGenerate);

    dialog.appendChild(header);
    dialog.appendChild(body);
    dialog.appendChild(footer);
    modal.appendChild(dialog);

    document.body.appendChild(overlay);
    document.body.appendChild(modal);

    // Save refs
    elements = {
      overlay,
      modal,
      dialog,
      inputPrompt,
      chipbar,
      rowResult,
      result,
      status,
      btnGenerate,
      btnReplace,
      btnCopy,
      btnCancel,
      close,
    };

    // Listeners
    overlay.addEventListener("click", closeModal);
    btnCancel.addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("ai-textarea-open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }
      if (e.key === "Tab") trapFocus(e);
    });

    btnGenerate.addEventListener("click", onGenerate);
    btnReplace.addEventListener("click", () => {
      if (active && elements.result.value) {
        active.textarea.value = elements.result.value;
        closeModal();
      }
    });
    btnCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(elements.result.value || "");
        flash("Copied to clipboard");
      } catch {
        flash("Copy failed");
      }
    });
  }

  function trapFocus(e) {
    const focusables = qsa(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      elements.dialog,
    ).filter((x) => !x.disabled && x.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0],
      last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  }

  function openModal(textarea) {
    buildModalOnce();
    active = {
      textarea,
      endpoint: textarea.dataset.aiEndpoint,
      token: textarea.dataset.aiCsrf,
      actions: JSON.parse(textarea.dataset.aiActions || "[]"),
    };

    // Build chips
    elements.chipbar.innerHTML = "";
    let currentAction = "";
    active.actions.forEach((a) => {
      const chip = el("button", "ai-textarea-chip");
      chip.type = "button";
      chip.textContent = a.replace(/_/g, " ");
      chip.setAttribute("data-action", a);
      chip.addEventListener("click", () => {
        currentAction = currentAction === a ? "" : a;
        qsa(".ai-textarea-chip", elements.chipbar).forEach((c) =>
          c.classList.toggle(
            "ai-textarea-active",
            c.getAttribute("data-action") === currentAction,
          ),
        );
      });
      elements.chipbar.appendChild(chip);
    });
    elements.inputPrompt.value = "";
    elements.result.value = "";
    elements.rowResult.classList.add("ai-textarea-hidden");
    elements.status.textContent = "";
    elements.btnReplace.disabled = true;
    elements.btnCopy.disabled = true;

    // Store selected action on elements for use in onGenerate
    elements.chipbar.dataset.currentAction = "";

    // Hook to keep dataset in sync when clicking chips
    elements.chipbar.addEventListener(
      "click",
      function (e) {
        const t = e.target.closest(".ai-textarea-chip");
        if (!t) return;
        const val = t.getAttribute("data-action");
        elements.chipbar.dataset.currentAction = t.classList.contains(
          "ai-textarea-active",
        )
          ? val
          : "";
      },
      { once: true },
    );

    // Open
    elements.overlay.classList.add("ai-textarea-open");
    elements.modal.classList.add("ai-textarea-open");

    // Focus prompt
    setTimeout(() => elements.inputPrompt.focus(), 10);
  }

  function closeModal() {
    if (!elements) return;
    elements.overlay.classList.remove("ai-textarea-open");
    elements.modal.classList.remove("ai-textarea-open");
    active = null;
  }

  function setBusy(busy, msg) {
    elements.btnGenerate.disabled = busy;
    elements.status.innerHTML = busy
      ? ' <span class="ai-textarea-spinner"></span>' + (msg || "Working…")
      : msg || "";
  }

  async function onGenerate() {
    if (!active) return;
    const endpoint = active.endpoint;
    const token = active.token;
    const text = active.textarea.value;
    const prompt = elements.inputPrompt.value.trim();
    // determine current action
    const activeChip = qsa(
      ".ai-textarea-chip.ai-textarea-active",
      elements.chipbar,
    )[0];
    const action = activeChip ? activeChip.getAttribute("data-action") : null;

    if (!endpoint || !token) {
      flash("AI endpoint not configured");
      return;
    }
    if (!text) {
      flash("Textarea is empty");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token },
        body: JSON.stringify({ text, prompt, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (!data || typeof data.text !== "string")
        throw new Error("Invalid response");

      elements.result.value = data.text;
      elements.rowResult.classList.remove("ai-textarea-hidden");
      elements.btnReplace.disabled = false;
      elements.btnCopy.disabled = false;
      setBusy(false, "Ready");
    } catch (e) {
      console.error(e);
      setBusy(false, "AI error: " + e.message);
    }
  }

  function flash(message) {
    elements.status.textContent = message;
    setTimeout(() => {
      if (elements && elements.status.textContent === message)
        elements.status.textContent = "";
    }, 2000);
  }

  function initAll() {
    qsa('textarea[data-ai-enabled="1"]').forEach((t) => {
      ensureToolbar(t);
    });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();
