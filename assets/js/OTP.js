const inputs = Array.from(document.querySelectorAll(".otp-input"));
const hiddenInput = document.getElementById("otp_code");
const timerEl = document.getElementById("timer");
const resendBtn = document.getElementById("resendBtn");

/* ===== RTL OTP LOGIC ===== */

// فوکوس اولیه روی راست‌ترین input
inputs[inputs.length - 1].focus();

inputs.forEach((input, index) => {
  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "");

    if (!input.value) return;

    // حرکت فوکوس از راست به چپ
    if (index > 0) {
      inputs[index - 1].focus();
    }

    updateOTP();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" && !input.value) {
      // برگشت فوکوس از چپ به راست
      if (index < inputs.length - 1) {
        inputs[index + 1].focus();
      }
    }
  });
});

function updateOTP() {
  // ساخت OTP از راست به چپ
  hiddenInput.value = inputs
    .slice()
    .reverse()
    .map((i) => i.value)
    .join("");
}

/* ===== TIMER ===== */

let timeLeft = 90;
let timer = startTimer();

function startTimer() {
  return setInterval(() => {
    timeLeft--;

    let m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    let s = String(timeLeft % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;

    if (timeLeft <= 0) {
      clearInterval(timer);
      resendBtn.disabled = false;
      timerEl.textContent = "00:00";
    }
  }, 1000);
}

/* ===== RESEND OTP ===== */

resendBtn.addEventListener("click", () => {
  resendBtn.disabled = true;
  timeLeft = 90;
  timerEl.textContent = "01:30";

  fetch(resendBtn.dataset.url, {
    method: "POST",
    headers: {
      "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value,
    },
  });

  timer = startTimer();
});
