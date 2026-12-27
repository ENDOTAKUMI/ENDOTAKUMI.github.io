(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /*===========================================================*/
  /* Camera */
  /*===========================================================*/

  const camera = document.getElementById("camera");
  const squish = camera.querySelector(".squish");
  const prints = document.getElementById("prints");
  const hint = document.getElementById("hint");

  /** Shots are read from the works list, so new entries appear here too. */
  const shots = [...document.querySelectorAll(".work[data-shot]")].map((work) => ({
    id: work.id,
    title: work.querySelector("h4").textContent,
    src: work.querySelector("img").getAttribute("src"),
  }));

  const STIFFNESS = 230;
  const DAMPING = 9;
  const FLOOR = 120; // y of the camera's base in SVG units

  let scale = 1;
  let velocity = 0;
  let target = 1;
  let frame = 0;
  let lastTime = 0;
  let held = false;
  let faceTimer = 0;
  let shotCount = 0;
  let currentPrint = null;

  /** Draws the camera squashed to `scale`, widening as it gets shorter. */
  function drawSquish() {
    const wide = 1 + (1 - scale) * 0.6;
    squish.setAttribute("transform", `matrix(${wide} 0 0 ${scale} 0 ${FLOOR * (1 - scale)})`);
  }

  /** Advances the spring by one frame until it settles on `target`. */
  function stepSpring(now) {
    const dt = Math.min(0.032, (now - lastTime) / 1000) / 4;
    lastTime = now;
    for (let i = 0; i < 4; i++) {
      velocity += (STIFFNESS * (target - scale) - DAMPING * velocity) * dt;
      scale += velocity * dt;
    }
    const settled = Math.abs(velocity) + Math.abs(target - scale) < 0.004;
    if (settled) scale = target;
    drawSquish();
    frame = settled ? 0 : requestAnimationFrame(stepSpring);
  }

  function springTo(value) {
    target = value;
    if (reducedMotion.matches) {
      scale = 1;
      drawSquish();
    } else if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(stepSpring);
    }
  }

  /** Moves the current print to the pile, alternating left and right. */
  function filePrint(print, index) {
    const side = index % 2 ? 1 : -1;
    const row = Math.floor(index / 2) % 4;
    print.style.setProperty("--x", `${side * (66 - row * 5)}%`);
    print.style.setProperty("--y", `${-6 - row * 17}%`);
    print.style.setProperty("--r", `${side * (4 + row * 3)}deg`);
    print.classList.replace("is-out", "is-filed");
  }

  /** Prints the next shot; the same event is never on the table twice. */
  function printShot() {
    if (!shots.length) return;
    const index = shotCount % shots.length;
    const shot = shots[index];

    if (currentPrint) filePrint(currentPrint, shotCount - 1);
    if (index === 0) prints.replaceChildren();

    const print = document.createElement("a");
    const image = document.createElement("img");
    const label = document.createElement("span");
    print.className = "print";
    print.href = `#${shot.id}`;
    image.src = shot.src;
    image.alt = "";
    label.textContent = shot.title;
    print.append(image, label);
    prints.append(print);
    print.getBoundingClientRect(); // commit the start position before moving
    print.classList.add("is-out");

    currentPrint = print;
    shotCount++;
    new Image().src = shots[shotCount % shots.length].src;
  }

  function announceShot() {
    const index = (shotCount - 1) % shots.length;
    hint.textContent =
      index === shots.length - 1
        ? `${shots.length}枚ぜんぶ撮れました。もう一度押すと、最初の写真に戻ります。`
        : `${shots[index].title}の写真です。写真を押すと、活動の説明へ移ります。`;
  }

  function press() {
    if (held) return;
    held = true;
    clearTimeout(faceTimer);
    camera.dataset.face = "press";
    springTo(0.74);
  }

  function release() {
    if (!held) return;
    held = false;
    camera.dataset.face = "happy";
    springTo(1);
    faceTimer = setTimeout(() => (camera.dataset.face = "smile"), 1100);
  }

  camera.addEventListener("pointerdown", (event) => {
    if (event.button === 0) press();
  });
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  camera.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") press();
  });
  camera.addEventListener("keyup", release);
  camera.addEventListener("blur", release);

  camera.addEventListener("click", () => {
    // Assistive technology may click without any pointer or key event.
    press();
    setTimeout(release, 90);
    printShot();
    announceShot();
  });

  // Page-load moment: the camera hops once and prints the newest shot.
  if (shots.length) {
    if (!reducedMotion.matches) scale = 0.7;
    springTo(1);
    printShot();
  }

  /*===========================================================*/
  /* Navigation: mark the section being read */
  /*===========================================================*/

  const navLinks = [...document.querySelectorAll("#header li a")];
  const sections = navLinks.map((link) => document.querySelector(link.hash));

  function markCurrentSection() {
    const line = innerHeight * 0.4;
    const atBottom = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 5;
    let current = sections.findLastIndex((section) => section.getBoundingClientRect().top <= line);
    if (atBottom) current = sections.length - 1;
    navLinks.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  addEventListener("scroll", markCurrentSection, { passive: true });
  addEventListener("resize", markCurrentSection);
  markCurrentSection();

  /*===========================================================*/
  /* Viewer */
  /*===========================================================*/

  const viewer = document.getElementById("viewer");
  const viewerImage = document.getElementById("viewer-image");
  const viewerTitle = document.getElementById("viewer-title");

  document.querySelectorAll(".photo").forEach((button) => {
    button.addEventListener("click", () => {
      const image = button.querySelector("img");
      const { width, height } = image.attributes;
      viewerImage.width = width.value;
      viewerImage.height = height.value;
      viewer.style.setProperty("--ratio", width.value / height.value);
      viewerImage.src = image.getAttribute("src").replace("-800.", "-1600.");
      viewerImage.alt = image.alt;
      viewerTitle.textContent = button.parentElement.querySelector("h4").textContent;
      viewer.showModal();
    });
  });

  document.getElementById("viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => viewerImage.removeAttribute("src"));
})();
