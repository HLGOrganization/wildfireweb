
(function () {
  "use strict";
  const frame = document.getElementById("community-guide");
  const status = document.getElementById("guide-status");
  if (!frame || !status) return;

  fetch("assets/community/wildfire-guide.txt", { credentials: "same-origin" })
    .then(function (response) {
      if (!response.ok) throw new Error("Guide HTTP " + response.status);
      return response.text();
    })
    .then(function (html) {
      // Serve the community HTML as text so only the sandboxed frame can execute it.
      const policy = [
        "default-src 'none'", "script-src 'unsafe-inline'", "style-src 'unsafe-inline'",
        "img-src data: blob:", "font-src data:", "media-src data: blob:",
        "connect-src 'none'", "frame-src blob: data:", "object-src 'none'", "form-action 'none'", "base-uri 'none'"
      ].join("; ");
      if (!/<head(?:\s[^>]*)?>/i.test(html)) throw new Error("Missing head");
      frame.addEventListener("load", function () {
        status.hidden = true;
      }, { once: true });
      // A sandboxed srcdoc has no usable site hash. Route locally in the embedded copy;
      // the downloadable source stays byte-for-byte unchanged.
      const pageLinks = '  document.addEventListener("click", (event) => {\n' +
        '    const item = event.target.closest && event.target.closest(\'a[href^="#/"]\');\n' +
        '    if (!item) return;\n' +
        '    event.preventDefault();\n' +
        '    embedHash = item.getAttribute("href");\n' +
        '    renderPage();\n' +
        '  }, true);\n\n';
      const embedded = html
        .replace("  function parseHashPageId()", '  let embedHash = "";\n  function parseHashPageId()')
        .replaceAll("location.hash", "embedHash")
        .replace('history.replaceState(null, "", canonicalHash);', "embedHash = canonicalHash;")
        .replace("embedHash = nextHash;", "embedHash = nextHash; renderPage();")
        .replace("  init();", pageLinks + "  init();");
      frame.srcdoc = embedded.replace(/<head(?:\s[^>]*)?>/i, function (head) {
        return head + '<meta http-equiv="Content-Security-Policy" content="' + policy + '"><meta name="referrer" content="no-referrer">';
      });
      frame.hidden = false;
    })
    .catch(function () {
      status.hidden = true;
      const fallback = document.getElementById("guide-fallback");
      if (fallback) fallback.hidden = false;
    });
}());
