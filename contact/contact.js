// Contact form logic — Web3Forms (no file uploads)
(function () {
  const $ = (s, el = document) => el.querySelector(s);

  const form   = $("#contactForm");
  const status = $("#formStatus");
  const sendBtn = $("#sendBtn");
  const resetBtn = $("#resetBtn");

  // Clear status and re-enable button on reset
  form.addEventListener("reset", () => {
    setTimeout(() => {
      status.textContent = "Form cleared.";
      sendBtn.disabled = false;
      sendBtn.textContent = "Send Message";
    }, 0);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";

    // spam trap
    const hp = form.querySelector('input[name="company"]')?.value || "";
    if (hp) return;

    // basic validation
    const name = $("#name")?.value.trim();
    const email = $("#email")?.value.trim();
    const message = $("#message")?.value.trim();
    const accessKey = form.querySelector('input[name="access_key"]')?.value?.trim();

    if (!name || !email || !message) {
      status.textContent = "Please fill name, email and message.";
      return;
    }
    if (!accessKey) {
      status.textContent = "Missing Web3Forms access key.";
      return;
    }

    // Build data (no files)
    const fd = new FormData(form);
    fd.append("from_name", name);

    // UI: sending state
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: fd
      });

      const data = await res.json();
      console.log("Web3Forms response:", data);

      if (data.success) {
        status.textContent = "✅ Message sent! I’ll get back to you soon.";
        form.reset();
      } else {
        status.textContent = `❌ ${data.message || "Sending failed. Try again."}`;
      }
    } catch (err) {
      console.error(err);
      status.textContent = "❌ Network error. Please try again.";
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send Message";
    }
  });
})();
