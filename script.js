const editor = document.getElementById("codeEditor");

const suggestionBox = document.getElementById("suggestionBox");

const ghostText = document.getElementById("ghostText");

const files = document.querySelectorAll(".file");

const fileTab = document.getElementById("fileTab");

const lineNumbers = document.getElementById("lineNumbers");

const languageStatus = document.getElementById("languageStatus");


let currentFile = "main.py";

let currentSuggestions = [];

let selectedIndex = 0;

let currentPrefix = "";


const languages = {
    ".py": "Python",
    ".js": "JavaScript",
    ".java": "Java",
    ".c": "C",
    ".cpp": "C++",
    ".html": "HTML",
    ".css": "CSS",
    ".sql": "SQL"
};


files.forEach(file => {

    file.addEventListener("click", () => {

        files.forEach(item => item.classList.remove("active"));

        file.classList.add("active");

        currentFile = file.dataset.file;

        fileTab.textContent = currentFile;

        const extension = "." + currentFile.split(".").pop();

        languageStatus.textContent = languages[extension];

        editor.value = "";

        hideSuggestions();

        updateLines();

    });

});


async function searchSuggestions() {

    const cursor = editor.selectionStart;

    const before = editor.value.slice(0, cursor);

    const match = before.match(/[a-zA-Z_][a-zA-Z0-9_]*$/);

    if (!match) {

        hideSuggestions();

        return;

    }

    const prefix = match[0];

    currentPrefix = prefix;

    try {

        const response = await fetch(
            `/api/suggest?q=${encodeURIComponent(prefix)}&file=${encodeURIComponent(currentFile)}`
        );

        const data = await response.json();

        if (editor.selectionStart !== cursor ||
            currentPrefix !== prefix) {
            return;
        }

        currentSuggestions = data.suggestions;

        selectedIndex = 0;

        showSuggestions(data.suggestions);

        showGhostText();

        updatePerformance(data);

    }

    catch (error) {

        hideSuggestions();

        console.error(error);

    }

}


function showSuggestions(words) {

    suggestionBox.innerHTML = "";

    if (words.length === 0) {

        hideSuggestions();

        return;

    }

    suggestionBox.classList.remove("hidden");

    words.forEach((item, index) => {

        const row = document.createElement("div");

        row.className = "suggestion-item";

        if (index === selectedIndex) {
            row.classList.add("selected");
        }

        const name = document.createElement("span");

        name.textContent = item.word;

        const popularity = document.createElement("span");

        popularity.textContent = item.popularity;

        row.append(name, popularity);

        row.addEventListener("mousedown", event => {

            event.preventDefault();

            chooseSuggestion(item.word);

        });

        suggestionBox.appendChild(row);

    });

}


function showGhostText() {

    ghostText.textContent = "";

    if (!currentSuggestions.length) return;

    const best = currentSuggestions[selectedIndex];

    const completion = best.word;

    if (!completion.toLowerCase().startsWith(currentPrefix.toLowerCase())) {
        return;
    }

    const remaining = completion.slice(currentPrefix.length);

    if (!remaining) return;

    const before = editor.value.slice(0, editor.selectionStart);

    const lines = before.split("\n");

    const currentLine = lines.length - 1;

    const column = lines[currentLine].length;

    const textBeforeCursor = lines[currentLine].slice(0, column);

    const style = window.getComputedStyle(editor);

    const canvas = document.createElement("canvas");

    const context = canvas.getContext("2d");

    context.font = style.font;

    const left = context.measureText(textBeforeCursor).width;

    const top = currentLine * 24;

    ghostText.style.left = left + "px";

    ghostText.style.top = top + "px";

    ghostText.style.transform =
        `translate(${-editor.scrollLeft}px, ${-editor.scrollTop}px)`;

    ghostText.textContent = remaining;

}


function chooseSuggestion(word) {

    const cursor = editor.selectionStart;

    const before = editor.value.slice(0, cursor);

    const after = editor.value.slice(cursor);

    const match = before.match(/[a-zA-Z_][a-zA-Z0-9_]*$/);

    if (!match) return;

    const updatedBefore =
        before.slice(0, before.length - match[0].length) + word;

    editor.value = updatedBefore + after;

    const newCursor = updatedBefore.length;

    editor.focus();

    editor.setSelectionRange(newCursor, newCursor);

    hideSuggestions();

    updateLines();

}


function hideSuggestions() {

    suggestionBox.classList.add("hidden");

    ghostText.textContent = "";

    currentSuggestions = [];

    selectedIndex = 0;

}


function updatePerformance(data) {

    document.getElementById("totalWords").textContent =
        data.total_words;

    document.getElementById("matches").textContent =
        data.matches;

    document.getElementById("operations").textContent =
        data.trie_operations;

    document.getElementById("searchTime").textContent =
        data.search_time + " ms";

    document.getElementById("engineNote").textContent =
        "Trie search completed successfully.";

}


function updateLines() {

    const count = editor.value.split("\n").length;

    lineNumbers.textContent = Array.from(
        { length: count },
        (_, index) => index + 1
    ).join("\n");

}


editor.addEventListener("input", () => {

    searchSuggestions();

    updateLines();

});


editor.addEventListener("keydown", event => {

    if (event.key === "Tab") {

        if (currentSuggestions.length > 0) {

            event.preventDefault();

            chooseSuggestion(
                currentSuggestions[selectedIndex].word
            );

        }

        return;

    }


    if (suggestionBox.classList.contains("hidden")) {
        return;
    }


    if (event.key === "ArrowDown") {

        event.preventDefault();

        selectedIndex = Math.min(
            selectedIndex + 1,
            currentSuggestions.length - 1
        );

        showSuggestions(currentSuggestions);

        showGhostText();

    }


    else if (event.key === "ArrowUp") {

        event.preventDefault();

        selectedIndex = Math.max(
            selectedIndex - 1,
            0
        );

        showSuggestions(currentSuggestions);

        showGhostText();

    }


    else if (event.key === "Enter") {

        event.preventDefault();

        if (currentSuggestions[selectedIndex]) {

            chooseSuggestion(
                currentSuggestions[selectedIndex].word
            );

        }

    }


    else if (event.key === "Escape") {

        hideSuggestions();

    }

});


editor.addEventListener("click", searchSuggestions);


editor.addEventListener("scroll", () => {

    lineNumbers.scrollTop = editor.scrollTop;

    showGhostText();

});
