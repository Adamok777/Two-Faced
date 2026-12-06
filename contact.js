{
    const form = document.querySelector("#contact-form");
    const nameInput = document.querySelector("#contact-name");
    const emailInput = document.querySelector("#contact-email");
    const messageInput = document.querySelector("#contact-message");
    const nameError = document.querySelector("#contact-name-error");
    const emailError = document.querySelector("#contact-email-error");
    const messageError = document.querySelector("#contact-message-error");
    const successBox = document.querySelector("#contact-success");
    const successText = document.querySelector("#contact-success-text");

    if (!form) {
        throw new Error("Kontaktformular nicht gefunden.");
    }

    function setFieldError(input, errorElement, message) {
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

    for (const [input, errorElement] of [
        [nameInput, nameError],
        [emailInput, emailError],
        [messageInput, messageError],
    ]) {
        input.addEventListener("input", () => setFieldError(input, errorElement, ""));
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        let firstInvalid = null;

        if (!nameInput.value.trim()) {
            setFieldError(nameInput, nameError, "Bitte gib deinen Namen ein.");
            firstInvalid ??= nameInput;
        } else {
            setFieldError(nameInput, nameError, "");
        }

        if (!emailInput.checkValidity()) {
            const msg = emailInput.validity.valueMissing
                ? "Bitte gib eine E-Mail-Adresse ein."
                : "Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.at.";
            setFieldError(emailInput, emailError, msg);
            firstInvalid ??= emailInput;
        } else {
            setFieldError(emailInput, emailError, "");
        }

        if (messageInput.value.trim().length < 5) {
            setFieldError(messageInput, messageError, "Bitte schreib eine kurze Nachricht (mindestens 5 Zeichen).");
            firstInvalid ??= messageInput;
        } else {
            setFieldError(messageInput, messageError, "");
        }

        if (firstInvalid) {
            successBox.hidden = true;
            firstInvalid.focus();
            return;
        }

        const ref = "MSG-" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(6, "0").slice(0, 6).toUpperCase();
        successText.textContent = `Danke, ${nameInput.value.trim()}! Deine Demo-Anfrage (${ref}) wurde lokal geprüft. Da dies eine statische Website ohne Backend ist, wurde keine echte Nachricht versendet.`;
        successBox.hidden = false;
        form.reset();
        successBox.focus();
    });
}
