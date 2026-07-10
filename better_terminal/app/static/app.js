(() => {
  "use strict";

  const terminalElement = document.getElementById("terminal");
  const connectionElement = document.getElementById("connection");
  const connectionLabel = connectionElement.querySelector(".connection-label");
  const toastElement = document.getElementById("toast");
  const themeSetting = document.documentElement.dataset.theme;
  const lightMode = themeSetting === "light" ||
    (themeSetting === "auto" && window.matchMedia("(prefers-color-scheme: light)").matches);

  const palette = lightMode
    ? {
        background: "#fbfdff",
        foreground: "#263248",
        cursor: "#0891b2",
        cursorAccent: "#fbfdff",
        selectionBackground: "#67e8f966",
        black: "#172033",
        brightBlack: "#68758a",
        blue: "#2563eb",
        brightBlue: "#1d4ed8",
        cyan: "#0891b2",
        brightCyan: "#0e7490",
        green: "#16803c",
        brightGreen: "#15803d",
        magenta: "#9333ea",
        brightMagenta: "#7e22ce",
        red: "#dc2626",
        brightRed: "#b91c1c",
        white: "#d9e0ea",
        brightWhite: "#263248",
        yellow: "#a16207",
        brightYellow: "#854d0e",
      }
    : {
        background: "#0b0f18",
        foreground: "#dbe7f5",
        cursor: "#67e8f9",
        cursorAccent: "#0b0f18",
        selectionBackground: "#22d3ee55",
        black: "#111827",
        brightBlack: "#64748b",
        blue: "#60a5fa",
        brightBlue: "#93c5fd",
        cyan: "#67e8f9",
        brightCyan: "#a5f3fc",
        green: "#4ade80",
        brightGreen: "#86efac",
        magenta: "#c084fc",
        brightMagenta: "#d8b4fe",
        red: "#fb7185",
        brightRed: "#fda4af",
        white: "#cbd5e1",
        brightWhite: "#f8fafc",
        yellow: "#facc15",
        brightYellow: "#fde047",
      };

  const terminal = new Terminal({
    allowProposedApi: false,
    convertEol: true,
    cursorBlink: true,
    cursorStyle: "bar",
    fontFamily: '"Cascadia Code", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
    fontSize: window.BETTER_TERMINAL_FONT_SIZE || 15,
    fontWeight: "400",
    fontWeightBold: "650",
    letterSpacing: 0,
    lineHeight: 1.18,
    scrollback: 10000,
    theme: palette,
  });
  const fitAddon = new FitAddon.FitAddon();
  const linksAddon = new WebLinksAddon.WebLinksAddon();
  terminal.loadAddon(fitAddon);
  terminal.loadAddon(linksAddon);
  terminal.open(terminalElement);

  let socket;
  let toastTimer;
  let reconnectTimer;
  let copyTimer;
  const decoder = new TextDecoder();

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toastElement.textContent = message;
    toastElement.classList.add("visible");
    toastTimer = window.setTimeout(() => toastElement.classList.remove("visible"), 1900);
  }

  function setConnection(state, label) {
    connectionElement.dataset.state = state;
    connectionLabel.textContent = label;
  }

  function websocketUrl() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const basePath = window.location.pathname.endsWith("/")
      ? window.location.pathname
      : `${window.location.pathname}/`;
    return `${protocol}//${window.location.host}${basePath}ws`;
  }

  function send(payload) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  }

  function resize() {
    try {
      fitAddon.fit();
      send({ type: "resize", cols: terminal.cols, rows: terminal.rows });
    } catch (_error) {
      // The terminal may not be measurable while its sidebar panel is hidden.
    }
  }

  function connect() {
    window.clearTimeout(reconnectTimer);
    setConnection("connecting", "Connecting");
    socket = new WebSocket(websocketUrl());
    socket.binaryType = "arraybuffer";

    socket.addEventListener("open", () => {
      setConnection("open", "Connected");
      resize();
      terminal.focus();
    });

    socket.addEventListener("message", (event) => {
      if (event.data instanceof ArrayBuffer) {
        terminal.write(decoder.decode(event.data, { stream: true }));
      } else {
        terminal.write(event.data);
      }
    });

    socket.addEventListener("close", () => {
      setConnection("closed", "Reconnecting");
      reconnectTimer = window.setTimeout(connect, 1500);
    });

    socket.addEventListener("error", () => socket.close());
  }

  async function copySelection(quiet = false) {
    const selectedText = terminal.getSelection();
    if (!selectedText) {
      if (!quiet) showToast("Select some terminal text first");
      return false;
    }
    try {
      await navigator.clipboard.writeText(selectedText);
      if (!quiet) showToast("Copied to clipboard");
      return true;
    } catch (_error) {
      if (!quiet) showToast("Clipboard blocked — try Ctrl+Shift+C");
      return false;
    }
  }

  async function pasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        showToast("Clipboard is empty");
        return;
      }
      terminal.paste(text);
      terminal.focus();
      showToast("Pasted");
    } catch (_error) {
      showToast("Clipboard blocked — try Ctrl+Shift+V");
    }
  }

  async function selectAndCopyAll() {
    terminal.selectAll();
    if (await copySelection(true)) {
      showToast("All terminal output copied");
    } else {
      showToast("Output selected — press Ctrl+Shift+C to copy");
    }
    terminal.focus();
  }

  terminal.onData((data) => send({ type: "input", data }));
  terminal.onResize(({ cols, rows }) => send({ type: "resize", cols, rows }));
  terminal.onSelectionChange(() => {
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => copySelection(true), 80);
  });

  terminal.attachCustomKeyEventHandler((event) => {
    if (!(event.ctrlKey && event.shiftKey) || event.type !== "keydown") return true;
    switch (event.key.toLowerCase()) {
      case "c":
        copySelection();
        return false;
      case "v":
        pasteClipboard();
        return false;
      case "a":
        selectAndCopyAll();
        return false;
      default:
        return true;
    }
  });

  document.getElementById("copy").addEventListener("click", () => copySelection());
  document.getElementById("paste").addEventListener("click", pasteClipboard);
  document.getElementById("select-all").addEventListener("click", selectAndCopyAll);
  document.getElementById("clear").addEventListener("click", () => {
    terminal.clear();
    terminal.focus();
    showToast("Terminal cleared");
  });

  const resizeObserver = new ResizeObserver(() => window.requestAnimationFrame(resize));
  resizeObserver.observe(document.getElementById("terminal-wrap"));
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) window.setTimeout(resize, 50);
  });

  connect();
})();

