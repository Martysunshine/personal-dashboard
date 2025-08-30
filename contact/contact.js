// Contact form logic — uses Web3Forms to send email without exposing your address
// Docs: https://web3forms.com (free tier works; email stays private)

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const form = $("#contactForm");
  const status = $("#formStatus");
  const filesInput = $("#attachments");
  const fileList = $("#fileList");
  const sendBtn = $("#sendBtn");
  const accessKeyInput = $("#wf_access_key");

  // Load access key provided in contact/config.js
  accessKeyInput.value = (window.WEB3FORMS_ACCESS_KEY || "").trim();

  // Enforce max 3 files + small preview list
  filesInput.addEventListener("change", () => {
    const files = Array.from(filesInput.files);
    if (files.length > 3) {
      status.textContent = "You can attach at most 3 files.";
      filesInput.value = "";
      fileList.innerHTML = "";
      return;
    }
    fileList.innerHTML = files.map(f => `<li>${f.name}</li>`).join("");
    status.textContent = "";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    const hp = $("#hp_company").value;
    if (hp) return; // bot trap triggered

    // Basic validation
    const name = $("#name").value.trim();
    const email = $("#email").value.trim();
    const message = $("#message").value.trim();
    if (!name || !email || !message) {
      status.textContent = "Please fill name, email and message.";
      return;
    }
    if (!accessKeyInput.value) {
      status.textContent = "Missing Web3Forms access key. Open contact/config.js and add your key.";
      return;
    }

    // Build multipart form data
    const fd = new FormData(form);

    // Add a subject for your inbox (optional, helps sorting)
    fd.append("subject", `Dashboard Contact: ${name}`);

    // You can set "from_name" to show in notifications
    fd.append("from_name", name);

    // Strictly limit files to first 3 even if browser allowed more
    const files = Array.from(filesInput.files).slice(0, 3);
    // Clear any existing 'attachments' entries (some browsers add all automatically)
    fd.delete("attachments");
    files.forEach(f => fd.append("attachments", f, f.name));

    // Disable button while sending
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: fd
      });
      const data = await res.json();
console.log('Web3Forms response:', data);
status.textContent = data.success ? "✅ Message sent!" : `❌ ${data.message || "Sending failed."}`;

      if (data.success) {
        status.textContent = "✅ Message sent! I’ll get back to you soon.";
        form.reset();
        fileList.innerHTML = "";
      } else {
        status.textContent = "❌ Sending failed. Please try again in a minute.";
        console.error("Web3Forms error:", data);
      }
    } catch (err) {
      status.textContent = "❌ Network error. Please check your connection and try again.";
      console.error(err);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send Message";
    }
  });
})();
