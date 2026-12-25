const otpInputs = document.querySelectorAll(".otp-input");
const hiddenInput = document.getElementById("otp_code");

otpInputs.forEach((input, idx) => {
  input.addEventListener("input", () => {
    let code = "";
    otpInputs.forEach(i => code += i.value);
    hiddenInput.value = code;
  });
});