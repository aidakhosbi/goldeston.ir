document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const closeBtn = document.getElementById("close-mobile-menu");
  const drawer = document.querySelector(".mobile-drawer");

  if (!menuBtn || !mobileMenu || !closeBtn || !drawer) return;

  const openMenu = () => {
    mobileMenu.classList.remove("opacity-0", "pointer-events-none");
    drawer.classList.remove("translate-x-full");
    document.body.classList.add("overflow-hidden");
  };

  const closeMenu = () => {
    mobileMenu.classList.add("opacity-0", "pointer-events-none");
    drawer.classList.add("translate-x-full");
    document.body.classList.remove("overflow-hidden");
  };

  menuBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);

  mobileMenu.addEventListener("click", (e) => {
    if (e.target === mobileMenu) closeMenu();
  });
});
