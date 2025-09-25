import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { AnalysisResult } from "../services/yolov8";

export interface ImageAnalysis {
  id: string;
  file: File;
  imageUrl: string;
  analysis: AnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
}

export const useImageStore = defineStore("images", () => {
  const images = ref<ImageAnalysis[]>([]);
  const selectedImages = ref<string[]>([]);
  const isModelLoaded = ref(false);
  const modelLoadingProgress = ref(0);

  // Computed properties
  const analyzedImages = computed(() =>
    images.value.filter((img) => img.analysis !== null)
  );

  const selectedAnalyses = computed(() =>
    images.value.filter((img) => selectedImages.value.includes(img.id))
  );

  const totalDetections = computed(() =>
    analyzedImages.value.reduce(
      (total, img) => total + (img.analysis?.detections.length || 0),
      0
    )
  );

  // Actions
  function addImage(file: File): string {
    const id = generateId();
    const imageUrl = URL.createObjectURL(file);

    const imageAnalysis: ImageAnalysis = {
      id,
      file,
      imageUrl,
      analysis: null,
      isAnalyzing: false,
      error: null,
    };

    images.value.push(imageAnalysis);
    return id;
  }

  function removeImage(id: string) {
    const index = images.value.findIndex((img) => img.id === id);
    if (index !== -1) {
      const image = images.value[index];
      if (image) {
        // Revoke object URL to prevent memory leaks
        URL.revokeObjectURL(image.imageUrl);
      }
      images.value.splice(index, 1);

      // Remove from selection if selected
      const selectionIndex = selectedImages.value.indexOf(id);
      if (selectionIndex !== -1) {
        selectedImages.value.splice(selectionIndex, 1);
      }
    }
  }

  function updateImageAnalysis(id: string, analysis: AnalysisResult) {
    const image = images.value.find((img) => img.id === id);
    if (image) {
      image.analysis = analysis;
      image.isAnalyzing = false;
      image.error = null;
    }
  }

  function setImageAnalyzing(id: string, isAnalyzing: boolean) {
    const image = images.value.find((img) => img.id === id);
    if (image) {
      image.isAnalyzing = isAnalyzing;
      if (isAnalyzing) {
        image.error = null;
      }
    }
  }

  function setImageError(id: string, error: string) {
    const image = images.value.find((img) => img.id === id);
    if (image) {
      image.error = error;
      image.isAnalyzing = false;
    }
  }

  function toggleImageSelection(id: string) {
    const index = selectedImages.value.indexOf(id);
    if (index === -1) {
      selectedImages.value.push(id);
    } else {
      selectedImages.value.splice(index, 1);
    }
  }

  function clearSelection() {
    selectedImages.value = [];
  }

  function selectAllAnalyzed() {
    selectedImages.value = analyzedImages.value.map((img) => img.id);
  }

  function clearAllImages() {
    // Revoke all object URLs
    images.value.forEach((img) => URL.revokeObjectURL(img.imageUrl));
    images.value = [];
    selectedImages.value = [];
  }

  function setModelLoaded(loaded: boolean) {
    isModelLoaded.value = loaded;
  }

  function setModelLoadingProgress(progress: number) {
    modelLoadingProgress.value = progress;
  }

  function getImageById(id: string): ImageAnalysis | undefined {
    return images.value.find((img) => img.id === id);
  }

  function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  return {
    // State
    images,
    selectedImages,
    isModelLoaded,
    modelLoadingProgress,

    // Computed
    analyzedImages,
    selectedAnalyses,
    totalDetections,

    // Actions
    addImage,
    removeImage,
    updateImageAnalysis,
    setImageAnalyzing,
    setImageError,
    toggleImageSelection,
    clearSelection,
    selectAllAnalyzed,
    clearAllImages,
    setModelLoaded,
    setModelLoadingProgress,
    getImageById,
  };
});
