document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("imageModal");
  const modalImage = document.getElementById("modalImage");
  const closeBtn = document.getElementById("closeImageModal");

  // همه عکس‌ها
  document.querySelectorAll(".gallery-image").forEach((img) => {
    img.addEventListener("click", () => {
      modalImage.src = img.src;
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      document.body.style.overflow = "hidden";
    });
  });

  // بستن مودال
  closeBtn.addEventListener("click", closeImageModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeImageModal();
  });

  function closeImageModal() {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    modalImage.src = "";
    document.body.style.overflow = "";
  }
});