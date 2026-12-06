{
    const archive = document.querySelector(".tape-archive");
    const dial = archive.querySelector(".vhs-dial");
    const slot = archive.querySelector(".vhs-label");
    const counter = archive.querySelector(".vhs-counter");
    const heading = archive.querySelector(".vhs-chapter h3");
    const words = archive.querySelector(".vhs-words");
    const announcement = archive.querySelector(".vhs-announcement");
    const previous = archive.querySelector('[data-step="-1"]');
    const revealTape = archive.querySelector("[data-reveal-tape]");
    const next = archive.querySelector('[data-step="1"]');
    const chapters = [
        ["Letzter Zug", "Du hörst einen Zug durch einen Tunnel unter Wien kommen. Die Lichter siehst du noch nicht, aber du musst von den Gleisen runter."],
        ["Dylan", "Du spielst als Dylan. Er ist 20 und du hörst beim Erkunden immer seine Gedanken. Was er glaubt, passt aber nicht immer zu dem, was du findest."],
        ["Wiedergabe", "Manche Aufnahmen sind schwer zu verstehen. Die Notizen unterwegs helfen dir, das Gehörte einzuordnen, oder bringen dich erst recht zum Zweifeln."],
        ["Der Spielplatz", "Du gehst an einem Spielplatz in Wien vorbei. Eine Schaukel bewegt sich, obwohl niemand drauf sitzt."],
        ["Zweimal Klopfen", "Dylan klopft an eine geschlossene Tür und jemand klopft zurück. Beim nächsten Mal solltest du lieber erst hinhören, bevor du die Klinke anfasst."],
        ["Ganglicht", "Die Lichter gehen der Reihe nach an, ganz hinten im Gang zuerst. Mit jedem Klick erkennst du ein kleines Stück mehr."],
        ["Schritte", "Du hörst Schritte hinter dir. Um die nächste Ecke wird es plötzlich still. Jetzt musst du entscheiden, ob du stehen bleibst oder weitergehst."],
        ["Die Münze", "Wenn Dylan nicht weiterweiß, wirft er manchmal einfach eine Münze. Ein schneller Weg für eine Entscheidung, wenn keine Zeit zum Nachdenken bleibt."],
        ["Gefundene Aufnahme", "Dylan findet eine Kamera mit einer alten Aufnahme drauf. Dadurch siehst du einen Ort noch einmal anders, den du eigentlich für leer gehalten hast."],
        ["Das andere Gesicht", "Dylan kann selbst aussuchen, was er anderen Leuten zeigt. Du entscheidest, wann er die Wahrheit sagt und wann er eine Rolle spielt."],
    ].map(([title, text]) => ({ title, text, tokens: text.split(" ") }));

    // Leave room to read the last line before the next tape loads.
    const degreesPerTape = 100;
    const degreesToRead = 78;
    const lastIndex = chapters.length - 1;
    const lastAngle = lastIndex * degreesPerTape + degreesToRead;
    let activeIndex = 0;
    let angle = 0;
    let drag = null;

    function displayChapter(index) {
        const chapter = chapters[index];
        const position = index + 1;
        activeIndex = index;
        slot.textContent = chapter.title;
        heading.textContent = chapter.title;
        counter.textContent = String(position).padStart(2, "0") + " / " + chapters.length;
        previous.setAttribute("aria-disabled", String(index === 0));
        next.setAttribute("aria-disabled", String(index === lastIndex));
        words.replaceChildren();
        announcement.textContent = "";
    }

    function revealWords(chapter, count) {
        const oldCount = words.childElementCount;
        if (count === oldCount) {
            return;
        }

        for (let index = oldCount; index > count; index--) {
            words.lastElementChild.remove();
        }
        const fragment = document.createDocumentFragment();
        for (let index = oldCount; index < count; index++) {
            const word = document.createElement("span");
            word.className = "vhs-word";
            word.textContent = (index > 0 ? " " : "") + chapter.tokens[index];
            word.style.animationDelay = Math.min((index - oldCount) * 18, 110) + "ms";
            fragment.append(word);
        }
        words.append(fragment);
        announcement.textContent = count === chapter.tokens.length ? chapter.text : "";
    }

    function setAngle(value) {
        angle = Math.max(0, Math.min(lastAngle, value));
        dial.style.setProperty("--dial-turn", angle + "deg");
        const index = Math.floor(angle / degreesPerTape);
        if (index !== activeIndex) {
            displayChapter(index);
        }

        const chapter = chapters[index];
        const progress = Math.min(1, (angle - index * degreesPerTape) / degreesToRead);
        const count = Math.floor(chapter.tokens.length * progress);
        revealWords(chapter, count);
        if (revealTape) {
            revealTape.setAttribute("aria-disabled", String(count === chapter.tokens.length));
        }
        dial.setAttribute("aria-valuenow", Math.round(angle / lastAngle * 100));
        dial.setAttribute("aria-valuetext", "Kassette " + (index + 1) + " von " + chapters.length + ": "
            + chapter.title + ". " + count + " von " + chapter.tokens.length + " Wörtern.");
    }

    function pointerAngle(event, center) {
        return Math.atan2(event.clientX - center.x, center.y - event.clientY) * 180 / Math.PI;
    }

    dial.addEventListener("pointerdown", event => {
        if (event.button !== 0 || drag) {
            return;
        }

        const box = dial.getBoundingClientRect();
        const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        const deadZone = box.width * 0.18;
        drag = {
            id: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startAngle: angle,
            center,
            deadZone,
            lastAngle: pointerAngle(event, center),
            centerDrag: Math.hypot(event.clientX - center.x, event.clientY - center.y) < deadZone,
        };
        dial.setPointerCapture(event.pointerId);
        dial.focus({ preventScroll: true });
        dial.classList.add("is-turning");
        event.preventDefault();
    });

    dial.addEventListener("pointermove", event => {
        if (drag?.id !== event.pointerId) {
            return;
        }

        const dx = event.clientX - drag.startX;
        if (drag.centerDrag) {
            setAngle(drag.startAngle + dx * 2.6);
            return;
        }

        const { center, deadZone } = drag;
        if (Math.hypot(event.clientX - center.x, event.clientY - center.y) < deadZone) {
            drag.lastAngle = null;
            return;
        }

        const currentAngle = pointerAngle(event, center);
        if (drag.lastAngle !== null) {
            const delta = (currentAngle - drag.lastAngle + 540) % 360 - 180;
            setAngle(angle + delta);
        }
        drag.lastAngle = currentAngle;
    });

    function stopTurning(event) {
        if (drag?.id === event.pointerId) {
            drag = null;
            dial.classList.remove("is-turning");
            rememberPosition();
        }
    }

    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
        dial.addEventListener(event, stopTurning);
    }

    dial.addEventListener("keydown", event => {
        const targets = {
            ArrowLeft: angle - 12,
            ArrowDown: angle - 12,
            ArrowRight: angle + 12,
            ArrowUp: angle + 12,
            PageDown: Math.max(0, (activeIndex - 1) * degreesPerTape),
            PageUp: Math.min(lastAngle, (activeIndex + 1) * degreesPerTape),
            Home: 0,
            End: lastAngle,
        };
        if (Object.hasOwn(targets, event.key)) {
            event.preventDefault();
            setAngle(targets[event.key]);
            rememberPosition();
        }
    });

    previous.addEventListener("click", () => {
        if (activeIndex > 0) {
            setAngle((activeIndex - 1) * degreesPerTape);
            rememberPosition();
        }
    });
    if (revealTape) {
        revealTape.addEventListener("click", () => {
            setAngle(activeIndex * degreesPerTape + degreesToRead);
            rememberPosition();
        });
    }
    next.addEventListener("click", () => {
        if (activeIndex < lastIndex) {
            setAngle((activeIndex + 1) * degreesPerTape);
            rememberPosition();
        }
    });

    function rememberPosition() {
        window.twoFacedPreferences?.saveTapePosition(angle);
    }

    document.addEventListener("two-faced-preference-change", rememberPosition);
    setAngle(window.twoFacedPreferences?.loadTapePosition() ?? 0);
}
