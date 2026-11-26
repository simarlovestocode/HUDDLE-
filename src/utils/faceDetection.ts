import type { BlazeFaceModel } from '@tensorflow-models/blazeface';

let modelPromise: Promise<BlazeFaceModel> | null = null;

async function getFaceDetector(): Promise<BlazeFaceModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      const blazeface = await import('@tensorflow-models/blazeface');
      await tf.ready();
      return blazeface.load();
    })().catch((err) => {
      // Reset cached promise so a transient failure can be retried later
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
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

  let model: BlazeFaceModel;
  try {
    model = await getFaceDetector();
  } catch {
    throw new Error(
      'Unable to verify image for faces right now because the face-detection model failed to load. Please check your connection and try again.'
    );
  }

  const { img, revoke } = await loadImageElement(file);
  try {
    const predictions = await model.estimateFaces(img, false);
    return {
      hasFaces: predictions.length > 0,
      faceCount: predictions.length,
    };
  } catch {
    throw new Error(
      'Face detection failed while scanning this image. Upload cancelled to protect student anonymity.'
    );
  } finally {
    revoke();
  }
}
