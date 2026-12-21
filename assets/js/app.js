(() => {
  "use strict";

  const form = document.getElementById("volume-form");
  const urlInput = document.getElementById("volume-url");
  const message = document.getElementById("form-message");
  const resultsPanel = document.getElementById("results-panel");
  const currentYear = document.getElementById("current-year");

  if (currentYear) currentYear.textContent = new Date().getFullYear();

  function isHttpUrl(value) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.textContent = "";

    const url = urlInput.value.trim();
    if (!url) {
      message.textContent = "Introduce la URL pública del volumen OJS.";
      urlInput.focus();
      return;
    }
    if (!isHttpUrl(url)) {
      message.textContent = "La dirección debe comenzar por http:// o https://.";
      urlInput.focus();
      return;
    }

    resultsPanel.hidden = false;
    resultsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.getElementById("results-message").textContent =
      `URL recibida: ${url}. La extracción de artículos se incorporará en la etapa 2.`;
  });

  urlInput.addEventListener("input", () => {
    if (message.textContent) message.textContent = "";
  });
})();
