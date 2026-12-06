{
    const items = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) {
                    continue;
                }

                observer.unobserve(target);
                const reveal = () => target.classList.replace("is-awaiting-reveal", "is-revealed");
                const image = target.querySelector("img");
                if (image?.decode) {
                    image.decode().then(reveal, reveal);
                } else {
                    reveal();
                }
            }
        });

        for (const item of items) {
            item.classList.add("is-awaiting-reveal");
            observer.observe(item);
        }
    }
}
