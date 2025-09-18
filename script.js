const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const MORSE_CODE = { 'A':'.-', 'B':'-...', 'C':'-.-.', 'D':'-..', 'E':'.', 'F':'..-.', 'G':'--.', 'H':'....', 'I':'..', 'J':'.---', 'K':'-.-', 'L':'.-..', 'M':'--', 'N':'-.', 'O':'---', 'P':'.--.', 'Q':'--.-', 'R':'.-.', 'S':'...', 'T':'-', 'U':'..-', 'V':'...-', 'W':'.--', 'X':'-..-', 'Y':'-.--', 'Z':'--..', '1':'.----', '2':'..---', '3':'...--', '4':'....-', '5':'.....', '6':'-....', '7':'--...', '8':'---..', '9':'----.', '0':'-----', ',':'--..--', '.':'.-.-.-', '?':'..--..', '/':'-..-.', '-':'-....-', '(':'-.--.', ')':'-.--.-' };
const BACONIAN_ALPHABET = { 'A':'aaaaa', 'B':'aaaab', 'C':'aaaba', 'D':'aaabb', 'E':'aabaa', 'F':'aabab', 'G':'aabba', 'H':'aabbb', 'I':'abaaa', 'J':'abaab', 'K':'ababa', 'L':'ababb', 'M':'abbaa', 'N':'abbab', 'O':'abbba', 'P':'abbbb', 'Q':'baaaa', 'R':'baaab', 'S':'baaba', 'T':'baabb', 'U':'babaa', 'V':'babab', 'W':'babba', 'X':'babbb', 'Y':'bbaaa', 'Z':'bbaab' };

const dom = {
    plaintext: document.getElementById('plaintext'), cipher: document.getElementById('cipher'), key: document.getElementById('key'),
    encryptBtn: document.getElementById('encrypt-btn'), decryptBtn: document.getElementById('decrypt-btn'),
    output: document.getElementById('output'), copyBtn: document.getElementById('copy-btn'),
    messageBox: document.getElementById('message-box'), stepExplanation: document.getElementById('step-explanation'),
    visualizers: { caesar: document.getElementById('caesar-visualizer'), vigenere: document.getElementById('vigenere-visualizer'), railfence: document.getElementById('railfence-visualizer'), baconian: document.getElementById('baconian-visualizer'), morse: document.getElementById('morse-visualizer'), aes: document.getElementById('aes-visualizer') },
    caesar: { plain: document.getElementById('plain-alphabet'), cipher: document.getElementById('cipher-alphabet') },
    vigenere: { table: document.getElementById('vigenere-table') }, railfence: { rails: document.getElementById('railfence-rails') },
    baconian: { grid: document.getElementById('baconian-alphabet-grid') }, morse: { display: document.getElementById('morse-conversion-display') }
};

const cipherExamples = {
    caesar: { key: '3', placeholder: 'e.g., 3' }, vigenere: { key: 'KEY', placeholder: 'e.g., KEYWORD' },
    railfence: { key: '3', placeholder: 'e.g., 3 (number of rails)' }, baconian: { key: 'ab', placeholder: 'Two distinct chars, e.g., ab' },
    morse: { key: '', placeholder: 'No key needed' }, aes: { key: 'SecurePass123!', placeholder: 'A strong password' }
};

let animationTimeout;

// --- Event Listeners ---
dom.encryptBtn.addEventListener('click', () => processText(true)); dom.decryptBtn.addEventListener('click', () => processText(false));
dom.copyBtn.addEventListener('click', copyToClipboard); dom.cipher.addEventListener('change', setupUIForCipher);

// --- UI Setup ---
function setupUIForCipher() {
    const selectedCipher = dom.cipher.value;
    Object.values(dom.visualizers).forEach(v => v.classList.add('hidden'));
    dom.visualizers[selectedCipher].classList.remove('hidden');
    const example = cipherExamples[selectedCipher];
    dom.key.value = example.key; dom.key.placeholder = example.placeholder;
    dom.key.disabled = selectedCipher === 'morse';

    switch (selectedCipher) {
        case 'caesar': initializeCaesarVisualizer(0); dom.stepExplanation.textContent = 'Caesar Cipher: Letters are shifted by a fixed amount.'; break;
        case 'vigenere': initializeVigenereVisualizer(); dom.stepExplanation.textContent = 'Vigenère Cipher: A polyalphabetic cipher using a keyword.'; break;
        case 'railfence': dom.stepExplanation.textContent = 'Rail Fence: Text is written in a zigzag pattern.'; break;
        case 'baconian': initializeBaconianVisualizer(); dom.stepExplanation.textContent = 'Baconian: Each letter is replaced by a 5-char group.'; break;
        case 'morse': dom.morse.display.innerHTML = ''; dom.stepExplanation.textContent = 'Morse Code: An encoding scheme using dots and dashes.'; break;
        case 'aes': dom.stepExplanation.textContent = 'AES: A modern, secure block cipher standard.'; break;
    }
}

function initializeCaesarVisualizer(shift) {
    dom.caesar.plain.innerHTML = ALPHABET.map(l => `<div id="plain-${l}" class="cipher-block">${l}</div>`).join('');
    const shiftedAlphabet = ALPHABET.map((_, i) => ALPHABET[(i + shift + 26) % 26]);
    dom.caesar.cipher.innerHTML = shiftedAlphabet.map((l, i) => `<div id="cipher-${ALPHABET[i]}" class="cipher-block">${l}</div>`).join('');
}
function initializeVigenereVisualizer() {
    let html = `<div class="cipher-block vigenere-cell bg-gray-700"></div>`;
    ALPHABET.forEach(l => html += `<div class="cipher-block vigenere-cell bg-gray-700 font-bold" data-col="${l}">${l}</div>`);
    for (let i = 0; i < 26; i++) {
        const rowLetter = ALPHABET[i];
        html += `<div class="cipher-block vigenere-cell bg-gray-700 font-bold" data-row="${rowLetter}">${rowLetter}</div>`;
        for (let j = 0; j < 26; j++) html += `<div class="cipher-block vigenere-cell" data-row="${rowLetter}" data-col="${ALPHABET[j]}">${ALPHABET[(i + j) % 26]}</div>`;
    }
    dom.vigenere.table.innerHTML = html;
}
function initializeBaconianVisualizer() {
    dom.baconian.grid.innerHTML = Object.entries(BACONIAN_ALPHABET).map(([letter, code]) => 
        `<div id="baconian-${letter}" class="baconian-item font-mono p-2"><b>${letter}</b>: ${code}</div>`
    ).join('');
}

// --- Core Processing Logic ---
async function processText(isEncrypt) {
    clearTimeout(animationTimeout);
    dom.output.value = ''; dom.messageBox.textContent = '';
    const text = dom.plaintext.value; const cipherType = dom.cipher.value; const key = dom.key.value;
    if (!text) { showMessage("Please enter some text."); return; }
    toggleButtons(false);
    try {
        switch(cipherType) {
            case 'caesar': const shift = parseInt(key); if(isNaN(shift)) { showMessage("Key must be a number."); break; } initializeCaesarVisualizer(isEncrypt ? shift : -shift); animateCaesar(text.toUpperCase(), isEncrypt ? shift : -shift, 0); break;
            case 'vigenere': const vKey = key.toUpperCase().replace(/[^A-Z]/g, ''); if(!vKey) { showMessage("Key must be alphabetic."); break; } animateVigenere(text.toUpperCase(), vKey, isEncrypt, 0); break;
            case 'railfence': const rails = parseInt(key); if(isNaN(rails) || rails < 2) { showMessage("Key (rails) must be a number > 1."); break; } await animateRailFence(text, rails, isEncrypt); break;
            case 'baconian': if (key.length !== 2 || key[0] === key[1]) { showMessage("Key must be 2 different characters."); break; } animateBaconian(text.toUpperCase(), key, isEncrypt, 0); break;
            case 'morse': animateMorse(text.toUpperCase(), isEncrypt, 0); break;
            case 'aes': if(key.length < 8) { showMessage("AES password must be at least 8 characters."); break; } await processAES(text, key, isEncrypt); break;
        }
    } catch (error) { console.error("Processing Error:", error); showMessage(`Error: ${error.message}`); toggleButtons(true); }
}

// --- Animation Engines ---
function animateCaesar(text, shift, index) { if (index >= text.length) { dom.stepExplanation.textContent = 'Processing Complete!'; toggleButtons(true); return; } document.querySelectorAll('.cipher-block').forEach(el => el.classList.remove('highlight-plain', 'highlight-cipher')); const char = text[index]; if (ALPHABET.includes(char)) { const plainIndex = ALPHABET.indexOf(char); const cipherIndex = (plainIndex + shift + 26) % 26; const cipherChar = ALPHABET[cipherIndex]; document.getElementById(`plain-${char}`).classList.add('highlight-plain'); document.getElementById(`cipher-${char}`).classList.add('highlight-cipher'); dom.stepExplanation.innerHTML = `Step ${index + 1}: Plain '<b>${char}</b>' &rarr; Shift by ${shift} &rarr; Cipher '<b>${cipherChar}</b>'`; dom.output.value += cipherChar; } else { dom.stepExplanation.innerHTML = `Step ${index + 1}: Skipping non-alphabetic character '<b>${char}</b>'`; dom.output.value += char; } animationTimeout = setTimeout(() => animateCaesar(text, shift, index + 1), 400); }
function animateVigenere(text, key, isEncrypt, index, keyIndex = 0) { if (index >= text.length) { dom.stepExplanation.textContent = 'Processing Complete!'; toggleButtons(true); return; } document.querySelectorAll('.vigenere-cell').forEach(el => el.classList.remove('highlight-plain', 'highlight-key', 'highlight-cipher')); const char = text[index]; let nextKeyIndex = keyIndex; if (ALPHABET.includes(char)) { const keyChar = key[keyIndex % key.length]; const plainIndex = ALPHABET.indexOf(char); const keyIndexVal = ALPHABET.indexOf(keyChar); const shift = isEncrypt ? keyIndexVal : -keyIndexVal; const cipherChar = ALPHABET[(plainIndex + shift + 26) % 26]; document.querySelectorAll(`[data-col="${char}"]`).forEach(el => el.classList.add('highlight-plain')); document.querySelectorAll(`[data-row="${keyChar}"]`).forEach(el => el.classList.add('highlight-key')); document.querySelector(`[data-row="${keyChar}"][data-col="${char}"]`).classList.add('highlight-cipher'); dom.stepExplanation.innerHTML = `Step ${index+1}: Plain '<b>${char}</b>' + Key '<b>${keyChar}</b>' &rarr; Cipher '<b>${cipherChar}</b>'`; dom.output.value += cipherChar; nextKeyIndex++; } else { dom.stepExplanation.innerHTML = `Step ${index + 1}: Skipping non-alphabetic character '<b>${char}</b>'`; dom.output.value += char; } animationTimeout = setTimeout(() => animateVigenere(text, key, isEncrypt, index + 1, nextKeyIndex), 600); }
async function animateRailFence(text, rails, isEncrypt) { dom.railfence.rails.innerHTML = ''; for (let i = 0; i < rails; i++) dom.railfence.rails.innerHTML += `<div class="rail" id="rail-${i}"></div>`; if (isEncrypt) { dom.stepExplanation.textContent = 'Building the fence...'; const fence = new Array(rails).fill(0).map(() => []); let rail = 0; let dir = 1; for (let i = 0; i < text.length; i++) { fence[rail].push(text[i]); const railEl = document.getElementById(`rail-${rail}`); const charEl = document.createElement('div'); charEl.className = 'cipher-block rail-char'; charEl.textContent = text[i]; charEl.style.left = `${i * 35}px`; railEl.appendChild(charEl); await new Promise(r => setTimeout(r, 50)); charEl.style.opacity = '1'; charEl.style.transform = 'scale(1)'; rail += dir; if (rail === 0 || rail === rails - 1) dir *= -1; } dom.stepExplanation.textContent = 'Reading ciphertext from rails.'; await new Promise(r => setTimeout(r, 1000)); let result = ''; for (let i = 0; i < rails; i++) { const railEl = document.getElementById(`rail-${i}`); for(const charEl of railEl.children) { charEl.classList.add('highlight-key'); result += charEl.textContent; dom.output.value = result; await new Promise(r => setTimeout(r, 50)); } } dom.output.value = fence.flat().join(''); } else { dom.stepExplanation.textContent = 'Reconstructing fence pattern...'; const railLengths = new Array(rails).fill(0); let rail = 0, dir = 1; for (let i = 0; i < text.length; i++) { railLengths[rail]++; rail += dir; if (rail === 0 || rail === rails - 1) dir *= -1; } dom.stepExplanation.textContent = 'Populating rails from ciphertext...'; let textIndex = 0; const fence = []; for (let i = 0; i < rails; i++) { fence[i] = text.substring(textIndex, textIndex + railLengths[i]).split(''); textIndex += railLengths[i]; } let result = ''; rail = 0; dir = 1; for (let i = 0; i < text.length; i++) { result += fence[rail].shift(); rail += dir; if (rail === 0 || rail === rails - 1) dir *= -1; } dom.output.value = result; dom.stepExplanation.textContent = 'Reading plaintext in zigzag pattern.'; } dom.stepExplanation.textContent += ' Processing Complete!'; toggleButtons(true); }
function animateBaconian(text, key, isEncrypt, index) {
    if (isEncrypt && index >= text.length) { dom.stepExplanation.textContent = 'Processing Complete!'; toggleButtons(true); return; }
    document.querySelectorAll('.baconian-item').forEach(el => el.classList.remove('highlight-plain'));
    const [charA, charB] = [key[0].toLowerCase(), key[1].toLowerCase()];

    if(isEncrypt) {
        const char = text[index];
        if (BACONIAN_ALPHABET[char]) {
            const baconCode = BACONIAN_ALPHABET[char].replace(/a/g, charA).replace(/b/g, charB);
            document.getElementById(`baconian-${char}`).classList.add('highlight-plain');
            dom.stepExplanation.innerHTML = `Step ${index+1}: Plain '<b>${char}</b>' &rarr; Cipher '<b>${baconCode}</b>'`;
            dom.output.value += baconCode;
        } else { dom.output.value += char; }
        animationTimeout = setTimeout(() => animateBaconian(text, key, isEncrypt, index + 1), 400);
    } else { // Decrypt
        const cleanText = text.toLowerCase().split('').filter(c => c === charA || c === charB).join('');
        if (index >= cleanText.length) { dom.stepExplanation.textContent = 'Processing Complete!'; toggleButtons(true); return; }
        const chunk = cleanText.substring(index, index + 5).replace(new RegExp(charA, 'g'), 'a').replace(new RegExp(charB, 'g'), 'b');
        const reverseBaconian = Object.fromEntries(Object.entries(BACONIAN_ALPHABET).map(([k, v]) => [v, k]));
        if (chunk.length === 5 && reverseBaconian[chunk]) {
            const letter = reverseBaconian[chunk];
            document.getElementById(`baconian-${letter}`).classList.add('highlight-plain');
            dom.stepExplanation.innerHTML = `Block '<b>${chunk}</b>' &rarr; Plain '<b>${letter}</b>'`;
            dom.output.value += letter;
        }
        animationTimeout = setTimeout(() => animateBaconian(text, key, isEncrypt, index + 5), 400);
    }
}
function animateMorse(text, isEncrypt, index) {
    if (isEncrypt) {
        if (index >= text.length) { dom.stepExplanation.textContent = 'Processing Complete!'; toggleButtons(true); return; }
        const char = text[index];
        if (MORSE_CODE[char]) {
            dom.output.value += MORSE_CODE[char] + ' ';
            dom.morse.display.innerHTML = `<b>${char}</b> &rarr; <span class="text-2xl">${MORSE_CODE[char]}</span>`;
        } else if (char === ' ') {
            dom.output.value += '/ ';
            dom.morse.display.innerHTML = `Space &rarr; <span class="text-2xl">/</span>`;
        }
        animationTimeout = setTimeout(() => animateMorse(text, isEncrypt, index + 1), 300);
    } else { // Decrypt
        const words = text.split(' / ');
        const reverseMorse = Object.fromEntries(Object.entries(MORSE_CODE).map(([k, v]) => [v, k]));
        let result = '';
        for (const word of words) {
            const letters = word.split(' ').filter(l => l);
            for(const letter of letters) { if (reverseMorse[letter]) result += reverseMorse[letter]; }
            result += ' ';
        }
        dom.output.value = result.trim();
        dom.morse.display.innerHTML = `Decryption complete.`;
        toggleButtons(true);
    }
}
async function processAES(text, key, isEncrypt) { const steps = document.querySelectorAll('.aes-step'); steps.forEach(s => s.classList.remove('active')); try { if(isEncrypt) { document.getElementById('aes-step-1').classList.add('active'); await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-2').classList.add('active'); await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-3').classList.add('active'); const encrypted = await aesEncrypt(text, key); dom.output.value = encrypted; await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-4').classList.add('active'); dom.stepExplanation.textContent = 'AES Encryption Complete. Output is Base64.'; } else { document.getElementById('aes-step-4').classList.add('active'); await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-3').classList.add('active'); await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-2').classList.add('active'); const decrypted = await aesDecrypt(text, key); dom.output.value = decrypted; await new Promise(r => setTimeout(r, 300)); document.getElementById('aes-step-1').classList.add('active'); dom.stepExplanation.textContent = 'AES Decryption Complete.'; } } catch(e) { showMessage(`AES Error: ${e.message}. For decryption, input must be valid Base64.`); } finally { toggleButtons(true); } }

// --- Helpers ---
function toggleButtons(enabled) { dom.encryptBtn.disabled = !enabled; dom.decryptBtn.disabled = !enabled; dom.encryptBtn.classList.toggle('opacity-50', !enabled); dom.decryptBtn.classList.toggle('opacity-50', !enabled); }
function showMessage(msg) { dom.messageBox.textContent = msg; }
function copyToClipboard() { dom.output.select(); document.execCommand('copy'); showMessage("Copied!"); setTimeout(() => dom.messageBox.textContent = '', 2000); }

// --- AES Cryptography (unchanged) ---
async function getKey(password, salt) { const enc = new TextEncoder(); const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, keyMaterial, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]); }
async function aesEncrypt(plaintext, password) { const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12)); const key = await getKey(password, salt); const encryptedContent = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext)); const result = new Uint8Array(salt.length + iv.length + encryptedContent.byteLength); result.set(salt, 0); result.set(iv, salt.length); result.set(new Uint8Array(encryptedContent), salt.length + iv.length); return btoa(String.fromCharCode.apply(null, result)); }
async function aesDecrypt(ciphertext, password) { const decodedData = new Uint8Array(atob(ciphertext).split('').map(c => c.charCodeAt(0))); const salt = decodedData.slice(0, 16); const iv = decodedData.slice(16, 28); const data = decodedData.slice(28); const key = await getKey(password, salt); const decryptedContent = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data); return new TextDecoder().decode(decryptedContent); }

// --- Initial Load ---
setupUIForCipher();
