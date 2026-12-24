export type EngineErrorPayload = {
  ok: false;
  code: string;
  message: string;
  status: number;
  recovery?: string;
  details?: unknown;
};

export type RegisterSuccess = {
  ok: true;
  action: "register";
  user: {
    userId: string;
    name: string;
    age: number | null;
    createdAt: string;
    embeddingDimension: number;
    templateStored: boolean;
  };
  detection: {
    faceCount: number;
    score: number;
    box: { x: number; y: number; width: number; height: number };
    originalWidth: number;
    originalHeight: number;
  };
  preprocessing: { alignedSize: number; matrixRows: number; matrixCols: number };
  model: {
    recognizer: string;
    detector: string;
    license: string;
    threshold: { value: number; source: string };
  };
  privacy: { originalPhotoStored: boolean; embeddingReturned: boolean };
  processingMs: number;
};

export type VerifyTrace = {
  ok: true;
  action: "verify";
  session: {
    verificationId: string;
    timestamp: string;
    userId: string;
    processingMs: number;
    isReplay: boolean;
  };
  detection: {
    faceCount: number;
    box: { x: number; y: number; width: number; height: number };
    landmarks: [number, number][];
    landmarkLabels: string[];
    score: number;
    originalWidth: number;
    originalHeight: number;
    detector: string;
    scoreThreshold: number;
  };
  preprocessing: {
    alignedImage: string;
    grayscaleImage: string;
    matrix: number[][];
    matrixRows: number;
    matrixCols: number;
    matrixNote: string;
    alignedSize: number;
    channels: number;
    tensorElements: number;
  };
  model: {
    detector: string;
    recognizer: string;
    license: string;
    embeddingDim: number;
    inputSize: number;
    threshold: { value: number; source: string; operator: string };
  };
  embedding: {
    dimension: number;
    preview: number[];
    previewCount: number;
    previewNote: string;
    norm: number;
  };
  dotProduct: {
    terms: number[];
    termCount: number;
    total: number;
    formula: string;
    note: string;
  };
  magnitudes: {
    sumSquaresA: number;
    sumSquaresB: number;
    normA: number;
    normB: number;
    formulaA: string;
    formulaB: string;
  };
  similarity: {
    numerator: number;
    denominator: number;
    value: number;
    rawValue: number;
    formula: string;
    metric: string;
    warning: string;
  };
  threshold: { value: number; source: string; operator: string };
  decision: { matched: boolean; status: "IDENTITY MATCHED" | "IDENTITY NOT VERIFIED" };
  registered: { userId: string; name: string | null; nameRevealed: boolean };
  privacy: {
    originalPhotoStored: boolean;
    registeredEmbeddingReturned: boolean;
    verificationRecordSaved: boolean;
  };
};

export type StoredVerification = {
  trace: VerifyTrace;
  photoDataUrl: string | null;
  savedAt: string;
};

export type PendingVerification = {
  userId: string;
  photoDataUrl: string;
  createdAt: string;
};
