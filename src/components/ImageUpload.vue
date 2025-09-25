<template>
  <div class="image-upload">
    <div
      class="upload-area"
      :class="{ 'drag-over': isDragOver, 'has-images': images.length > 0 }"
      @drop="handleDrop"
      @dragover.prevent
      @dragenter.prevent="isDragOver = true"
      @dragleave.prevent="isDragOver = false"
    >
      <input
        ref="fileInput"
        type="file"
        multiple
        accept="image/*"
        @change="handleFileSelect"
        class="file-input"
      />

      <div v-if="images.length === 0" class="upload-placeholder">
        <div class="upload-icon">📸</div>
        <h3>Upload Images for Analysis</h3>
        <p>Drag and drop images here or click to select files</p>
        <button @click="triggerFileSelect" class="upload-button">
          Select Images
        </button>
      </div>

      <div v-else class="uploaded-images">
        <div class="images-header">
          <h3>
            {{ images.length }} Image{{ images.length !== 1 ? "s" : "" }}
            Uploaded
          </h3>
          <div class="header-actions">
            <button @click="triggerFileSelect" class="add-more-button">
              Add More
            </button>
            <button
              @click="clearAll"
              class="clear-button"
              v-if="images.length > 0"
            >
              Clear All
            </button>
          </div>
        </div>

        <div class="images-grid">
          <div
            v-for="image in images"
            :key="image.id"
            class="image-card"
            :class="{
              selected: selectedImages.includes(image.id),
              analyzing: image.isAnalyzing,
              analyzed: image.analysis,
              error: image.error,
            }"
          >
            <div class="image-container">
              <img :src="image.imageUrl" :alt="image.file.name" />

              <!-- Loading overlay -->
              <div v-if="image.isAnalyzing" class="analyzing-overlay">
                <div class="spinner"></div>
                <span>Analyzing...</span>
              </div>

              <!-- Error overlay -->
              <div v-if="image.error" class="error-overlay">
                <div class="error-icon">⚠️</div>
                <span>{{ image.error }}</span>
              </div>

              <!-- Analysis results overlay -->
              <div v-if="image.analysis" class="results-overlay">
                <div class="detection-count">
                  {{ image.analysis.detections.length }} objects detected
                </div>
                <div class="processing-time">
                  {{ Math.round(image.analysis.processingTime) }}ms
                </div>
              </div>
            </div>

            <div class="image-info">
              <div class="image-name" :title="image.file.name">
                {{ truncateFileName(image.file.name) }}
              </div>
              <div class="image-size">
                {{ formatFileSize(image.file.size) }}
              </div>
            </div>

            <div class="image-actions">
              <button
                @click="toggleSelection(image.id)"
                class="select-button"
                :class="{ active: selectedImages.includes(image.id) }"
              >
                {{ selectedImages.includes(image.id) ? "✓" : "◯" }}
              </button>
              <button
                @click="analyzeImage(image.id)"
                class="analyze-button"
                :disabled="!isModelLoaded || image.isAnalyzing"
                v-if="!image.analysis && !image.error"
              >
                Analyze
              </button>
              <button
                @click="reanalyzeImage(image.id)"
                class="reanalyze-button"
                :disabled="!isModelLoaded || image.isAnalyzing"
                v-if="image.analysis || image.error"
              >
                Re-analyze
              </button>
              <button @click="removeImage(image.id)" class="remove-button">
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Model status -->
    <div class="model-status" :class="{ loaded: isModelLoaded }">
      <div v-if="!isModelLoaded" class="model-loading">
        <div class="loading-text">
          <span v-if="modelLoadingProgress === 0">Model not loaded</span>
          <span v-else>Loading model... {{ modelLoadingProgress }}%</span>
        </div>
        <button
          @click="loadModel"
          class="load-model-button"
          :disabled="modelLoadingProgress > 0"
        >
          Load YOLOv8 Model
        </button>
      </div>
      <div v-else class="model-loaded">✅ YOLOv8 Model Loaded</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useImageStore } from "../stores/imageStore";
import { YOLOv8Service } from "../services/yolov8"; // Will be used when actual model is integrated - enabled for demo mode

const imageStore = useImageStore();
const { images, selectedImages, isModelLoaded, modelLoadingProgress } =
  storeToRefs(imageStore);

const fileInput = ref<HTMLInputElement>();
const isDragOver = ref(false);
const yoloService = new YOLOv8Service(); // Will be used when actual model is integrated - enabled for demo mode

const emit = defineEmits<{
  imageAnalyzed: [imageId: string];
}>();

function triggerFileSelect() {
  fileInput.value?.click();
}

function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  if (target.files) {
    handleFiles(Array.from(target.files));
  }
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
  isDragOver.value = false;

  if (event.dataTransfer?.files) {
    handleFiles(Array.from(event.dataTransfer.files));
  }
}

function handleFiles(files: File[]) {
  const imageFiles = files.filter((file) => file.type.startsWith("image/"));

  imageFiles.forEach((file) => {
    imageStore.addImage(file);
  });

  if (imageFiles.length !== files.length) {
    alert(`${files.length - imageFiles.length} non-image files were ignored`);
  }
}

function toggleSelection(imageId: string) {
  imageStore.toggleImageSelection(imageId);
}

function removeImage(imageId: string) {
  imageStore.removeImage(imageId);
}

function clearAll() {
  if (confirm("Are you sure you want to remove all images?")) {
    imageStore.clearAllImages();
  }
}

async function loadModel() {
  try {
    imageStore.setModelLoadingProgress(10);

    // For demo purposes, we'll simulate loading a model
    // In a real application, you would load an actual ONNX model file
    console.log("Loading YOLOv8 model...");

    // Simulate progress
    for (let i = 20; i <= 90; i += 10) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      imageStore.setModelLoadingProgress(i);
    }

    // For now, we'll mark the model as loaded without actually loading it
    // Using demo mode to avoid WASM issues during development
    await yoloService.loadModel("/path/to/yolov8.onnx");

    // No additional simulation needed - demo mode handles it
    // await new Promise((resolve) => setTimeout(resolve, 500));
    imageStore.setModelLoadingProgress(100);
    imageStore.setModelLoaded(true);

    console.log("Demo mode: YOLOv8 model simulated as loaded successfully");
  } catch (error) {
    console.error("Failed to load model:", error);
    imageStore.setModelLoadingProgress(0);
    alert("Failed to load YOLOv8 model. Please try again.");
  }
}

async function analyzeImage(imageId: string) {
  const image = imageStore.getImageById(imageId);
  if (!image || !isModelLoaded.value) return;

  try {
    imageStore.setImageAnalyzing(imageId, true);

    // Create image element
    const img = new Image();
    img.src = image.imageUrl;

    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    // Use YOLOv8 service (now in demo mode to avoid WASM issues)
    const analysisResult = await yoloService.analyzeImage(img);

    // Simulate processing time (shorter since demo mode already has delay)
    await new Promise((resolve) =>
      setTimeout(resolve, Math.random() * 1000 + 500)
    );

    imageStore.updateImageAnalysis(imageId, analysisResult);
    emit("imageAnalyzed", imageId);
  } catch (error) {
    console.error("Analysis failed:", error);
    imageStore.setImageError(imageId, "Analysis failed");
  }
}

async function reanalyzeImage(imageId: string) {
  await analyzeImage(imageId);
}

function truncateFileName(fileName: string, maxLength: number = 20): string {
  if (fileName.length <= maxLength) return fileName;
  const ext = fileName.split(".").pop();
  const name = fileName.substring(0, fileName.lastIndexOf("."));
  const truncatedName =
    name.substring(0, maxLength - (ext?.length || 0) - 4) + "...";
  return `${truncatedName}.${ext}`;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
</script>

<style scoped>
.image-upload {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.upload-area {
  border: 2px dashed #ccc;
  border-radius: 8px;
  padding: 2rem;
  transition: all 0.3s ease;
  background: #fafafa;
}

.upload-area.drag-over {
  border-color: #007acc;
  background: #f0f8ff;
}

.upload-area.has-images {
  border-style: solid;
  border-color: #ddd;
  background: white;
}

.file-input {
  display: none;
}

.upload-placeholder {
  text-align: center;
  padding: 2rem;
}

.upload-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.upload-placeholder h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.upload-placeholder p {
  color: #666;
  margin-bottom: 1.5rem;
}

.upload-button {
  background: #007acc;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s ease;
}

.upload-button:hover {
  background: #005a9e;
}

.images-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #eee;
}

.images-header h3 {
  margin: 0;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.add-more-button,
.clear-button {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.add-more-button:hover {
  background: #f0f8ff;
  border-color: #007acc;
}

.clear-button {
  color: #d32f2f;
  border-color: #d32f2f;
}

.clear-button:hover {
  background: #ffeaea;
}

.images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.image-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
  background: white;
  transition: all 0.3s ease;
  position: relative;
}

.image-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.image-card.selected {
  border-color: #007acc;
  box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.2);
}

.image-card.analyzing {
  opacity: 0.8;
}

.image-card.analyzed {
  border-color: #4caf50;
}

.image-card.error {
  border-color: #d32f2f;
}

.image-container {
  position: relative;
  aspect-ratio: 4/3;
  overflow: hidden;
}

.image-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.analyzing-overlay,
.error-overlay,
.results-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  font-size: 0.9rem;
}

.analyzing-overlay {
  background: rgba(0, 122, 204, 0.9);
}

.error-overlay {
  background: rgba(211, 47, 47, 0.9);
}

.results-overlay {
  background: rgba(76, 175, 80, 0.9);
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid transparent;
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 0.5rem;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.error-icon {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.detection-count {
  font-weight: bold;
  margin-bottom: 0.25rem;
}

.processing-time {
  font-size: 0.8rem;
  opacity: 0.8;
}

.image-info {
  padding: 0.75rem;
  border-bottom: 1px solid #eee;
}

.image-name {
  font-weight: 500;
  margin-bottom: 0.25rem;
}

.image-size {
  font-size: 0.85rem;
  color: #666;
}

.image-actions {
  padding: 0.75rem;
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.select-button {
  width: 32px;
  height: 32px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.select-button.active {
  background: #007acc;
  color: white;
  border-color: #007acc;
}

.analyze-button,
.reanalyze-button {
  flex: 1;
  padding: 0.5rem;
  background: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.analyze-button:disabled,
.reanalyze-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.reanalyze-button {
  background: #ff9800;
}

.remove-button {
  width: 32px;
  height: 32px;
  background: #d32f2f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.3s ease;
}

.remove-button:hover {
  background: #b71c1c;
}

.model-status {
  margin-top: 2rem;
  padding: 1rem;
  border-radius: 8px;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
}

.model-status.loaded {
  background: #d4edda;
  border-color: #c3e6cb;
  color: #155724;
}

.model-loading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.load-model-button {
  background: #007acc;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.load-model-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.model-loaded {
  text-align: center;
  font-weight: 500;
}
</style>
