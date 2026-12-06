{
    const shop = document.querySelector(".shop-page");
    const views = [...shop.querySelectorAll("[data-shop-view]")];
    const productLink = document.querySelector('.site-nav a[href="products.html"]');
    const basketLink = document.querySelector('.site-nav a[href="#basket"]');
    const basketContent = document.querySelector("#basket-content");
    const basketEmpty = document.querySelector("#basket-empty");
    const form = document.querySelector("#checkout-form");
    const emailInput = document.querySelector("#checkout-email");
    const emailError = document.querySelector("#checkout-email-error");
    const receiptReference = document.querySelector("#order-reference");
    const receiptTotal = document.querySelector("#order-total");
    const price = Number(shop.dataset.priceCents);
    const storageKey = "two-faced-shop-session";
    const euros = new Intl.NumberFormat("de-AT", { style: "currency", currency: "EUR" });

    function loadState() {
        try {
            const value = JSON.parse(sessionStorage.getItem(storageKey));
            const receipt = value?.receipt;
            return {
                hasItem: value?.hasItem === true,
                receipt: typeof receipt?.reference === "string" && Number.isSafeInteger(receipt?.total)
                    && receipt.total >= 0 ? receipt : null,
            };
        } catch {
            return null;
        }
    }

    const state = loadState() ?? { hasItem: false, receipt: null };

    function saveState() {
        try {
            if (state.hasItem || state.receipt) {
                sessionStorage.setItem(storageKey, JSON.stringify(state));
            } else {
                sessionStorage.removeItem(storageKey);
            }
        } catch {
            // The checkout remains usable in this tab when browser storage is blocked.
        }
    }

    function renderShop(moveFocus = false) {
        const requested = location.hash.slice(1);
        let current = "product";
        if (requested === "basket" || (requested === "checkout" && !state.hasItem)) {
            current = "basket";
        } else if (requested === "checkout") {
            current = "checkout";
        } else if (requested === "order" && state.receipt) {
            current = "order";
        }

        for (const view of views) {
            view.hidden = view.dataset.shopView !== current;
        }
        basketContent.hidden = !state.hasItem;
        basketEmpty.hidden = state.hasItem;

        productLink.removeAttribute("aria-current");
        basketLink.removeAttribute("aria-current");
        (current === "product" ? productLink : basketLink).setAttribute("aria-current", "page");

        if (current !== "checkout") {
            clearEmailError();
        }
        if (current === "order") {
            receiptReference.textContent = state.receipt.reference;
            receiptTotal.textContent = euros.format(state.receipt.total / 100);
        }

        const title = shop.querySelector('.shop-view:not([hidden]) h1');
        document.title = title.textContent + " | Two Faced";
        if (moveFocus) {
            window.scrollTo(0, 0);
            title.focus({ preventScroll: true });
        }
    }

    function goTo(section) {
        if (location.hash === "#" + section) {
            renderShop(true);
        } else {
            location.hash = section;
        }
    }

    for (const amount of shop.querySelectorAll("[data-price]")) {
        amount.textContent = euros.format(price / 100);
    }

    document.querySelector("#add-to-basket").addEventListener("click", () => {
        state.hasItem = true;
        saveState();
        goTo("basket");
    });

    document.querySelector("#remove-from-basket").addEventListener("click", () => {
        state.hasItem = false;
        saveState();
        renderShop();
        document.querySelector("#basket-empty-message").focus();
    });

    function clearEmailError() {
        if (!emailInput || !emailError) {
            return;
        }
        emailInput.removeAttribute("aria-invalid");
        emailError.textContent = "";
        emailError.hidden = true;
    }

    if (emailInput) {
        emailInput.addEventListener("input", clearEmailError);
    }

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (!state.hasItem) {
            goTo("basket");
            return;
        }

        if (emailInput && !emailInput.checkValidity()) {
            const message = emailInput.validity.valueMissing
                ? "Bitte gib eine E-Mail-Adresse ein."
                : "Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.at.";
            emailInput.setAttribute("aria-invalid", "true");
            emailError.textContent = message;
            emailError.hidden = false;
            emailInput.focus();
            return;
        }

        clearEmailError();
        const sequence = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").toUpperCase();
        state.receipt = { reference: "TF-" + sequence, total: price };
        state.hasItem = false;
        saveState();
        form.reset();
        goTo("order");
    });

    window.addEventListener("hashchange", () => renderShop(true));
    window.addEventListener("pageshow", event => {
        if (event.persisted) {
            Object.assign(state, loadState());
            renderShop();
        }
    });
    renderShop();
}
