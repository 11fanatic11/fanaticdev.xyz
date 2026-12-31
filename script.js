document.getElementById("year").textContent = Math.max(2027, new Date().getFullYear());

// Click-to-copy server IPs
const toast = document.getElementById("toast");
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const ip = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(ip);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = ip;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const hint = btn.querySelector(".ip-hint");
    btn.classList.add("copied");
    hint.textContent = "Copied!";
    showToast(`Copied ${ip}`);
    setTimeout(() => {
      btn.classList.remove("copied");
      hint.textContent = "Copy";
    }, 1800);
  });
});

// Live server status via mcsrvstat.us
async function loadServerStatus() {
  const cards = [...document.querySelectorAll(".server[data-host]")];
  const counts = await Promise.all(cards.map(async (card) => {
    const status = card.querySelector("[data-status]");
    try {
      const res = await fetch(`https://api.mcsrvstat.us/3/${card.dataset.host}`);
      const data = await res.json();
      if (!data.online) {
        status.textContent = "Offline";
        status.className = "status offline";
        return 0;
      }
      status.textContent = "Online";
      status.className = "status online";
      card.querySelector("[data-players]").textContent = `${data.players.online}/${data.players.max}`;
      const ver = card.querySelector("[data-version]");
      if (ver && data.version) ver.textContent = data.version.replace(/^Paper\s*/i, "");
      if (data.icon) card.querySelector(".server-icon").src = data.icon;
      return data.players.online;
    } catch {
      status.textContent = "Unknown";
      status.className = "status";
      return 0;
    }
  }));
  document.getElementById("fact-online").textContent = counts.reduce((a, b) => a + b, 0);
}

loadServerStatus();
