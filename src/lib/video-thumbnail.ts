export async function generateVideoThumbnail(
  file: File,
  timeSeconds = 1,
  width = 640
): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.controls = false;
    video.style.position = 'fixed';
    video.style.left = '0';
    video.style.top = '0';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0';
    video.style.pointerEvents = 'none';
    video.style.zIndex = '-1';
    document.body.appendChild(video);

    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    };

    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Thumbnail generation timed out. The video format may not be supported.'));
    }, 30000);

    const tryCapture = () => {
      if (!video.videoWidth || !video.videoHeight) {
        return;
      }

      clearTimeout(timeout);

      const aspectRatio = video.videoHeight / video.videoWidth;
      const height = Math.round(width * aspectRatio);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        cleanup();
        return reject(new Error('Failed to get canvas context'));
      }

      try {
        ctx.drawImage(video, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/png');
        cleanup();
        resolve(dataUrl);
      } catch (e) {
        cleanup();
        reject(new Error('Failed to capture video frame. The video may be protected or unsupported.'));
      }
    };

    const onError = () => {
      clearTimeout(timeout);
      cleanup();
      const mediaError = video.error;
      const code = mediaError?.code;
      const message = mediaError?.message;
      const formatHint = file.type || 'unknown format';
      const sizeHint = `${(file.size / 1024 / 1024).toFixed(1)} MB`;
      reject(new Error(`Failed to load video for thumbnail generation. Format: ${formatHint}, Size: ${sizeHint}, Error code: ${code ?? 'unknown'}${message ? ', Message: ' + message : ''}. Try converting the video to H.264 MP4.`));
    };

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(timeSeconds, video.duration || timeSeconds);
    };

    video.onloadeddata = () => {
      if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
        video.currentTime = Math.min(timeSeconds, video.duration || timeSeconds);
      }
    };

    video.onseeked = tryCapture;

    video.addEventListener('error', onError);

    video.load();

    const fallbackCapture = setTimeout(() => {
      if (video.videoWidth && video.videoHeight && video.readyState >= 2) {
        tryCapture();
      }
    }, 1000);

    return () => {
      clearTimeout(fallbackCapture);
    };
  });
}
