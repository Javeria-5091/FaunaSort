import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FolderOpen,
  ImageOff,
  Images,
  Link2,
  Loader2,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCEPTED_MIME_TYPES,
  CATEGORY_META,
  MAX_BATCH_FILES,
} from '../constants';
import type {
  BatchQueueItem,
  ClassificationResult,
  ClassifyTabId,
  HistoryItem,
  WebhookSettings,
} from '../types';
import { ApiError, classifyImage, classifyImageUrl } from '../utils/api';
import {
  createThumbnailDataUrl,
  formatConfidencePercent,
  formatFileSize,
  generateSessionId,
  validateImageFile,
  validateImageUrl,
} from '../utils/format';
import { CategoryBadge, CategoryIcon } from '../components/CategoryBadge';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { ConfidenceRing } from '../components/ConfidenceRing';

interface ClassifyPageProps {
  activeTab: ClassifyTabId;
  onTabChange: (tab: ClassifyTabId) => void;
  webhookSettings: WebhookSettings;
  onAddHistoryItem: (item: HistoryItem) => void;
}

const TABS: Array<{ id: ClassifyTabId; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }> = [
  { id: 'single', label: 'Single Upload', icon: Upload },
  { id: 'batch', label: 'Batch Upload', icon: Images },
  { id: 'link', label: 'Image Link', icon: Link2 },
  { id: 'camera', label: 'Take a photo', icon: Camera },
];

export function ClassifyPage({
  activeTab,
  onTabChange,
  webhookSettings,
  onAddHistoryItem,
}: ClassifyPageProps) {
  // Single upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isClassifyingSingle, setIsClassifyingSingle] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);
  const [singleResult, setSingleResult] = useState<ClassificationResult | null>(null);
  const [singleRevealId, setSingleRevealId] = useState<string>('');
  const [singleCopied, setSingleCopied] = useState(false);
  const singleInputRef = useRef<HTMLInputElement>(null);

  // Batch upload state
  const [batchItems, setBatchItems] = useState<BatchQueueItem[]>([]);
  const [isBatchDragOver, setIsBatchDragOver] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const batchInputRef = useRef<HTMLInputElement>(null);
  const batchUrlsRef = useRef<string[]>([]);

  // Image link state
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [urlPreviewError, setUrlPreviewError] = useState(false);
  const [isClassifyingUrl, setIsClassifyingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlResult, setUrlResult] = useState<ClassificationResult | null>(null);
  const [urlRevealId, setUrlRevealId] = useState<string>('');
  const [urlCopied, setUrlCopied] = useState(false);

  // Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isOpeningCamera, setIsOpeningCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraFile, setCameraFile] = useState<File | null>(null);
  const [cameraPreviewUrl, setCameraPreviewUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isClassifyingCamera, setIsClassifyingCamera] = useState(false);
  const [cameraResult, setCameraResult] = useState<ClassificationResult | null>(null);
  const [cameraRevealId, setCameraRevealId] = useState<string>('');
  const [cameraCopied, setCameraCopied] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement>(null);

  const isAnyBusy =
    isClassifyingSingle || isBatchRunning || isClassifyingUrl || isClassifyingCamera;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      for (const u of batchUrlsRef.current) URL.revokeObjectURL(u);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (cameraPreviewUrl) URL.revokeObjectURL(cameraPreviewUrl);
    };
  }, [cameraPreviewUrl]);

  const stopCameraTracks = useCallback(() => {
    const stream = cameraStreamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  }, []);

  // Stop all camera tracks when leaving the camera tab or unmounting the page
  useEffect(() => {
    if (activeTab !== 'camera') {
      stopCameraTracks();
    }
  }, [activeTab, stopCameraTracks]);

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  // Attach active MediaStream to the live video element once mounted
  useEffect(() => {
    if (isCameraOpen && videoRef.current && cameraStreamRef.current) {
      const video = videoRef.current;
      if (video.srcObject !== cameraStreamRef.current) {
        video.srcObject = cameraStreamRef.current;
      }
      void video.play().catch(() => {
        // Autoplay promise may reject if interrupted; controls remain usable
      });
    }
  }, [isCameraOpen, facingMode]);

  const handleSelectSingleFile = useCallback((file: File | null) => {
    setSingleError(null);
    setSingleResult(null);
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setSingleError(validationError);
      return;
    }

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setSelectedFile(file);
  }, []);

  const clearSingleSelection = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSelectedFile(null);
    setSingleResult(null);
    setSingleError(null);
    if (singleInputRef.current) singleInputRef.current.value = '';
  };

  const handleClassifySingle = async () => {
    if (!selectedFile || isAnyBusy) return;
    setIsClassifyingSingle(true);
    setSingleError(null);
    setSingleResult(null);

    try {
      const [result, thumb] = await Promise.all([
        classifyImage(selectedFile, webhookSettings.sortImageUrl),
        createThumbnailDataUrl(selectedFile),
      ]);
      const id = generateSessionId();
      setSingleResult(result);
      setSingleRevealId(id);

      onAddHistoryItem({
        ...result,
        id,
        thumbnailUrl: thumb,
        classifiedAt: new Date().toISOString(),
        fileSizeBytes: selectedFile.size,
        source: 'upload',
      });
    } catch (err) {
      setSingleError(
        err instanceof ApiError
          ? err.message
          : 'Could not classify the image. Please try again.'
      );
    } finally {
      setIsClassifyingSingle(false);
    }
  };

  const addBatchFiles = useCallback(
    (fileList: FileList | File[]) => {
      setBatchError(null);
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const remainingSlots = MAX_BATCH_FILES - batchItems.length;
      if (remainingSlots <= 0) {
        setBatchError(`Maximum ${MAX_BATCH_FILES} images per batch.`);
        return;
      }

      const toAdd = incoming.slice(0, remainingSlots);
      const errors: string[] = [];
      const accepted: BatchQueueItem[] = [];

      for (const file of toAdd) {
        const err = validateImageFile(file);
        if (err) {
          errors.push(`${file.name}: ${err}`);
          continue;
        }
        const url = URL.createObjectURL(file);
        batchUrlsRef.current.push(url);
        accepted.push({
          id: generateSessionId(),
          file,
          previewUrl: url,
          status: 'pending',
        });
      }

      if (incoming.length > remainingSlots) {
        errors.push(`Only the first ${remainingSlots} images were added (limit: ${MAX_BATCH_FILES}).`);
      }

      if (errors.length > 0) {
        setBatchError(errors.join(' '));
      }

      if (accepted.length > 0) {
        setBatchItems((prev) => [...prev, ...accepted]);
      }
    },
    [batchItems.length]
  );

  const removeBatchItem = (id: string) => {
    if (isBatchRunning) return;
    setBatchItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearBatchQueue = () => {
    if (isBatchRunning) return;
    setBatchItems((prev) => {
      for (const item of prev) URL.revokeObjectURL(item.previewUrl);
      return [];
    });
    setBatchProgress({ current: 0, total: 0 });
    setBatchError(null);
    if (batchInputRef.current) batchInputRef.current.value = '';
  };

  const handleRunBatch = async () => {
    const pending = batchItems.filter((i) => i.status === 'pending' || i.status === 'error');
    if (pending.length === 0 || isAnyBusy) return;

    setIsBatchRunning(true);
    setBatchError(null);
    setBatchProgress({ current: 0, total: pending.length });

    let completed = 0;
    for (const item of pending) {
      setBatchItems((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'classifying', error: undefined } : q))
      );

      try {
        const [result, thumb] = await Promise.all([
          classifyImage(item.file, webhookSettings.sortImageUrl),
          createThumbnailDataUrl(item.file),
        ]);

        setBatchItems((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'done', result } : q))
        );

        onAddHistoryItem({
          ...result,
          id: generateSessionId(),
          thumbnailUrl: thumb,
          classifiedAt: new Date().toISOString(),
          fileSizeBytes: item.file.size,
          source: 'batch',
        });
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Classification failed.';
        setBatchItems((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'error', error: message } : q))
        );
      } finally {
        completed += 1;
        setBatchProgress({ current: completed, total: pending.length });
      }
    }

    setIsBatchRunning(false);
  };

  const trimmedUrl = imageUrlInput.trim();
  const urlValidationError = trimmedUrl ? validateImageUrl(trimmedUrl) : null;
  const canShowUrlPreview = Boolean(trimmedUrl && !urlValidationError);

  useEffect(() => {
    setUrlPreviewError(false);
  }, [trimmedUrl]);

  const handleClassifyUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnyBusy) return;

    const validationErr = validateImageUrl(imageUrlInput);
    if (validationErr) {
      setUrlError(validationErr);
      return;
    }

    setIsClassifyingUrl(true);
    setUrlError(null);
    setUrlResult(null);

    const targetUrl = imageUrlInput.trim();
    try {
      const result = await classifyImageUrl(targetUrl, webhookSettings.sortUrlWebhook);
      const id = generateSessionId();
      setUrlResult(result);
      setUrlRevealId(id);

      onAddHistoryItem({
        ...result,
        id,
        thumbnailUrl: targetUrl,
        sourceUrl: targetUrl,
        classifiedAt: new Date().toISOString(),
        fileSizeBytes: 0,
        source: 'link',
      });
    } catch (err) {
      setUrlError(
        err instanceof ApiError
          ? err.message
          : 'Could not classify the image link. Please check the URL and try again.'
      );
    } finally {
      setIsClassifyingUrl(false);
    }
  };

  const openCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (isOpeningCamera) return;
      setCameraError(null);
      setCameraResult(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraError(
          'Camera access is not supported in this browser or context. Use the photo picker below instead.'
        );
        return;
      }

      setIsOpeningCamera(true);
      stopCameraTracks();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
        cameraStreamRef.current = stream;
        setFacingMode(mode);
        setCameraPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setCameraFile(null);
        setIsCameraOpen(true);
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings or use the photo picker below.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No camera was detected on this device. Use the photo picker below to upload or capture a photo.'
          );
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError(
            'Your camera is currently in use by another app or tab. Close it and try again, or use the photo picker below.'
          );
        } else {
          setCameraError(
            'Could not start the camera preview. You can try again or use the photo picker below.'
          );
        }
      } finally {
        setIsOpeningCamera(false);
      }
    },
    [facingMode, isOpeningCamera, stopCameraTracks]
  );

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    void openCamera(nextMode);
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !isCameraOpen) return;

    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      setCameraError('Camera feed is still warming up. Please wait a moment and tap Capture again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Could not capture frame from camera. Please use the photo picker below.');
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Failed to create JPEG photo from camera frame.');
          return;
        }
        const file = new File([blob], `camera-photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        setCameraPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(file);
        });
        setCameraFile(file);
        setCameraResult(null);
        setCameraError(null);
        stopCameraTracks();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleCameraFallbackFile = (file: File | null) => {
    if (!file) return;
    setCameraError(null);
    setCameraResult(null);
    if (file.size === 0) {
      setCameraError('The captured photo is empty. Please try again.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setCameraError(`Photo is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`);
      return;
    }
    stopCameraTracks();
    setCameraPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setCameraFile(file);
  };

  const handleRetake = () => {
    setCameraResult(null);
    setCameraError(null);
    setCameraPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCameraFile(null);
    if (cameraFallbackInputRef.current) cameraFallbackInputRef.current.value = '';
    void openCamera(facingMode);
  };

  const handleClassifyCamera = async () => {
    if (!cameraFile || isAnyBusy) return;
    setIsClassifyingCamera(true);
    setCameraError(null);
    setCameraResult(null);

    try {
      const [result, thumb] = await Promise.all([
        classifyImage(cameraFile, webhookSettings.sortImageUrl),
        createThumbnailDataUrl(cameraFile).catch(() => ''),
      ]);
      const id = generateSessionId();
      setCameraResult(result);
      setCameraRevealId(id);

      onAddHistoryItem({
        ...result,
        id,
        thumbnailUrl: thumb,
        classifiedAt: new Date().toISOString(),
        fileSizeBytes: cameraFile.size,
        source: 'camera',
      });
    } catch (err) {
      setCameraError(
        err instanceof ApiError
          ? err.message
          : 'Could not classify the captured photo. Please try again.'
      );
    } finally {
      setIsClassifyingCamera(false);
    }
  };

  const copySavedPath = async (path: string, kind: 'single' | 'url' | 'camera') => {
    try {
      await navigator.clipboard.writeText(path);
      if (kind === 'single') {
        setSingleCopied(true);
        window.setTimeout(() => setSingleCopied(false), 1800);
      } else if (kind === 'url') {
        setUrlCopied(true);
        window.setTimeout(() => setUrlCopied(false), 1800);
      } else {
        setCameraCopied(true);
        window.setTimeout(() => setCameraCopied(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const batchPendingCount = batchItems.filter(
    (i) => i.status === 'pending' || i.status === 'error'
  ).length;
  const batchDoneCount = batchItems.filter((i) => i.status === 'done').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            Classify
          </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          Upload a single photo, sort up to 10 in a batch, classify by link, or take a photo.
        </p>
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label="Classification mode"
          className="inline-flex flex-wrap rounded-2xl border border-[#2563EB]/15 bg-white/75 p-1 backdrop-blur-md dark:border-[#38BDF8]/18 dark:bg-[#162033]/80"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                disabled={isAnyBusy && !active}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 sm:px-3.5 sm:text-sm ${
                  active
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,0.75)]'
                    : 'text-[#475569] hover:text-[#1D4ED8] dark:text-[#CBD5E1] dark:hover:text-[#7DD3FC]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">
                  {tab.id === 'single'
                    ? 'Single'
                    : tab.id === 'batch'
                    ? 'Batch'
                    : tab.id === 'link'
                    ? 'Link'
                    : 'Camera'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: SINGLE UPLOAD */}
      {activeTab === 'single' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="glass-card rounded-3xl p-6 space-y-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isAnyBusy) setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (isAnyBusy) return;
                const file = e.dataTransfer.files?.[0] ?? null;
                handleSelectSingleFile(file);
              }}
              className={`relative overflow-hidden rounded-2xl transition-all ${
                isDragOver ? 'upload-glow-active scale-[1.01]' : ''
              }`}
            >
              {/* Animated SVG dashed border */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <rect
                  x="1.5"
                  y="1.5"
                  width="calc(100% - 3px)"
                  height="calc(100% - 3px)"
                  rx="14"
                  ry="14"
                  fill="none"
                  strokeWidth="2"
                  className={`${
                    isDragOver
                      ? 'upload-dash-rect-fast stroke-[#2563EB] dark:stroke-[#38BDF8]'
                      : 'upload-dash-rect stroke-[#2563EB]/40 dark:stroke-[#38BDF8]/40'
                  }`}
                />
              </svg>

              {previewUrl && selectedFile ? (
                <div className="relative flex flex-col items-center p-4">
                  <div className="relative w-full overflow-hidden rounded-xl bg-[#EFF6FF] dark:bg-[#0F172A]">
                    <img
                      src={previewUrl}
                      alt={selectedFile.name}
                      className="max-h-72 w-full object-contain mx-auto"
                    />
                    {isClassifyingSingle && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#2563EB]/10"
                      >
                        <div className="scan-beam h-1/3 w-full bg-gradient-to-b from-transparent via-[#38BDF8]/55 to-[#2563EB]/85 border-b-2 border-[#38BDF8]" />
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex w-full items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={clearSingleSelection}
                      aria-label="Remove selected image"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#475569] hover:bg-[#EFF6FF] disabled:opacity-50 dark:border-[#334155] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_12px_24px_-10px_rgba(37,99,235,0.65)]">
                    <Upload className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Drop an animal image here
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    JPG, PNG, or WEBP · Max 10 MB
                  </p>
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={() => singleInputRef.current?.click()}
                    className="mt-5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] shadow-sm border border-[#2563EB]/20 transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:bg-[#162033] dark:text-[#7DD3FC] dark:border-[#38BDF8]/30 dark:hover:bg-[#1E293B]"
                  >
                    Choose image
                  </button>
                </div>
              )}

              <input
                ref={singleInputRef}
                type="file"
                accept={ACCEPTED_MIME_TYPES.join(',')}
                onChange={(e) => handleSelectSingleFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>

            {singleError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{singleError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedFile || isAnyBusy}
              onClick={handleClassifySingle}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isClassifyingSingle ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Classifying image...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Classify
                </>
              )}
            </button>
          </section>

          <ResultRevealCard
            result={singleResult}
            revealId={singleRevealId}
            copied={singleCopied}
            onCopy={() => singleResult && copySavedPath(singleResult.saved_path, 'single')}
            emptyHint="Select an image and click Classify to reveal its category and confidence meter."
          />
        </div>
      )}

      {/* TAB 2: BATCH UPLOAD */}
      {activeTab === 'batch' && (
        <section className="glass-card rounded-3xl p-6 space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isAnyBusy) setIsBatchDragOver(true);
            }}
            onDragLeave={() => setIsBatchDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsBatchDragOver(false);
              if (isAnyBusy) return;
              addBatchFiles(e.dataTransfer.files);
            }}
            className={`relative overflow-hidden rounded-2xl p-8 text-center transition-all ${
              isBatchDragOver ? 'upload-glow-active' : ''
            }`}
          >
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
              <rect
                x="1.5"
                y="1.5"
                width="calc(100% - 3px)"
                height="calc(100% - 3px)"
                rx="14"
                ry="14"
                fill="none"
                strokeWidth="2"
                className={`${
                  isBatchDragOver
                    ? 'upload-dash-rect-fast stroke-[#2563EB] dark:stroke-[#38BDF8]'
                    : 'upload-dash-rect stroke-[#2563EB]/40 dark:stroke-[#38BDF8]/40'
                }`}
              />
            </svg>
            <Images className="mx-auto h-10 w-10 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-bold text-[#0F172A] dark:text-white">
              Add up to {MAX_BATCH_FILES} images
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Classified one at a time via the upload endpoint. Every result is saved immediately.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isAnyBusy || batchItems.length >= MAX_BATCH_FILES}
                onClick={() => batchInputRef.current?.click()}
                className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] border border-[#2563EB]/20 hover:bg-[#DBEAFE] disabled:opacity-50 dark:bg-[#162033] dark:text-[#7DD3FC] dark:border-[#38BDF8]/30 dark:hover:bg-[#1E293B]"
              >
                Choose images ({batchItems.length}/{MAX_BATCH_FILES})
              </button>
              {batchItems.length > 0 && (
                <button
                  type="button"
                  disabled={isAnyBusy}
                  onClick={clearBatchQueue}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#EFF6FF] disabled:opacity-50 dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Clear queue
                </button>
              )}
            </div>
            <input
              ref={batchInputRef}
              type="file"
              multiple
              accept={ACCEPTED_MIME_TYPES.join(',')}
              onChange={(e) => {
                if (e.target.files) addBatchFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {batchError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{batchError}</span>
            </div>
          )}

          {/* Progress */}
          {(isBatchRunning || (batchItems.length > 0 && batchDoneCount > 0)) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E3A8A] dark:text-[#BFDBFE]">
                <span>
                  {isBatchRunning
                    ? `Classifying ${Math.min(batchProgress.current + 1, batchProgress.total)} of ${batchProgress.total}...`
                    : `Completed ${batchDoneCount} of ${batchItems.length}`}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round(
                    ((isBatchRunning ? batchProgress.current : batchDoneCount) /
                      Math.max(1, isBatchRunning ? batchProgress.total : batchItems.length)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#DBEAFE] dark:bg-[#1E293B]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                  style={{
                    width: `${
                      ((isBatchRunning ? batchProgress.current : batchDoneCount) /
                        Math.max(1, isBatchRunning ? batchProgress.total : batchItems.length)) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Queue Grid */}
          {batchItems.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {batchItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#2563EB]/12 bg-white/75 p-3 dark:border-[#38BDF8]/15 dark:bg-[#0F172A]/65"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EFF6FF] dark:bg-[#162033]">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                    {item.status === 'classifying' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/45">
                        <Loader2 className="h-5 w-5 animate-spin text-white" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                      {item.file.name}
                    </p>
                    {item.status === 'done' && item.result ? (
                      <div className="mt-1 flex items-center gap-2">
                        <CategoryBadge category={item.result.category} rawCategory={item.result.rawCategory} size="sm" />
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#2563EB] dark:text-[#38BDF8]">
                          {formatConfidencePercent(item.result.confidence)}
                        </span>
                      </div>
                    ) : item.status === 'error' ? (
                      <p className="mt-0.5 truncate text-xs text-red-600 dark:text-red-400">
                        {item.error ?? 'Failed'}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {item.status === 'classifying' ? 'Classifying...' : formatFileSize(item.file.size)}
                      </p>
                    )}
                  </div>
                  {item.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
                  ) : (
                    <button
                      type="button"
                      disabled={isBatchRunning}
                      onClick={() => removeBatchItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EFF6FF] disabled:opacity-40 dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={batchPendingCount === 0 || isAnyBusy}
            onClick={handleRunBatch}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isBatchRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sorting batch...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {batchPendingCount > 0
                  ? `Classify ${batchPendingCount} queued ${batchPendingCount === 1 ? 'image' : 'images'}`
                  : 'Add images to start batch'}
              </>
            )}
          </button>
        </section>
      )}

      {/* TAB 3: IMAGE LINK */}
      {activeTab === 'link' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="glass-card rounded-3xl p-6 space-y-5">
            <form onSubmit={handleClassifyUrl} className="space-y-4">
              <div>
                <label
                  htmlFor="fauna-url-input"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-white"
                >
                  Direct image URL
                </label>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Paste an http:// or https:// link ending in a direct image.
                </p>
                <div className="relative mt-2.5">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="fauna-url-input"
                    type="url"
                    value={imageUrlInput}
                    disabled={isAnyBusy}
                    onChange={(e) => {
                      setImageUrlInput(e.target.value);
                      setUrlPreviewError(false);
                      setUrlError(null);
                      setUrlResult(null);
                    }}
                    placeholder="https://example.com/photo.jpg"
                    className="w-full rounded-xl border border-[#2563EB]/20 bg-white/90 py-3 pl-10 pr-10 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 disabled:opacity-60 dark:border-[#38BDF8]/25 dark:bg-[#0F172A] dark:text-white dark:focus:border-[#38BDF8] dark:focus:ring-[#38BDF8]/25"
                  />
                  {imageUrlInput && !isAnyBusy && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrlInput('');
                        setUrlPreviewError(false);
                        setUrlError(null);
                        setUrlResult(null);
                      }}
                      aria-label="Clear URL"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EFF6FF] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Preview Box */}
              <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF]/75 dark:border-[#38BDF8]/18 dark:bg-[#0F172A]/65">
                {canShowUrlPreview && !urlPreviewError ? (
                  <>
                    <img
                      src={trimmedUrl}
                      alt="Image link preview"
                      referrerPolicy="no-referrer"
                      onError={() => setUrlPreviewError(true)}
                      className="max-h-72 w-full object-contain"
                    />
                    {isClassifyingUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#2563EB]/10"
                      >
                        <div className="scan-beam h-1/3 w-full bg-gradient-to-b from-transparent via-[#38BDF8]/55 to-[#2563EB]/85 border-b-2 border-[#38BDF8]" />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                    {urlPreviewError ? (
                      <>
                        <ImageOff className="h-8 w-8 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
                        <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                          Browser could not preview this URL, but you can still try classifying it.
                        </p>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-8 w-8 text-[#2563EB]/50 dark:text-[#38BDF8]/50" aria-hidden="true" />
                        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Paste a valid image URL to see a live preview here.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {urlError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{urlError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!trimmedUrl || Boolean(urlValidationError) || isAnyBusy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isClassifyingUrl ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Classifying link...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Classify
                  </>
                )}
              </button>
            </form>
          </section>

          <ResultRevealCard
            result={urlResult}
            revealId={urlRevealId}
            copied={urlCopied}
            onCopy={() => urlResult && copySavedPath(urlResult.saved_path, 'url')}
            emptyHint="Paste a direct image link and click Classify to reveal the result."
          />
        </div>
      )}

      {/* TAB 4: TAKE A PHOTO */}
      {activeTab === 'camera' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="glass-card rounded-3xl p-6 space-y-5">
            <div className="relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#2563EB]/18 bg-[#EFF6FF]/80 dark:border-[#38BDF8]/20 dark:bg-[#0F172A]/75">
              {isCameraOpen ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`max-h-80 w-full object-cover ${
                      facingMode === 'user' ? '-scale-x-100' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={stopCameraTracks}
                    aria-label="Close camera"
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A]/65 text-white backdrop-blur-sm transition-colors hover:bg-[#0F172A]/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                  >
                    <X className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </>
              ) : cameraPreviewUrl && cameraFile ? (
                <div className="relative w-full">
                  <img
                    src={cameraPreviewUrl}
                    alt="Captured camera photo"
                    className="max-h-80 w-full object-contain mx-auto"
                  />
                  {isClassifyingCamera && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#2563EB]/10"
                    >
                      <div className="scan-beam h-1/3 w-full bg-gradient-to-b from-transparent via-[#38BDF8]/55 to-[#2563EB]/85 border-b-2 border-[#38BDF8]" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_12px_24px_-10px_rgba(37,99,235,0.65)]">
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Take a photo with your camera
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Camera access is only requested when you click Open camera.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{cameraError}</span>
                </div>
              </div>
            )}

            <input
              ref={cameraFallbackInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleCameraFallbackFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />

            {/* Controls based on camera state */}
            {isCameraOpen ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Capture
                </button>
                <button
                  type="button"
                  disabled={isOpeningCamera}
                  onClick={handleSwitchCamera}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[#2563EB]/25 bg-white px-4 py-3 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/30 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
                >
                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                  Switch camera
                </button>
              </div>
            ) : cameraPreviewUrl && cameraFile ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isAnyBusy}
                  onClick={handleRetake}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[#2563EB]/25 bg-white px-4 py-3.5 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/30 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Retake
                </button>
                <button
                  type="button"
                  disabled={isAnyBusy}
                  onClick={handleClassifyCamera}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isClassifyingCamera ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Classifying...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Classify
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={isOpeningCamera || isAnyBusy}
                  onClick={() => void openCamera(facingMode)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(37,99,235,0.75)] transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] disabled:opacity-55"
                >
                  {isOpeningCamera ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Opening camera...
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Open camera
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isAnyBusy}
                  onClick={() => cameraFallbackInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[#2563EB]/25 bg-white px-4 py-3.5 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-50 dark:border-[#38BDF8]/30 dark:bg-[#162033] dark:text-[#7DD3FC] dark:hover:bg-[#1E293B]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Use device camera / file
                </button>
              </div>
            )}
          </section>

          <ResultRevealCard
            result={cameraResult}
            revealId={cameraRevealId}
            copied={cameraCopied}
            onCopy={() => cameraResult && copySavedPath(cameraResult.saved_path, 'camera')}
            emptyHint="Open your camera, capture a photo, and click Classify to reveal its result."
          />
        </div>
      )}
    </div>
  );
}

function ResultRevealCard({
  result,
  revealId,
  copied,
  onCopy,
  emptyHint,
}: {
  result: ClassificationResult | null;
  revealId: string;
  copied: boolean;
  onCopy: () => void;
  emptyHint: string;
}) {
  if (!result) {
    return (
      <section className="glass-card flex min-h-[320px] flex-col items-center justify-center rounded-3xl p-8 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-[#2563EB]/30 bg-[#EFF6FF] text-[#2563EB]/60 dark:border-[#38BDF8]/30 dark:bg-[#0F172A] dark:text-[#38BDF8]/60">
          <Sparkles className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A] dark:text-white">
          Result Reveal
        </h2>
        <p className="mt-1.5 max-w-xs text-sm text-[#64748B] dark:text-[#94A3B8]">
          {emptyHint}
        </p>
      </section>
    );
  }

  const meta = CATEGORY_META[result.category];
  const showConfetti = result.confidence > 0.9;

  return (
    <section
      key={revealId}
      className="glass-card relative flex min-h-[320px] flex-col items-center justify-center overflow-visible rounded-3xl p-8 text-center animate-reveal-pop"
    >
      {showConfetti && <ConfettiBurst burstKey={revealId} />}

      <span className={`flex h-16 w-16 items-center justify-center rounded-2xl ${meta.orbClass}`}>
        <CategoryIcon category={result.category} className="h-8 w-8" />
      </span>

      <div className="mt-4">
        <CategoryBadge category={result.category} rawCategory={result.rawCategory} size="lg" />
      </div>

      <div className="mt-5">
        <ConfidenceRing confidence={result.confidence} category={result.category} size={124} strokeWidth={10} />
      </div>

      <p className="mt-4 max-w-full truncate font-display text-base font-bold text-[#0F172A] dark:text-white">
        {result.filename}
      </p>

      {result.confidence < 0.7 && (
        <p className="mt-1 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
          Below the 70% threshold, sorted into Other.
        </p>
      )}

      {result.saved_path && (
        <div className="mt-5 w-full rounded-2xl border border-[#2563EB]/12 bg-[#EFF6FF]/85 p-3 text-left dark:border-[#38BDF8]/15 dark:bg-[#0F172A]/80">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Saved path
            </span>
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:bg-[#DBEAFE] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
          <p className="break-all font-mono text-xs text-[#1E3A8A] dark:text-[#BFDBFE]">
            {result.saved_path}
          </p>
        </div>
      )}
    </section>
  );
}
