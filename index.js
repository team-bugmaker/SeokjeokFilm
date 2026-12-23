function showScreen(screenId) { // 화면 전환
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    document.getElementById(screenId).classList.add('active');
}

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");

let cameraStream = null;

async function startCamera() {
    try {
        if (cameraStream) return;

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user"
            },
            audio: false
        });

        video.srcObject = cameraStream;

        await video.play();

        console.log("성공 줴줴이야~");

    } catch (error) {
        console.error("카메라 실행 실패 줴줴이야~ :", error);

        alert("부스 내부에 있는 인원을 불러주세요!");
        throw error;
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function countdown(seconds, message) {
    const countTime = document.querySelector(".CountTime");

    for (let i = seconds; i >= 1; i--) {
        countTime.textContent = `${message} ${i}`;
        await sleep(1000);
    }
}

async function recordVideo() {
    if (!cameraStream) {
        throw new Error("카메라 스트림이 엄서!!");
    }

    if (!window.MediaRecorder) {
        throw new Error("MediaRecorder를 지원하지 않습니다.");
    }

    // 브라우저가 지원하는 동영상 형식 확인
    const supportedTypes = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];

    const mimeType = supportedTypes.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    const recorder = mimeType
        ? new MediaRecorder(cameraStream, { mimeType })
        : new MediaRecorder(cameraStream);

    const chunks = [];

    recorder.ondataavailable = event => {
        if (event.data.size > 0) {
            chunks.push(event.data);
        }
    };

    const stopped = new Promise((resolve, reject) => {
        recorder.onstop = resolve;
        recorder.onerror = event => reject(event.error);
    });

    recorder.start();

    await countdown(3, "");

    recorder.stop();

    await stopped;

    return new Blob(chunks, {
        type: recorder.mimeType
    });
}

function capturePhoto() {
    return new Promise((resolve, reject) => {

        if (!video.videoWidth || !video.videoHeight) {
            reject(new Error("카메라 영상이 준비되지 않았습니다."));
            return;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        );

        canvas.toBlob(blob => {
            if (!blob) {
                reject(new Error("사진 촬영에 실패했습니다."));
                return;
            }

            resolve(blob);

        }, "image/jpeg", 0.95);
    });
}

async function uploadFile(blob, filename, type, index) {

    const formData = new FormData();

    formData.append("file", blob, filename);
    formData.append("type", type);
    formData.append("index", index);

    const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
    });

    if (!response.ok) {
        throw new Error(`${filename} 업로드 실패 줴줴이야~ : ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
        throw new Error(`${filename} 업로드 실패`);
    }

    console.log(`${filename} 업로드 완료`);

    return result;
}

let isShooting = false;

async function startShooting() {

    if (isShooting) return;

    isShooting = true;

    const shootButton = document.getElementById("shootBtn");
    const countPicture = document.querySelector(".CountPicture");
    const countTime = document.querySelector(".CountTime");

    shootButton.disabled = true;

    try {

        await startCamera();

        // 총 4회 촬영
        for (let i = 0; i < 4; i++) {

            const currentIndex = i + 1;

            countPicture.textContent = `${currentIndex}/4`;

            countTime.textContent = "촬영 준비!";
            const recordedVideo = await recordVideo();

            countTime.textContent = "찰칵!";
            const photo = await capturePhoto();

            await Promise.all([
                uploadFile(
                    photo,
                    `photo_${currentIndex}.jpg`,
                    "photo",
                    currentIndex
                ),

                uploadFile(
                    recordedVideo,
                    `video_${currentIndex}.webm`,
                    "video",
                    currentIndex
                )
            ]);

            if (currentIndex < 4) {
                await countdown(10, "다음 촬영까지");
            }
        }

        countTime.textContent = "촬영이 완료되었습니다!";

        shootButton.textContent = "촬영 완료";

        console.log("전체 촬영 및 업로드 완료");

    } catch (error) {

        console.error("촬영 오류:", error);

        countTime.textContent = "오류가 발생했습니다.";

        shootButton.disabled = false;

    } finally {

        isShooting = false;

    }
}

startCamera();
