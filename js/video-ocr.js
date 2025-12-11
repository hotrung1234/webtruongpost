document.addEventListener('DOMContentLoaded', () => {
    const videoUpload = document.getElementById('video-upload');
    const videoPlayer = document.getElementById('video-player');
    const startOcrBtn = document.getElementById('start-ocr-btn');
    const statusArea = document.getElementById('status-area');
    const resultText = document.getElementById('result-text');
    const downloadBtn = document.getElementById('download-btn');

    let videoFile = null;

    // Kích hoạt nút OCR khi người dùng chọn video
    videoUpload.addEventListener('change', (event) => {
        videoFile = event.target.files[0];
        if (videoFile) {
            const fileURL = URL.createObjectURL(videoFile);
            videoPlayer.src = fileURL;
            statusArea.textContent = 'Sẵn sàng để xử lý.';
            startOcrBtn.disabled = false;
        } else {
            statusArea.textContent = 'Chưa chọn video.';
            startOcrBtn.disabled = true;
        }
    });

    // Xử lý sự kiện nhấp vào nút bắt đầu OCR
    startOcrBtn.addEventListener('click', async () => {
        if (!videoFile) {
            alert('Vui lòng chọn một tệp video trước.');
            return;
        }

        // Vô hiệu hóa các nút và xóa kết quả cũ
        startOcrBtn.disabled = true;
        resultText.value = '';
        statusArea.textContent = 'Đang khởi tạo Tesseract...';

        // Tạo một worker Tesseract
        const worker = await Tesseract.createWorker('chi_sim', 1, {
            logger: m => {
                // Hiển thị tiến trình tải và khởi tạo
                if (m.status === 'recognizing text') {
                    statusArea.textContent = `Đang nhận dạng... (${Math.round(m.progress * 100)}%)`;
                } else {
                    statusArea.textContent = m.status;
                }
            },
        });

        statusArea.textContent = 'Tesseract đã sẵn sàng. Bắt đầu xử lý video...';

        // Tạo canvas ẩn để vẽ các khung hình video
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        // Hàm để xử lý OCR trên một khung hình
        const processFrame = async (time) => {
            return new Promise(async (resolve) => {
                videoPlayer.currentTime = time;

                // Đợi video seek xong
                videoPlayer.onseeked = async () => {
                    canvas.width = videoPlayer.videoWidth;
                    canvas.height = videoPlayer.videoHeight;
                    context.drawImage(videoPlayer, 0, 0, canvas.width, canvas.height);

                    try {
                        const { data: { text } } = await worker.recognize(canvas);
                        resolve(text);
                    } catch (error) {
                        console.error('Lỗi nhận dạng:', error);
                        resolve(''); // Bỏ qua nếu có lỗi
                    }
                };
            });
        };

        // Lấy các khung hình mỗi giây một lần
        const interval = 1; // giây
        const duration = videoPlayer.duration;
        let processedText = '';
        let uniqueLines = new Set();

        for (let time = 0; time < duration; time += interval) {
            statusArea.textContent = `Đang xử lý khung hình tại ${Math.round(time)}s / ${Math.round(duration)}s...`;
            const text = await processFrame(time);

            // Lọc và thêm các dòng văn bản duy nhất
            if (text) {
                const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 1);
                lines.forEach(line => {
                    if (!uniqueLines.has(line)) {
                        uniqueLines.add(line);
                        processedText += line + '\n';
                    }
                });
                resultText.value = processedText;
            }
        }

        statusArea.textContent = 'Hoàn thành! Đã nhận dạng xong văn bản.';

        // Giải phóng tài nguyên
        await worker.terminate();

        // Kích hoạt lại các nút
        startOcrBtn.disabled = false;
        downloadBtn.disabled = false;
    });

    // Xử lý sự kiện nhấp vào nút tải xuống
    downloadBtn.addEventListener('click', () => {
        const textToSave = resultText.value;
        if (!textToSave) {
            alert('Không có văn bản nào để tải xuống.');
            return;
        }

        const blob = new Blob([textToSave], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'recognized-text.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
});
