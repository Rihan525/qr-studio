
// ======================================
// QR STUDIO - VERSION 2.0
// ======================================

const qrText = document.getElementById("qrText");
const qrType = document.getElementById("qrType");
const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const shareBtn = document.getElementById("shareBtn");
const qrResult = document.getElementById("qrResult");

const standardFields = document.getElementById("standardFields");
const instagramFields = document.getElementById("instagramFields");
const whatsappFields = document.getElementById("whatsappFields");
const upiFields = document.getElementById("upiFields");

const qrColor = document.getElementById("qrColor");
const bgColor = document.getElementById("bgColor");
const logoInput = document.getElementById("logoInput");

let qrHistory = [];
let currentPayload = "";
let currentCanvas = null;
let scanner = null;
let isScanning = false;

// ======================================
// 1. TAB SYSTEM
// ======================================

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", async () => {

        if (isScanning && tab.dataset.tab !== "scan") {
            await stopScanner();
        }

        document.querySelectorAll(".tab").forEach(t => {
            t.classList.remove("active");
        });

        document.querySelectorAll(".section").forEach(s => {
            s.classList.remove("active");
        });

        tab.classList.add("active");

        document.getElementById(tab.dataset.tab)
            .classList.add("active");
    });
});

// ======================================
// 2. QR TYPE CHANGE
// ======================================

qrType.addEventListener("change", () => {

    standardFields.hidden = true;
    instagramFields.hidden = true;
    whatsappFields.hidden = true;
    upiFields.hidden = true;

    if (qrType.value === "text") {
        standardFields.hidden = false;
    }

    if (qrType.value === "instagram") {
        instagramFields.hidden = false;
    }

    if (qrType.value === "whatsapp") {
        whatsappFields.hidden = false;
    }

    if (qrType.value === "upi") {
        upiFields.hidden = false;
    }
});

// ======================================
// 3. GET QR CONTENT
// ======================================

function getQRContent() {

    const type = qrType.value;

    if (type === "text") {

        const value = qrText.value.trim();

        if (!value) {
            alert("Please enter text or URL!");
            return null;
        }

        return {
            payload: value,
            label: value,
            type
        };
    }

    if (type === "instagram") {

        let username = document
            .getElementById("instagramUsername")
            .value.trim();

        username = username.replace(/^@/, "");

        if (!/^[a-zA-Z0-9._]{1,30}$/.test(username)) {
            alert("Please enter a valid Instagram username!");
            return null;
        }

        return {
            payload: "https://www.instagram.com/" + username + "/",
            label: "Instagram: @" + username,
            type
        };
    }

    if (type === "whatsapp") {

        const number = document
            .getElementById("whatsappNumber")
            .value.replace(/\D/g, "");

        const message = document
            .getElementById("whatsappMessage")
            .value.trim();

        if (number.length < 8 || number.length > 15) {
            alert("Please enter a valid WhatsApp number with country code!");
            return null;
        }

        const url = new URL("https://wa.me/" + number);

        if (message) {
            url.searchParams.set("text", message);
        }

        return {
            payload: url.toString(),
            label: "WhatsApp: " + number,
            type
        };
    }

    if (type === "upi") {

        const upi = document.getElementById("upiId")
            .value.trim();

        const name = document.getElementById("upiName")
            .value.trim();

        const amount = document.getElementById("upiAmount")
            .value.trim();

        if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]+$/.test(upi)) {
            alert("Please enter a valid UPI ID!");
            return null;
        }

        if (!name) {
            alert("Please enter payee name!");
            return null;
        }

        if (amount && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
            alert("Please enter a valid payment amount!");
            return null;
        }

        const params = new URLSearchParams();

        params.set("pa", upi);
        params.set("pn", name);
        params.set("cu", "INR");

        if (amount) {
            params.set("am", amount);
        }

        return {
            payload: "upi://pay?" + params.toString(),
            label: "UPI: " + upi,
            type
        };
    }

    return null;
}

// ======================================
// 4. GENERATE QR CODE
// ======================================

generateBtn.addEventListener("click", () => {

    if (typeof QRCode === "undefined") {
        alert("QR library load nahi hui. Internet check karo!");
        return;
    }

    const data = getQRContent();

    if (!data) return;

    createQR(data, true);
});

function createQR(data, save = true) {

    currentPayload = data.payload;
    currentCanvas = null;

    qrResult.innerHTML = "";
    downloadBtn.hidden = true;
    shareBtn.hidden = true;

    try {

        new QRCode(qrResult, {
            text: data.payload,
            width: 250,
            height: 250,
            colorDark: qrColor.value,
            colorLight: bgColor.value,
            correctLevel: QRCode.CorrectLevel.H
        });

        const logoFile = logoInput.files[0];

        if (logoFile) {

            const reader = new FileReader();

            reader.onload = function(event) {

                const image = new Image();

                image.onload = async function() {
                    await prepareFinalQR(image, data, save);
                };

                image.src = event.target.result;
            };

            reader.readAsDataURL(logoFile);

        } else {

            prepareFinalQR(null, data, save);
        }

    } catch (error) {

        console.error(error);
        alert("QR generate nahi hua. Please try shorter text!");

    }
}

// ======================================
// 5. PREPARE FINAL QR WITH LOGO
// ======================================

async function prepareFinalQR(logo, data, save) {

    const originalCanvas = qrResult.querySelector("canvas");

    if (!originalCanvas) {
        alert("QR image create nahi hui. Please try again!");
        return;
    }

    const finalCanvas = document.createElement("canvas");

    finalCanvas.width = originalCanvas.width;
    finalCanvas.height = originalCanvas.height;

    const ctx = finalCanvas.getContext("2d");

    ctx.drawImage(originalCanvas, 0, 0);

    if (logo) {

        const size = finalCanvas.width * 0.22;
        const x = (finalCanvas.width - size) / 2;
        const y = (finalCanvas.height - size) / 2;

        ctx.fillStyle = bgColor.value;
        ctx.fillRect(x - 7, y - 7, size + 14, size + 14);

        ctx.drawImage(logo, x, y, size, size);
    }

    currentCanvas = finalCanvas;

    qrResult.innerHTML = "";
    qrResult.appendChild(finalCanvas);

    downloadBtn.hidden = false;
    shareBtn.hidden = false;

    if (save) {
        addToHistory(data);
    }
}

// ======================================
// 6. DOWNLOAD QR CODE
// ======================================

downloadBtn.addEventListener("click", () => {

    if (!currentCanvas) {
        alert("First generate a QR code!");
        return;
    }

    const link = document.createElement("a");

    link.download = "QR-Studio.png";
    link.href = currentCanvas.toDataURL("image/png");

    link.click();
});

// ======================================
// 7. SHARE QR CODE
// ======================================

shareBtn.addEventListener("click", async () => {

    if (!currentCanvas) {
        alert("Generate QR code first!");
        return;
    }

    try {

        const blob = await new Promise(resolve => {
            currentCanvas.toBlob(resolve, "image/png");
        });

        if (!blob) {
            throw new Error("Image conversion failed");
        }

        const file = new File([blob], "QR-Studio.png", {
            type: "image/png"
        });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {

            await navigator.share({
                title: "My QR Code",
                text: "Created with QR Studio",
                files: [file]
            });

        } else if (navigator.share) {

            await navigator.share({
                title: "My QR Code",
                text: currentPayload
            });

        } else {

            await navigator.clipboard.writeText(currentPayload);
            alert("QR content copied! You can share it now.");
        }

    } catch (error) {

        if (error.name !== "AbortError") {
            console.error(error);
            alert("Sharing unavailable. Please download the QR instead.");
        }
    }
});

// ======================================
// 8. QR HISTORY
// ======================================

function loadHistory() {

    try {
        qrHistory = JSON.parse(
            localStorage.getItem("qrStudioHistory")
        ) || [];
    } catch {
        qrHistory = [];
    }

    renderHistory();
}

function addToHistory(data) {

    const item = {
        payload: data.payload,
        label: data.label,
        type: data.type,
        color: qrColor.value,
        background: bgColor.value,
        date: new Date().toLocaleString()
    };

    qrHistory.unshift(item);

    qrHistory = qrHistory.slice(0, 30);

    try {
        localStorage.setItem(
            "qrStudioHistory",
            JSON.stringify(qrHistory)
        );
    } catch (error) {
        console.error("History storage failed:", error);
    }

    renderHistory();
}

function renderHistory() {

    const list = document.getElementById("historyList");

    list.innerHTML = "";

    if (qrHistory.length === 0) {

        list.innerHTML = '<p class="empty-message">No QR history yet.</p>';
        return;
    }

    qrHistory.forEach((item, index) => {

        const card = document.createElement("div");
        card.className = "history-item";

        const title = document.createElement("p");
        title.textContent = item.label;

        const date = document.createElement("p");
        date.textContent = item.date;

        const openBtn = document.createElement("button");
        openBtn.textContent = "Generate Again";

        openBtn.addEventListener("click", () => {

            qrColor.value = item.color || "#111827";
            bgColor.value = item.background || "#ffffff";

            document.querySelector('[data-tab="generate"]').click();

            createQR({
                payload: item.payload,
                label: item.label,
                type: item.type
            }, false);
        });

        card.appendChild(title);
        card.appendChild(date);
        card.appendChild(openBtn);

        list.appendChild(card);
    });
}

// Clear history
document.getElementById("clearHistoryBtn")
    .addEventListener("click", () => {

        if (!confirm("Are you sure you want to clear all history?")) {
            return;
        }

        qrHistory = [];

        localStorage.removeItem("qrStudioHistory");

        renderHistory();
    });

// ======================================
// 9. QR SCANNER
// ======================================

const startScanBtn = document.getElementById("startScanBtn");
const stopScanBtn = document.getElementById("stopScanBtn");
const scanResult = document.getElementById("scanResult");
const copyScanBtn = document.getElementById("copyScanBtn");

startScanBtn.addEventListener("click", async () => {

    if (isScanning) return;

    if (typeof Html5Qrcode === "undefined") {
        alert("Scanner library load nahi hui. Internet check karo!");
        return;
    }

    try {

        scanner = new Html5Qrcode("reader");

        await scanner.start(
            { facingMode: "environment" },
            {
                fps: 10,
                qrbox: { width: 220, height: 220 }
            },
            async (decodedText) => {

                scanResult.textContent = decodedText;

                copyScanBtn.hidden = false;

                await stopScanner();

            },
            () => {}
        );

        isScanning = true;

        startScanBtn.hidden = true;
        stopScanBtn.hidden = false;

        scanResult.textContent = "Camera scanning started...";

    } catch (error) {

        console.error(error);
        alert("Camera start nahi hua. Camera permission allow karo aur HTTPS par website open karo.");

        scanner = null;
    }
});

async function stopScanner() {

    if (scanner && isScanning) {

        try {
            await scanner.stop();
            await scanner.clear();
        } catch (error) {
            console.error(error);
        }
    }

    scanner = null;
    isScanning = false;

    startScanBtn.hidden = false;
    stopScanBtn.hidden = true;
}

stopScanBtn.addEventListener("click", stopScanner);

// Copy scan result
copyScanBtn.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(scanResult.textContent);

        alert("Scanned result copied!");

    } catch {
        alert("Copy unavailable. Please select and copy the text.");
    }
});

// ======================================
// 10. INITIALIZE APP
// ======================================

loadHistory();
qrType.dispatchEvent(new Event("change"));

console.log("QR Studio Version 2.0 Loaded Successfully!");
