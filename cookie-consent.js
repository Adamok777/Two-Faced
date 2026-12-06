{
    const consentKey = "two-faced-cookie-consent";
    const legacyKey = "two-faced-storage-choice";
    const cookieName = "two_faced_consent";
    const tapeKey = "two-faced-tape-position";

    function readStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            if (value === null) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, value);
            }
        } catch {
            return;
        }
    }

    function readCookie(name) {
        const prefix = name + "=";
        for (const part of document.cookie.split(";")) {
            const trimmed = part.trim();
            if (trimmed.startsWith(prefix)) {
                return decodeURIComponent(trimmed.slice(prefix.length));
            }
        }
        return null;
    }

    function writeCookie(name, value) {
        try {
            document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=15552000; SameSite=Lax`;
        } catch {
            return;
        }
    }

    function parseConsent(raw) {
        if (!raw) {
            return null;
        }
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object" && parsed.necessary === true) {
                return {
                    necessary: true,
                    preferences: Boolean(parsed.preferences),
                    analytics: Boolean(parsed.analytics),
                    marketing: Boolean(parsed.marketing),
                };
            }
        } catch {
            return null;
        }
        return null;
    }

    function loadConsent() {
        const fromStorage = parseConsent(readStorage(consentKey));
        if (fromStorage) {
            return fromStorage;
        }
        const fromCookie = parseConsent(readCookie(cookieName));
        if (fromCookie) {
            return fromCookie;
        }
        const legacy = readStorage(legacyKey);
        if (legacy === "necessary" || legacy === "optional") {
            return {
                necessary: true,
                preferences: legacy === "optional",
                analytics: false,
                marketing: false,
            };
        }
        return null;
    }

    let consent = loadConsent();
    let openedFromSettings = false;
    let detailsOpen = false;

    let footer = document.querySelector(".site-footer");
    const footerExisted = Boolean(footer);
    if (!footer) {
        footer = document.createElement("footer");
        footer.className = "site-footer";
    }
    const settingsButton = document.createElement("button");
    settingsButton.className = "shop-text-button";
    settingsButton.type = "button";
    settingsButton.setAttribute("aria-controls", "cookie-notice");
    settingsButton.setAttribute("aria-expanded", "false");
    settingsButton.textContent = "Cookie-Einstellungen";
    footer.append(settingsButton);

    const notice = document.createElement("aside");
    notice.id = "cookie-notice";
    notice.className = "cookie-notice";
    notice.setAttribute("aria-labelledby", "cookie-notice-title");
    notice.innerHTML = `
        <div class="cookie-header">
            <div>
                <h2 id="cookie-notice-title">Cookie- &amp; Speicher-Einstellungen</h2>
                <p>Notwendiger Speicher hält deinen Warenkorb am Laufen. Optionale Kategorien kannst du selbst festlegen und jederzeit im Footer ändern. Mehr Infos in der <a href="datenschutz.html">Datenschutzerklärung</a>.</p>
            </div>
            <button type="button" class="shop-text-button cookie-close" data-cookie-close hidden>Schließen</button>
        </div>
        <div class="cookie-options" data-cookie-options hidden>
            <fieldset class="cookie-fieldset">
                <legend class="visually-hidden">Cookie-Kategorien auswählen</legend>
                <label class="cookie-option">
                    <input type="checkbox" checked disabled>
                    <span>
                        <strong>Technisch notwendig</strong> <em class="cookie-badge">Immer aktiv</em>
                        <small>Speichert den Warenkorb im Sitzungsspeicher und merkt sich deine Cookie-Auswahl.</small>
                    </span>
                </label>
                <label class="cookie-option">
                    <input type="checkbox" name="preferences">
                    <span>
                        <strong>Komfort &amp; Einstellungen</strong>
                        <small>Merkt sich lokal deine letzte Position in den VHS-Kapiteln.</small>
                    </span>
                </label>
                <label class="cookie-option">
                    <input type="checkbox" name="analytics">
                    <span>
                        <strong>Statistik &amp; Analyse (Demo)</strong>
                        <small>Gemockte anonyme Auswertung zur Verbesserung des Webshops. Keine Weitergabe an Dritte.</small>
                    </span>
                </label>
                <label class="cookie-option">
                    <input type="checkbox" name="marketing">
                    <span>
                        <strong>Marketing &amp; Hinweise (Demo)</strong>
                        <small>Gemockte Option für Spiel-Updates und Hinweise zu Aktionen im Webshop.</small>
                    </span>
                </label>
            </fieldset>
        </div>
        <div class="cookie-actions">
            <button type="button" class="shop-button" data-cookie-action="necessary">Nur notwendige</button>
            <button type="button" class="shop-button" data-cookie-toggle aria-expanded="false">Einstellungen</button>
            <button type="button" class="shop-button shop-button-primary" data-cookie-action="save" hidden>Auswahl speichern</button>
            <button type="button" class="shop-button shop-button-primary" data-cookie-action="all">Alle akzeptieren</button>
        </div>
        <p class="visually-hidden" role="status" data-cookie-status></p>
    `;

    const optionsPanel = notice.querySelector("[data-cookie-options]");
    const toggleButton = notice.querySelector("[data-cookie-toggle]");
    const saveButton = notice.querySelector('[data-cookie-action="save"]');
    const allButton = notice.querySelector('[data-cookie-action="all"]');
    const closeButton = notice.querySelector("[data-cookie-close]");
    const statusText = notice.querySelector("[data-cookie-status]");
    const prefInput = notice.querySelector('input[name="preferences"]');
    const analyticsInput = notice.querySelector('input[name="analytics"]');
    const marketingInput = notice.querySelector('input[name="marketing"]');

    function syncCheckboxes() {
        const current = consent ?? { necessary: true, preferences: false, analytics: false, marketing: false };
        prefInput.checked = current.preferences;
        analyticsInput.checked = current.analytics;
        marketingInput.checked = current.marketing;
    }

    function syncNotice() {
        const isVisible = !notice.hidden;
        settingsButton.setAttribute("aria-expanded", String(isVisible));
        optionsPanel.hidden = !detailsOpen;
        toggleButton.hidden = detailsOpen;
        toggleButton.setAttribute("aria-expanded", String(detailsOpen));
        saveButton.hidden = !detailsOpen;
        allButton.classList.toggle("shop-button-primary", !detailsOpen);
        closeButton.hidden = !openedFromSettings;
        notice.classList.toggle("is-expanded", detailsOpen);
    }

    function saveConsent(nextConsent, message) {
        consent = {
            necessary: true,
            preferences: Boolean(nextConsent.preferences),
            analytics: Boolean(nextConsent.analytics),
            marketing: Boolean(nextConsent.marketing),
        };
        const serialized = JSON.stringify(consent);
        writeStorage(consentKey, serialized);
        writeStorage(legacyKey, null);
        writeCookie(cookieName, serialized);
        if (!consent.preferences) {
            writeStorage(tapeKey, null);
        }
        notice.hidden = true;
        detailsOpen = false;
        syncCheckboxes();
        syncNotice();
        statusText.textContent = message;
        document.dispatchEvent(new Event("two-faced-preference-change"));
        if (openedFromSettings) {
            openedFromSettings = false;
            settingsButton.focus({ preventScroll: true });
        }
    }

    notice.hidden = consent !== null;
    syncCheckboxes();
    syncNotice();
    if (!footerExisted) {
        document.body.append(footer);
    }
    document.body.append(notice);

    window.twoFacedPreferences = {
        getConsent() {
            return consent ? { ...consent } : { necessary: true, preferences: false, analytics: false, marketing: false };
        },
        loadTapePosition() {
            return consent?.preferences ? Number(readStorage(tapeKey)) || 0 : 0;
        },
        saveTapePosition(value) {
            if (consent?.preferences) {
                writeStorage(tapeKey, String(value));
            }
        },
    };

    settingsButton.addEventListener("click", () => {
        openedFromSettings = true;
        detailsOpen = true;
        syncCheckboxes();
        notice.hidden = false;
        syncNotice();
        prefInput.focus({ preventScroll: true });
    });

    toggleButton.addEventListener("click", () => {
        detailsOpen = true;
        syncCheckboxes();
        syncNotice();
        prefInput.focus({ preventScroll: true });
    });

    closeButton.addEventListener("click", () => {
        openedFromSettings = false;
        detailsOpen = false;
        notice.hidden = true;
        syncNotice();
        settingsButton.focus({ preventScroll: true });
    });

    notice.addEventListener("click", event => {
        const button = event.target.closest("[data-cookie-action]");
        if (!button) {
            return;
        }
        const action = button.dataset.cookieAction;
        if (action === "necessary") {
            saveConsent({ preferences: false, analytics: false, marketing: false }, "Nur notwendige Cookies gespeichert.");
        } else if (action === "all") {
            saveConsent({ preferences: true, analytics: true, marketing: true }, "Alle Cookie-Kategorien gespeichert.");
        } else if (action === "save") {
            saveConsent({
                preferences: prefInput.checked,
                analytics: analyticsInput.checked,
                marketing: marketingInput.checked,
            }, "Cookie-Auswahl gespeichert.");
        }
    });

    notice.addEventListener("keydown", event => {
        if (event.key === "Escape" && openedFromSettings) {
            openedFromSettings = false;
            detailsOpen = false;
            notice.hidden = true;
            syncNotice();
            settingsButton.focus({ preventScroll: true });
        }
    });

    window.addEventListener("storage", event => {
        if (event.key === consentKey) {
            consent = parseConsent(event.newValue);
            notice.hidden = consent !== null;
            detailsOpen = false;
            syncCheckboxes();
            syncNotice();
        }
    });
}
