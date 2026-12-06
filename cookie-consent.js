{
    const consentKey = "two-faced-storage-choice";
    const tapeKey = "two-faced-tape-position";

    function read(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function write(key, value) {
        try {
            if (value === null) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, value);
            }
        } catch {
            // The current page still respects the choice when storage is disabled.
        }
    }

    let preference = read(consentKey);
    let openedFromSettings = false;

    const footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML = '<button class="shop-text-button" type="button" aria-controls="cookie-notice" aria-expanded="false">Cookie-Einstellungen</button>';
    const settings = footer.querySelector("button");

    const notice = document.createElement("aside");
    notice.id = "cookie-notice";
    notice.className = "cookie-notice";
    notice.setAttribute("aria-labelledby", "cookie-notice-title");
    notice.innerHTML = `
        <div>
            <h2 id="cookie-notice-title">Cookie-Einstellungen</h2>
            <p>Der Browser-Speicher sorgt dafür, dass dein Warenkorb funktioniert. Wenn du optionalen Speicher erlaubst, merkt sich die Seite auch, bei welchem VHS-Kapitel du zuletzt warst.</p>
        </div>
        <div class="cookie-actions">
            <button type="button" class="shop-button" data-cookie-choice="necessary">Nur notwendige</button>
            <button type="button" class="shop-button" data-cookie-choice="optional">Optionale erlauben</button>
        </div>
    `;

    function syncNotice() {
        settings.setAttribute("aria-expanded", String(!notice.hidden));
        for (const button of notice.querySelectorAll("[data-cookie-choice]")) {
            button.setAttribute("aria-pressed", String(preference === button.dataset.cookieChoice));
        }
    }

    notice.hidden = preference === "necessary" || preference === "optional";
    syncNotice();
    document.body.append(footer, notice);

    window.twoFacedPreferences = {
        loadTapePosition() {
            return preference === "optional" ? Number(read(tapeKey)) || 0 : 0;
        },
        saveTapePosition(value) {
            if (preference === "optional") {
                write(tapeKey, String(value));
            }
        },
    };

    settings.addEventListener("click", () => {
        openedFromSettings = true;
        notice.hidden = false;
        syncNotice();
        notice.querySelector("button").focus({ preventScroll: true });
    });

    notice.addEventListener("click", event => {
        const button = event.target.closest("[data-cookie-choice]");
        if (!button) {
            return;
        }

        preference = button.dataset.cookieChoice;
        write(consentKey, preference);
        if (preference === "necessary") {
            write(tapeKey, null);
        }
        notice.hidden = true;
        syncNotice();
        document.dispatchEvent(new Event("two-faced-preference-change"));
        if (openedFromSettings) {
            openedFromSettings = false;
            settings.focus({ preventScroll: true });
        }
    });

    window.addEventListener("storage", event => {
        if (event.key === consentKey) {
            preference = event.newValue;
            notice.hidden = preference === "necessary" || preference === "optional";
            syncNotice();
        }
    });
}
