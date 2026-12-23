
const switchCameraButton = document.getElementById("switchCamera");

let facingMode = "user";
const camera = document.getElementById("camera");
const startButton = document.getElementById("startCamera");
const stopButton = document.getElementById("stopCamera");
const placeholder = document.getElementById("camera-placeholder");
const status = document.getElementById("status");

let cameraStream = null;


async function startCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: facingMode }
            },
            audio: false
        });

        camera.srcObject = cameraStream;

        camera.style.display = "block";
        placeholder.style.display = "none";

        await camera.play();

        startButton.disabled = true;
        stopButton.disabled = false;
        switchCameraButton.disabled = false;

        status.textContent = "Camera is ready. Say cheese!";

    } catch (error) {
        console.error(error);
        status.textContent = "Unable to access camera.";
    }
}

// Start camera
startButton.addEventListener("click", startCamera);

// Stop camera
stopButton.addEventListener("click", () => {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    camera.srcObject = null;
    camera.style.display = "none";
    placeholder.style.display = "grid";

    startButton.disabled = false;
    stopButton.disabled = true;
    switchCameraButton.disabled = true;
    captureButton.disabled = true;

    status.textContent = "Camera is currently off.";
    countdown.textContent = "READY?";
});

// Switch between front and rear cameras
switchCameraButton.addEventListener("click", async () => {
    if (!cameraStream) return;

    facingMode = facingMode === "user"
        ? "environment"
        : "user";

    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;

    status.textContent = "Switching camera...";

    await startCamera();
});


const filterButtons = document.querySelectorAll(".filter-btn");

const filters = {
    none: "none",
    bw: "grayscale(100%) contrast(115%)",
    rio: "saturate(135%) sepia(15%) brightness(105%)",
    portra: "saturate(85%) sepia(20%) contrast(90%) brightness(105%)",
    retro: "sepia(25%) saturate(75%) contrast(90%)",
    sepia: "sepia(100%)"
};

filterButtons.forEach(button => {
    button.addEventListener("click", () => {

        const selectedFilter = button.dataset.filter;

        // Apply filter to webcam
        camera.style.filter = filters[selectedFilter];

        // Update active button
        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
    });
});


const captureButton = document.getElementById("captureButton");
const countdown = document.getElementById("countdown");
const capturedPhotos = document.getElementById("capturedPhotos");
const photoStrip = document.getElementById("photoStrip");
const generateStrip = document.getElementById("generateStrip");
const downloadStrip = document.getElementById("downloadStrip");

let photoData = [];

// Enable capture when camera starts
startButton.addEventListener("click", () => {
    camera.addEventListener("loadeddata", () => {
        captureButton.disabled = false;
    }, { once: true });
});

// Disable capture when camera stops
stopButton.addEventListener("click", () => {
    captureButton.disabled = true;
    countdown.textContent = "READY?";
});

function wait(seconds) {
    return new Promise(resolve => {
        setTimeout(resolve, seconds * 1000);
    });
}

async function startCountdown() {
    for (let i = 3; i >= 1; i--) {
        countdown.textContent = i;
        await wait(1);
    }

    countdown.textContent = "SNAP!";
    await wait(0.3);
}

function takePicture() {
    const canvas = document.createElement("canvas");

    canvas.width = camera.videoWidth;
    canvas.height = camera.videoHeight;

    const context = canvas.getContext("2d");

    // Apply the currently selected filter
    context.filter = camera.style.filter || "none";

    // Mirror the photo to match the selfie preview
    context.translate(canvas.width, 0);
    context.scale(-1, 1);

    context.drawImage(camera, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/png");
}

captureButton.addEventListener("click", async () => {
    if (!cameraStream || camera.readyState < 2) return;

    captureButton.disabled = true;
    capturedPhotos.innerHTML = "";
    photoData = [];
photoStrip.style.display = "none";
generateStrip.disabled = true;
downloadStrip.disabled = true;

    for (let i = 0; i < 4; i++) {
        await startCountdown();

        const photo = takePicture();
        photoData.push(photo);

        const image = document.createElement("img");
        image.src = photo;

        capturedPhotos.appendChild(image);

        generateStrip.disabled = false;

        countdown.textContent = `PHOTO ${i + 1} / 4`;

        if (i < 3) {
            await wait(1);
        }
    }

    countdown.textContent = "ALL FOUR SHOTS CAPTURED!";
    captureButton.disabled = false;
});



generateStrip.addEventListener("click", async () => {

    if (photoData.length !== 4) return;

    const ctx = photoStrip.getContext("2d");

    const stripWidth = 600;
    const photoWidth = 520;
    const photoHeight = 390;
    const border = 40;
    const spacing = 20;
    const footerHeight = 150;

    const stripHeight =
        (border * 2) +
        (photoHeight * 4) +
        (spacing * 3) +
        footerHeight;

    photoStrip.width = stripWidth;
    photoStrip.height = stripHeight;

    // White background
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, stripWidth, stripHeight);

    // Load and draw all four photos
    for (let i = 0; i < 4; i++) {

        const img = new Image();
        img.src = photoData[i];

        await new Promise(resolve => {
            img.onload = resolve;
        });

        const x = border;
        const y = border + i * (photoHeight + spacing);

        ctx.drawImage(
            img,
            x,
            y,
            photoWidth,
            photoHeight
        );
    }

    // Footer text
    ctx.fillStyle = "#39352f";
    ctx.textAlign = "center";

    ctx.font = "bold 28px Georgia";
    ctx.fillText(
        "FRAME.",
        stripWidth / 2,
        stripHeight - 85
    );

    ctx.font = "16px Arial";
    ctx.fillText(
        new Date().toLocaleDateString(),
        stripWidth / 2,
        stripHeight - 48
    );

    // Show finished strip
    photoStrip.style.display = "block";
    downloadStrip.disabled = false;

});

// Download photo strip
downloadStrip.addEventListener("click", () => {

    const link = document.createElement("a");

    link.download = "FRAME-photo-strip.png";
    link.href = photoStrip.toDataURL("image/png");

    link.click();

});
