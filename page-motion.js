{
    const items = [...document.querySelectorAll("[data-reveal]")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function revealItem(target) {
        if (!target.classList.contains("is-awaiting-reveal")) {
            return;
        }
        requestAnimationFrame(() => {
            target.classList.replace("is-awaiting-reveal", "is-revealed");
        });
    }

    function revealWithMedia(target) {
        const image = target.querySelector("img");
        if (image && !image.complete && image.decode) {
            let settled = false;
            const done = () => {
                if (!settled) {
                    settled = true;
                    revealItem(target);
                }
            };
            const timer = setTimeout(done, 700);
            image.decode().then(() => {
                clearTimeout(timer);
                done();
            }, () => {
                clearTimeout(timer);
                done();
            });
        } else {
            revealItem(target);
        }
    }

    if (!reducedMotion && "IntersectionObserver" in window && items.length > 0) {
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) {
                    continue;
                }
                observer.unobserve(target);
                revealWithMedia(target);
            }
        }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });

        for (const item of items) {
            item.classList.add("is-awaiting-reveal");
            observer.observe(item);
        }

        window.addEventListener("pageshow", () => {
            for (const item of items) {
                const rect = item.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    observer.unobserve(item);
                    revealItem(item);
                }
            }
        });
    }
}
