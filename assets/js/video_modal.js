
const openBtn = document.getElementById("openVideoBtn");
const closeBtn = document.getElementById("closeVideoBtn");
const modal = document.getElementById("videoModal");
const video = document.getElementById("introVideo");

function openModal() {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    video.play();
}

function closeModal() {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    video.pause();
    video.currentTime = 0;
}

openBtn.addEventListener("click", openModal);
closeBtn.addEventListener("click", closeModal);

modal.addEventListener("click", (e) => {
if (e.target === modal) {
    closeModal();
}
});

document.addEventListener("keydown", (e) => {
if (e.key === "Escape") {
    closeModal();
}
});
