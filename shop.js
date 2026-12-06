{
    const shop = document.querySelector(".shop-page");
    const views = [...shop.querySelectorAll("[data-shop-view]")];
    const productLink = document.querySelector('.site-nav a[href="products.html"]');
    const basketLink = document.querySelector('.site-nav a[href="#basket"]');
    const basketContent = document.querySelector("#basket-content");
    const basketEmpty = document.querySelector("#basket-empty");
    const form = document.querySelector("#checkout-form");

    const nameInput = document.querySelector("#checkout-name");
    const emailInput = document.querySelector("#checkout-email");
    const cardHolderInput = document.querySelector("#card-holder");
    const cardNumberInput = document.querySelector("#card-number");
    const cardExpiryInput = document.querySelector("#card-expiry");
    const cardCvcInput = document.querySelector("#card-cvc");
    const epsBankSelect = document.querySelector("#eps-bank");
    const sepaIbanInput = document.querySelector("#sepa-iban");
    const termsCheckbox = document.querySelector("#checkout-terms");

    const paymentRadios = [...form.querySelectorAll('input[name="payment-method"]')];
    const paymentPanels = [...form.querySelectorAll("[data-payment-panel]")];

    const receiptReference = document.querySelector("#order-reference");
    const receiptBuyer = document.querySelector("#order-buyer");
    const receiptEmail = document.querySelector("#order-email");
    const receiptPayment = document.querySelector("#order-payment");
    const receiptTotal = document.querySelector("#order-total");
    const demoDownloadButton = document.querySelector("#demo-download-button");
    const demoDownloadStatus = document.querySelector("#demo-download-status");

    const price = Number(shop.dataset.priceCents);
    const storageKey = "two-faced-shop-session";
    const euros = new Intl.NumberFormat("de-AT", { style: "currency", currency: "EUR" });

    const errorMap = new Map([
        [nameInput, document.querySelector("#checkout-name-error")],
        [emailInput, document.querySelector("#checkout-email-error")],
        [cardHolderInput, document.querySelector("#card-holder-error")],
        [cardNumberInput, document.querySelector("#card-number-error")],
        [cardExpiryInput, document.querySelector("#card-expiry-error")],
        [cardCvcInput, document.querySelector("#card-cvc-error")],
        [sepaIbanInput, document.querySelector("#sepa-iban-error")],
        [termsCheckbox, document.querySelector("#checkout-terms-error")],
    ]);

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
            return;
        }
    }

    function setFieldError(input, message) {
        const errorElement = errorMap.get(input);
        if (!input || !errorElement) {
            return;
        }
        if (message) {
            input.setAttribute("aria-invalid", "true");
            errorElement.textContent = message;
            errorElement.hidden = false;
        } else {
            input.removeAttribute("aria-invalid");
            errorElement.textContent = "";
            errorElement.hidden = true;
        }
    }

    function clearAllErrors() {
        for (const input of errorMap.keys()) {
            setFieldError(input, "");
        }
    }

    function selectedPaymentMethod() {
        return paymentRadios.find(radio => radio.checked)?.value ?? "card";
    }

    function syncPaymentPanels() {
        const active = selectedPaymentMethod();
        for (const panel of paymentPanels) {
            panel.hidden = panel.dataset.paymentPanel !== active;
        }
        clearAllErrors();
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
            clearAllErrors();
        }
        if (current === "order") {
            receiptReference.textContent = state.receipt.reference;
            receiptBuyer.textContent = state.receipt.buyer || "Max Mustermann";
            receiptEmail.textContent = state.receipt.email || "spieler@example.com";
            receiptPayment.textContent = state.receipt.payment || "Kreditkarte";
            receiptTotal.textContent = euros.format(state.receipt.total / 100);
            demoDownloadStatus.hidden = true;
            demoDownloadStatus.textContent = "";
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

    for (const radio of paymentRadios) {
        radio.addEventListener("change", syncPaymentPanels);
    }

    for (const input of errorMap.keys()) {
        if (!input) {
            continue;
        }
        const evt = input.type === "checkbox" ? "change" : "input";
        input.addEventListener(evt, () => setFieldError(input, ""));
    }

    cardNumberInput.addEventListener("input", () => {
        const digits = cardNumberInput.value.replace(/\D/g, "").slice(0, 16);
        cardNumberInput.value = digits.replace(/(.{4})(?=.)/g, "$1 ");
    });

    cardExpiryInput.addEventListener("input", () => {
        const digits = cardExpiryInput.value.replace(/\D/g, "").slice(0, 4);
        cardExpiryInput.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
    });

    cardCvcInput.addEventListener("input", () => {
        cardCvcInput.value = cardCvcInput.value.replace(/\D/g, "").slice(0, 4);
    });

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

    demoDownloadButton.addEventListener("click", () => {
        demoDownloadStatus.textContent = "Demo-Hinweis: Im echten Shop startet hier der Download von Two-Faced-Setup-Windows.exe (Lizenznummer " + (state.receipt?.reference ?? "") + ").";
        demoDownloadStatus.hidden = false;
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (!state.hasItem) {
            goTo("basket");
            return;
        }

        let firstInvalid = null;
        const fail = (input, message) => {
            setFieldError(input, message);
            firstInvalid ??= input;
        };

        if (!nameInput.value.trim()) {
            fail(nameInput, "Bitte gib deinen Vor- und Nachnamen ein.");
        } else {
            setFieldError(nameInput, "");
        }

        if (!emailInput.checkValidity()) {
            const message = emailInput.validity.valueMissing
                ? "Bitte gib eine E-Mail-Adresse ein."
                : "Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.at.";
            fail(emailInput, message);
        } else {
            setFieldError(emailInput, "");
        }

        const method = selectedPaymentMethod();
        let paymentLabel = "PayPal (Demo)";

        if (method === "card") {
            const digits = cardNumberInput.value.replace(/\D/g, "");
            if (!cardHolderInput.value.trim()) {
                fail(cardHolderInput, "Bitte gib den Namen auf der Karte ein.");
            } else {
                setFieldError(cardHolderInput, "");
            }
            if (digits.length < 12) {
                fail(cardNumberInput, "Bitte gib eine vollständige Test-Kartennummer ein (z. B. 4242 4242 4242 4242).");
            } else {
                setFieldError(cardNumberInput, "");
            }
            if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiryInput.value.trim())) {
                fail(cardExpiryInput, "Bitte gib ein gültiges Ablaufdatum im Format MM/JJ ein (z. B. 12/28).");
            } else {
                setFieldError(cardExpiryInput, "");
            }
            if (!/^\d{3,4}$/.test(cardCvcInput.value.trim())) {
                fail(cardCvcInput, "Bitte gib eine 3- oder 4-stellige Prüfziffer ein.");
            } else {
                setFieldError(cardCvcInput, "");
            }
            paymentLabel = "Kredit-/Debitkarte (···· " + digits.slice(-4) + ")";
        } else if (method === "eps") {
            paymentLabel = "EPS-Überweisung (" + epsBankSelect.value + ")";
        } else if (method === "sepa") {
            const cleanIban = sepaIbanInput.value.replace(/\s+/g, "").toUpperCase();
            if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(cleanIban)) {
                fail(sepaIbanInput, "Bitte gib eine gültige Test-IBAN ein (z. B. AT61 1904 3002 3457 3201).");
            } else {
                setFieldError(sepaIbanInput, "");
            }
            paymentLabel = "SEPA-Lastschrift (" + cleanIban.slice(0, 4) + " ···· " + cleanIban.slice(-4) + ")";
        }

        if (!termsCheckbox.checked) {
            fail(termsCheckbox, "Bitte bestätige die Lizenzbedingungen und die Datenschutzerklärung vor dem Kauf.");
        } else {
            setFieldError(termsCheckbox, "");
        }

        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }

        clearAllErrors();
        const sequence = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").toUpperCase();
        state.receipt = {
            reference: "TF-" + sequence,
            buyer: nameInput.value.trim(),
            email: emailInput.value.trim(),
            payment: paymentLabel,
            total: price,
        };
        state.hasItem = false;
        saveState();
        form.reset();
        syncPaymentPanels();
        goTo("order");
    });

    window.addEventListener("hashchange", () => renderShop(true));
    window.addEventListener("pageshow", event => {
        if (event.persisted) {
            Object.assign(state, loadState());
            renderShop();
        }
    });
    syncPaymentPanels();
    renderShop();
}
