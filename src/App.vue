<template>
  <div id="app">
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">🔍 YOLOv8 Image Analysis</h1>
        <p class="app-description">
          Upload images, analyze objects with AI, and compare results
        </p>
      </div>

      <div class="header-stats" v-if="totalImages > 0">
        <div class="stat">
          <span class="stat-value">{{ totalImages }}</span>
          <span class="stat-label">Images</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ analyzedCount }}</span>
          <span class="stat-label">Analyzed</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ totalDetections }}</span>
          <span class="stat-label">Objects</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ selectedCount }}</span>
          <span class="stat-label">Selected</span>
        </div>
      </div>
    </header>

    <main class="app-main">
      <div class="main-content">
        <!-- Tab Navigation -->
        <nav class="tab-nav">
          <button
            @click="activeTab = 'upload'"
            :class="{ active: activeTab === 'upload' }"
            class="tab-button"
          >
            📤 Upload & Analyze
          </button>
          <button
            @click="activeTab = 'compare'"
            :class="{ active: activeTab === 'compare' }"
            class="tab-button"
            :disabled="selectedCount < 2"
          >
            🔀 Compare Images
            <span v-if="selectedCount > 0" class="badge">{{
              selectedCount
            }}</span>
          </button>
          <button
            @click="activeTab = 'results'"
            :class="{ active: activeTab === 'results' }"
            class="tab-button"
            :disabled="!currentImageId"
          >
            📊 View Results
          </button>
        </nav>

        <!-- Tab Content -->
        <div class="tab-content">
          <!-- Upload Tab -->
          <div v-if="activeTab === 'upload'" class="tab-panel">
            <ImageUpload @image-analyzed="handleImageAnalyzed" />

            <!-- Quick Actions -->
            <div v-if="analyzedCount > 0" class="quick-actions">
              <h3>Quick Actions</h3>
              <div class="action-buttons">
                <button @click="selectAllAnalyzed" class="action-button">
                  ✅ Select All Analyzed
                </button>
                <button @click="clearSelection" class="action-button">
                  🚫 Clear Selection
                </button>
                <button
                  @click="activeTab = 'compare'"
                  class="action-button primary"
                  :disabled="selectedCount < 2"
                >
                  🔀 Compare Selected ({{ selectedCount }})
                </button>
              </div>
            </div>
          </div>

          <!-- Compare Tab -->
          <div v-if="activeTab === 'compare'" class="tab-panel">
            <ImageComparison @view-details="viewImageDetails" />
          </div>

          <!-- Results Tab -->
          <div v-if="activeTab === 'results'" class="tab-panel">
            <div class="results-header">
              <h2>Analysis Results</h2>
              <div class="results-navigation" v-if="analyzedImages.length > 1">
                <button
                  @click="showPreviousResult"
                  :disabled="currentResultIndex <= 0"
                  class="nav-button"
                >
                  ← Previous
                </button>
                <span class="result-indicator">
                  {{ currentResultIndex + 1 }} of {{ analyzedImages.length }}
                </span>
                <button
                  @click="showNextResult"
                  :disabled="currentResultIndex >= analyzedImages.length - 1"
                  class="nav-button"
                >
                  Next →
                </button>
              </div>
            </div>
            <AnalysisResults :image="currentImage" />
          </div>
        </div>
      </div>
    </main>

    <!-- Global Loading Indicator -->
    <div v-if="isAnyImageAnalyzing" class="global-loading">
      <div class="loading-content">
        <div class="spinner-large"></div>
        <p>Analyzing images...</p>
      </div>
    </div>

    <!-- Global Notifications -->
    <Teleport to="body">
      <div v-if="notifications.length > 0" class="notifications">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          :class="['notification', notification.type]"
        >
          <span>{{ notification.message }}</span>
          <button
            @click="removeNotification(notification.id)"
            class="close-btn"
          >
            ✕
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { storeToRefs } from "pinia";
import { useImageStore } from "./stores/imageStore";
import ImageUpload from "./components/ImageUpload.vue";
import AnalysisResults from "./components/AnalysisResults.vue";
import ImageComparison from "./components/ImageComparison.vue";

// Store setup
const imageStore = useImageStore();
const { images, selectedImages, analyzedImages } = storeToRefs(imageStore);

// App state
const activeTab = ref<"upload" | "compare" | "results">("upload");
const currentImageId = ref<string | null>(null);
const notifications = ref<
  Array<{ id: number; message: string; type: "success" | "error" | "info" }>
>([]);
let notificationId = 0;

// Computed properties
const totalImages = computed(() => images.value.length);
const analyzedCount = computed(() => analyzedImages.value.length);
const selectedCount = computed(() => selectedImages.value.length);
const totalDetections = computed(() =>
  analyzedImages.value.reduce(
    (sum, img) => sum + (img.analysis?.detections.length || 0),
    0
  )
);

const isAnyImageAnalyzing = computed(() =>
  images.value.some((img) => img.isAnalyzing)
);

const currentResultIndex = computed(() => {
  if (!currentImageId.value) return 0;
  return analyzedImages.value.findIndex(
    (img) => img.id === currentImageId.value
  );
});

const currentImage = computed(() => {
  if (!currentImageId.value) return null;
  return imageStore.getImageById(currentImageId.value) || null;
});

// Methods
function handleImageAnalyzed(imageId: string) {
  const image = imageStore.getImageById(imageId);
  if (image) {
    showNotification(`Analysis completed for ${image.file.name}`, "success");

    // Auto-switch to results tab if this is the first analysis
    if (analyzedCount.value === 1 && activeTab.value === "upload") {
      currentImageId.value = imageId;
      activeTab.value = "results";
    }
  }
}

function viewImageDetails(imageId: string) {
  currentImageId.value = imageId;
  activeTab.value = "results";
}

function selectAllAnalyzed() {
  imageStore.selectAllAnalyzed();
  showNotification(`Selected ${analyzedCount.value} analyzed images`, "info");
}

function clearSelection() {
  const count = selectedCount.value;
  imageStore.clearSelection();
  if (count > 0) {
    showNotification(`Cleared selection of ${count} images`, "info");
  }
}

function showPreviousResult() {
  if (currentResultIndex.value > 0) {
    const prevImage = analyzedImages.value[currentResultIndex.value - 1];
    if (prevImage) {
      currentImageId.value = prevImage.id;
    }
  }
}

function showNextResult() {
  if (currentResultIndex.value < analyzedImages.value.length - 1) {
    const nextImage = analyzedImages.value[currentResultIndex.value + 1];
    if (nextImage) {
      currentImageId.value = nextImage.id;
    }
  }
}

function showNotification(
  message: string,
  type: "success" | "error" | "info" = "info"
) {
  const id = ++notificationId;
  notifications.value.push({ id, message, type });

  // Auto-remove after 5 seconds
  setTimeout(() => {
    removeNotification(id);
  }, 5000);
}

function removeNotification(id: number) {
  const index = notifications.value.findIndex((n) => n.id === id);
  if (index !== -1) {
    notifications.value.splice(index, 1);
  }
}

// Watchers
watch(
  analyzedImages,
  (newImages) => {
    // Set current image to first analyzed if none selected
    if (newImages.length > 0 && !currentImageId.value) {
      const firstImage = newImages[0];
      if (firstImage) {
        currentImageId.value = firstImage.id;
      }
    }

    // Clear current image if it no longer exists
    if (
      currentImageId.value &&
      !newImages.find((img) => img.id === currentImageId.value)
    ) {
      const firstImage = newImages[0];
      currentImageId.value = firstImage ? firstImage.id : null;
    }
  },
  { immediate: true }
);

// Auto-switch tabs based on state
watch([selectedCount, analyzedCount], ([selected]) => {
  // If user selects multiple images, suggest comparison
  if (selected >= 2 && activeTab.value === "upload") {
    showNotification(
      `${selected} images selected. Switch to Compare tab to analyze differences.`,
      "info"
    );
  }
});
</script>

<style scoped>
#app {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem 0;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
  text-align: center;
}

.app-title {
  font-size: 2.5rem;
  margin: 0 0 0.5rem 0;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.app-description {
  font-size: 1.2rem;
  margin: 0;
  opacity: 0.9;
  font-weight: 300;
}

.header-stats {
  max-width: 1200px;
  margin: 2rem auto 0;
  padding: 0 2rem;
  display: flex;
  justify-content: center;
  gap: 3rem;
  flex-wrap: wrap;
}

.stat {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
}

.stat-label {
  display: block;
  font-size: 0.9rem;
  opacity: 0.8;
  margin-top: 0.25rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.app-main {
  padding: 2rem 0;
}

.main-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 2rem;
}

.tab-nav {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 2rem;
  border-bottom: 2px solid #e9ecef;
  padding-bottom: 0;
}

.tab-button {
  padding: 1rem 1.5rem;
  background: none;
  border: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
  color: #6c757d;
  transition: all 0.3s ease;
  position: relative;
  white-space: nowrap;
}

.tab-button:hover:not(:disabled) {
  color: #495057;
  background: rgba(0, 122, 204, 0.05);
}

.tab-button.active {
  color: #007acc;
  border-bottom-color: #007acc;
  background: rgba(0, 122, 204, 0.05);
}

.tab-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.badge {
  background: #007acc;
  color: white;
  padding: 0.2rem 0.5rem;
  border-radius: 10px;
  font-size: 0.8rem;
  margin-left: 0.5rem;
  font-weight: 600;
}

.tab-content {
  min-height: 500px;
}

.tab-panel {
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.quick-actions {
  margin-top: 2rem;
  padding: 2rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.quick-actions h3 {
  margin: 0 0 1rem 0;
  color: #333;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.action-button {
  padding: 0.75rem 1.5rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s ease;
}

.action-button:hover:not(:disabled) {
  background: #f8f9fa;
  border-color: #007acc;
  color: #007acc;
}

.action-button.primary {
  background: #007acc;
  color: white;
  border-color: #007acc;
}

.action-button.primary:hover:not(:disabled) {
  background: #005a9e;
}

.action-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.results-header h2 {
  margin: 0;
  color: #333;
}

.results-navigation {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-button {
  padding: 0.5rem 1rem;
  background: #007acc;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.nav-button:hover:not(:disabled) {
  background: #005a9e;
}

.nav-button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.result-indicator {
  font-weight: 500;
  color: #666;
  white-space: nowrap;
}

.global-loading {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-content {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.spinner-large {
  width: 48px;
  height: 48px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #007acc;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

.notifications {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 10000;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.notification {
  padding: 1rem 1.5rem;
  border-radius: 6px;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 300px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  animation: slideIn 0.3s ease-out;
}

.notification.success {
  background: #28a745;
}

.notification.error {
  background: #dc3545;
}

.notification.info {
  background: #17a2b8;
}

.close-btn {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: 0;
  margin-left: 1rem;
  font-size: 1.2rem;
  opacity: 0.8;
}

.close-btn:hover {
  opacity: 1;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .app-title {
    font-size: 2rem;
  }

  .header-stats {
    gap: 2rem;
  }

  .tab-nav {
    flex-direction: column;
    gap: 0;
  }

  .tab-button {
    border-bottom: none;
    border-left: 3px solid transparent;
    text-align: left;
  }

  .tab-button.active {
    border-left-color: #007acc;
    border-bottom-color: transparent;
  }

  .results-header {
    flex-direction: column;
    gap: 1rem;
    align-items: stretch;
  }

  .results-navigation {
    justify-content: center;
  }

  .action-buttons {
    flex-direction: column;
  }

  .notifications {
    left: 20px;
    right: 20px;
  }

  .notification {
    min-width: auto;
  }
}
</style>
