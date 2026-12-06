{
    const studioName = document.querySelector(".studio-name");
    const fill = studioName?.querySelector(".studio-name-fill");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!studioName || !fill || reducedMotion.matches) {
        return;
    }
    const sampleCount = 25;
    const surface = new Float32Array(sampleCount);
    const velocity = new Float32Array(sampleCount);
    let depth = 0;
    let flow = 0;
    let targetDepth = 0;
    let lastPointer = 0;
    let lastTime = 0;
    let frame = 0;

    studioName.classList.add("has-fluid");

    function disturb(position, force) {
        const center = position * (sampleCount - 1);
        for (let index = 0; index < sampleCount; index++) {
            const weight = Math.max(0, 1 - Math.abs(index - center) / 4);
            velocity[index] += force * weight;
        }
    }

    function updateFluid(time) {
        const elapsed = Math.min((time - lastTime) / 1000, 1 / 30);
        const stepCount = Math.max(1, Math.ceil(elapsed * 120));
        const step = elapsed / stepCount;
        lastTime = time;

        for (let tick = 0; tick < stepCount; tick++) {
            flow += ((targetDepth - depth) * 55 - flow * 11) * step;
            depth += flow * step;

            // Neighboring samples push on each other and carry ripples across the surface.
            for (let index = 0; index < sampleCount; index++) {
                const left = surface[Math.max(0, index - 1)];
                const right = surface[Math.min(sampleCount - 1, index + 1)];
                const pressure = (left + right - 2 * surface[index]) * 680;
                velocity[index] += (pressure - 20 * surface[index] - 4.5 * velocity[index]) * step;
            }
            for (let index = 0; index < sampleCount; index++) {
                surface[index] += velocity[index] * step;
            }
        }

        const settled = Math.abs(targetDepth - depth) < 0.003 && Math.abs(flow) < 0.01
            && surface.every(value => Math.abs(value) < 0.003)
            && velocity.every(value => Math.abs(value) < 0.03);
        if (settled) {
            depth = targetDepth;
            flow = 0;
            surface.fill(0);
            velocity.fill(0);
        }

        const points = Array.from(surface, (value, index) => {
            const x = index / (sampleCount - 1) * 100;
            const y = Math.max(0, Math.min(100, 104 - depth * 108 + value * 100));
            return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
        });
        fill.style.setProperty("--studio-surface", `polygon(${points.join(", ")}, 100% 100%, 0 100%)`);
        frame = settled ? 0 : requestAnimationFrame(updateFluid);
    }

    function animateFluid() {
        if (!frame) {
            lastTime = performance.now();
            frame = requestAnimationFrame(updateFluid);
        }
    }

    function setFlow() {
        const nextDepth = Number(studioName.matches(":hover, :focus-visible"));
        if (nextDepth !== targetDepth) {
            targetDepth = nextDepth;
            disturb(lastPointer, nextDepth ? -1.65 : 1.1);
            animateFluid();
        }
    }

    function pointerPosition(event) {
        const bounds = studioName.getBoundingClientRect();
        return Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    }

    studioName.addEventListener("pointerenter", event => {
        lastPointer = pointerPosition(event);
        setFlow();
    });
    studioName.addEventListener("pointermove", event => {
        const position = pointerPosition(event);
        const movement = Math.abs(position - lastPointer);
        if (movement > 0.025 && depth > 0.03 && depth < 0.98) {
            disturb(position, -Math.min(1, movement * 7));
            animateFluid();
        }
        lastPointer = position;
    });
    studioName.addEventListener("pointerleave", setFlow);
    studioName.addEventListener("focus", setFlow);
    studioName.addEventListener("blur", setFlow);
}
