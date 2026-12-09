import type { FaceDetector } from '@mediapipe/tasks-vision';

const MEDIAPIPE_WASM_BASE_PATH = '/mediapipe/wasm';
const MEDIAPIPE_FACE_MODEL_PATH = '/mediapipe/blaze_face_short_range.tflite';

let detectorPromise: Promise<FaceDetector> | null = null;

async function createFaceDetector(): Promise<FaceDetector> {
  const { FilesetResolver, FaceDetector: MediaPipeFaceDetector } = await import(
    '@mediapipe/tasks-vision'
  );

  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_PATH);

  try {
    return await MediaPipeFaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MEDIAPIPE_FACE_MODEL_PATH,
        delegate: 'GPU',
      },
      runningMode: 'IMAGE',
      minDetectionConfidence: 0.5,
    });
  } catch (gpuErr) {
    console.warn(
      'MediaPipe FaceDetector GPU delegate unavailable, falling back to CPU:',
      gpuErr
    );
    return await MediaPipeFaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MEDIAPIPE_FACE_MODEL_PATH,
        delegate: 'CPU',
      },
      runningMode: 'IMAGE',
      minDetectionConfidence: 0.5,
    });
  }
}

async function getFaceDetector(): Promise<FaceDetector> {
  if (!detectorPromise) {
    detectorPromise = createFaceDetector().catch((err) => {
      console.error('MediaPipe FaceDetector model load error:', err);
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

function loadImageElement(file: File): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = url;
  });
}

export interface FaceDetectionResult {
  hasFaces: boolean;
  faceCount: number;
}

export async function detectFacesInFile(file: File): Promise<FaceDetectionResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }

  let detector: FaceDetector;
  try {
    detector = await getFaceDetector();
  } catch (err) {
    console.error('Face detection initialization failed:', err);
    throw new Error(
      'Unable to verify image for faces right now because the face-detection model failed to load. Please refresh and try again.'
    );
  }

  const { img, revoke } = await loadImageElement(file);
  try {
    const result = detector.detect(img);
    const detections = result.detections ?? [];
    return {
      hasFaces: detections.length > 0,
      faceCount: detections.length,
    };
  } catch (err) {
    console.error('Face detection inference failed:', err);
    throw new Error(
      'Face detection failed while scanning this image. Upload cancelled to protect student anonymity.'
    );
  } finally {
    revoke();
  }
}
