{
    const archive = document.querySelector(".tape-archive");
    const dial = archive.querySelector(".vhs-dial");
    const slot = archive.querySelector(".vhs-label");
    const counter = archive.querySelector(".vhs-counter");
    const heading = archive.querySelector(".vhs-chapter h3");
    const words = archive.querySelector(".vhs-words");
    const announcement = archive.querySelector(".vhs-announcement");
    const previous = archive.querySelector('[data-step="-1"]');
    const next = archive.querySelector('[data-step="1"]');
    const chapters = [
        ["Last Train", "You hear a train coming down a tunnel under Vienna. You can’t see its lights yet, but you have to get off the tracks."],
        ["Dylan", "You play as Dylan. He’s 20, and you hear what he’s thinking as you explore. What he thinks happened doesn’t always match what you find."],
        ["Playback", "Some recordings are hard to make out. The notes you find can help you understand what you just heard, or make you doubt it."],
        ["The Playground", "You pass a playground in Vienna. One swing is moving even though nobody is sitting on it."],
        ["Two Knocks", "Dylan knocks on a closed door. Someone knocks back. The next time you hear it, you might want to listen before touching the handle."],
        ["Hallway Lights", "The lights switch on one by one, starting at the far end of the hall. You can see a little more with each click."],
        ["Footsteps", "You hear footsteps behind you. Around the next corner, they go quiet. You have to decide whether to stop or keep moving."],
        ["The Coin", "When Dylan can’t decide what to do, he sometimes flips a coin. It’s a quick way to make a choice when there’s no time to think."],
        ["Found Footage", "Dylan finds a camera with a recording on it. It gives you a second look at a place you thought was empty."],
        ["The Other Face", "Dylan gets to choose what he shows other people. You decide when he tells the truth and when he puts on an act."],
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
        dial.setAttribute("aria-valuenow", Math.round(angle / lastAngle * 100));
        dial.setAttribute("aria-valuetext", "Tape " + (index + 1) + " of " + chapters.length + ": "
            + chapter.title + ". " + count + " of " + chapter.tokens.length + " words.");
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
