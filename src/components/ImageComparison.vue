<template>
  <div class="image-comparison">
    <div class="comparison-header">
      <h2>Image Analysis Comparison</h2>
      <p v-if="selectedImages.length === 0" class="no-selection">
        Select at least 2 analyzed images to compare them
      </p>
      <p v-else-if="selectedImages.length === 1" class="single-selection">
        Select one more analyzed image to enable comparison
      </p>
      <div v-else class="comparison-stats">
        <span class="stats-item">
          📊 {{ selectedImages.length }} images selected
        </span>
        <span class="stats-item">
          🎯 {{ totalDetections }} total detections
        </span>
        <span class="stats-item">
          ⚡ {{ averageProcessingTime }}ms avg processing
        </span>
      </div>
    </div>

    <div v-if="selectedImages.length >= 2" class="comparison-content">
      <!-- Comparison Overview -->
      <div class="comparison-overview">
        <div class="overview-grid">
          <div class="overview-card">
            <h4>Object Distribution</h4>
            <div class="chart-container">
              <div
                v-for="(count, className) in combinedObjectDistribution"
                :key="className"
                class="chart-bar"
              >
                <div class="bar-label">{{ className }}</div>
                <div class="bar-container">
                  <div
                    class="bar-fill"
                    :style="{
                      width: `${(count / maxObjectCount) * 100}%`,
                      backgroundColor: getClassColor(className),
                    }"
                  ></div>
                  <span class="bar-count">{{ count }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="overview-card">
            <h4>Detection Summary</h4>
            <div class="summary-stats">
              <div class="summary-row">
                <span>Most Common Object:</span>
                <strong
                  >{{ mostCommonObject.class }} ({{
                    mostCommonObject.count
                  }})</strong
                >
              </div>
              <div class="summary-row">
                <span>Highest Confidence:</span>
                <strong
                  >{{ highestConfidence.confidence }}% ({{
                    highestConfidence.class
                  }})</strong
                >
              </div>
              <div class="summary-row">
                <span>Total Unique Classes:</span>
                <strong>{{ uniqueClasses.length }}</strong>
              </div>
              <div class="summary-row">
                <span>Images with Objects:</span>
                <strong
                  >{{ imagesWithObjects }}/{{ selectedImages.length }}</strong
                >
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Side-by-side comparison -->
      <div class="side-by-side-comparison">
        <h3>Side-by-side Comparison</h3>
        <div class="comparison-grid">
          <div
            v-for="image in selectedImages"
            :key="image.id"
            class="comparison-item"
          >
            <div class="image-header">
              <h4>{{ truncateFileName(image.file.name) }}</h4>
              <div class="image-metrics">
                <span class="metric">
                  {{ image.analysis?.detections.length || 0 }} objects
                </span>
                <span class="metric">
                  {{ Math.round(image.analysis?.processingTime || 0) }}ms
                </span>
              </div>
            </div>

            <div class="image-container">
              <canvas
                :ref="(el) => setCanvasRef(image.id, el)"
                :width="300"
                :height="225"
                class="comparison-canvas"
              ></canvas>
            </div>

            <div class="detections-list">
              <div
                v-for="(detection, index) in image.analysis?.detections.slice(
                  0,
                  5
                ) || []"
                :key="index"
                class="detection-chip"
                :style="{ backgroundColor: getClassColor(detection.class) }"
              >
                {{ detection.class }} ({{
                  Math.round(detection.confidence * 100)
                }}%)
              </div>
              <div
                v-if="(image.analysis?.detections.length || 0) > 5"
                class="more-detections"
              >
                +{{ (image.analysis?.detections.length || 0) - 5 }} more
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Detailed comparison table -->
      <div class="detailed-comparison">
        <h3>Detailed Analysis</h3>
        <div class="comparison-table-container">
          <table class="comparison-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Dimensions</th>
                <th>Objects Found</th>
                <th>Top Detection</th>
                <th>Avg Confidence</th>
                <th>Processing Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="image in selectedImages"
                :key="image.id"
                class="table-row"
              >
                <td class="image-cell">
                  <div class="table-image">
                    <img :src="image.imageUrl" :alt="image.file.name" />
                  </div>
                  <div class="image-name">
                    {{ truncateFileName(image.file.name) }}
                  </div>
                </td>
                <td>
                  {{ image.analysis?.imageWidth }} ×
                  {{ image.analysis?.imageHeight }}
                </td>
                <td>
                  <span class="detection-count">
                    {{ image.analysis?.detections.length || 0 }}
                  </span>
                </td>
                <td>
                  <div v-if="getTopDetection(image)" class="top-detection">
                    <span
                      class="detection-label"
                      :style="{ backgroundColor: getClassColor(getTopDetection(image)!.class) }"
                    >
                      {{ getTopDetection(image)!.class }}
                    </span>
                    <span class="confidence">
                      {{
                        Math.round(getTopDetection(image)!.confidence * 100)
                      }}%
                    </span>
                  </div>
                  <span v-else class="no-detection">No objects</span>
                </td>
                <td>{{ getAverageConfidence(image) }}%</td>
                <td>{{ Math.round(image.analysis?.processingTime || 0) }}ms</td>
                <td>
                  <div class="table-actions">
                    <button
                      @click="viewDetails(image.id)"
                      class="action-button view-button"
                    >
                      👁️ View
                    </button>
                    <button
                      @click="removeFromComparison(image.id)"
                      class="action-button remove-button"
                    >
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Export comparison -->
      <div class="export-section">
        <h3>Export Comparison</h3>
        <div class="export-options">
          <button @click="exportComparison" class="export-button">
            📊 Export Comparison Data
          </button>
          <button @click="exportComparisonReport" class="export-button">
            📄 Generate Report
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, nextTick, watch } from "vue";
import { storeToRefs } from "pinia";
import { useImageStore, type ImageAnalysis } from "../stores/imageStore";
import { saveAs } from "file-saver";

const imageStore = useImageStore();
const { selectedAnalyses } = storeToRefs(imageStore);

const emit = defineEmits<{
  viewDetails: [imageId: string];
}>();

const canvasRefs = ref<Record<string, HTMLCanvasElement>>({});

// Computed properties
const selectedImages = computed(() =>
  selectedAnalyses.value.filter((img) => img.analysis)
);

const totalDetections = computed(() =>
  selectedImages.value.reduce(
    (sum, img) => sum + (img.analysis?.detections.length || 0),
    0
  )
);

const averageProcessingTime = computed(() => {
  if (selectedImages.value.length === 0) return 0;
  const totalTime = selectedImages.value.reduce(
    (sum, img) => sum + (img.analysis?.processingTime || 0),
    0
  );
  return Math.round(totalTime / selectedImages.value.length);
});

const combinedObjectDistribution = computed(() => {
  const distribution: Record<string, number> = {};

  selectedImages.value.forEach((image) => {
    image.analysis?.detections.forEach((detection) => {
      distribution[detection.class] = (distribution[detection.class] || 0) + 1;
    });
  });

  // Sort by count descending
  return Object.fromEntries(
    Object.entries(distribution).sort(([, a], [, b]) => b - a)
  );
});

const maxObjectCount = computed(() =>
  Math.max(...Object.values(combinedObjectDistribution.value), 1)
);

const mostCommonObject = computed(() => {
  const entries = Object.entries(combinedObjectDistribution.value);
  if (entries.length === 0) return { class: "None", count: 0 };
  const firstEntry = entries[0];
  if (!firstEntry) return { class: "None", count: 0 };
  return { class: firstEntry[0], count: firstEntry[1] };
});

const highestConfidence = computed(() => {
  let highest = { confidence: 0, class: "None" };

  selectedImages.value.forEach((image) => {
    image.analysis?.detections.forEach((detection) => {
      if (detection.confidence > highest.confidence) {
        highest = {
          confidence: Math.round(detection.confidence * 100),
          class: detection.class,
        };
      }
    });
  });

  return highest;
});

const uniqueClasses = computed(() => {
  const classes = new Set<string>();
  selectedImages.value.forEach((image) => {
    image.analysis?.detections.forEach((detection) => {
      classes.add(detection.class);
    });
  });
  return Array.from(classes);
});

const imagesWithObjects = computed(
  () =>
    selectedImages.value.filter(
      (img) => (img.analysis?.detections.length || 0) > 0
    ).length
);

// Class colors (same as in AnalysisResults component)
const classColors: Record<string, string> = {
  person: "#FF6B6B",
  car: "#4ECDC4",
  truck: "#45B7D1",
  bicycle: "#96CEB4",
  motorcycle: "#FFEAA7",
  bus: "#DDA0DD",
  train: "#98D8C8",
  boat: "#F7DC6F",
  dog: "#BB8FCE",
  cat: "#85C1E9",
  bird: "#F8C471",
  default: "#74B9FF",
};

function getClassColor(className: string | number): string {
  const key = String(className).toLowerCase();
  const color = classColors[key] ?? classColors.default;
  return color || "#74B9FF";
}

function setCanvasRef(imageId: string, el: any) {
  if (el) {
    canvasRefs.value[imageId] = el;
  }
}

function drawImageOnCanvas(image: ImageAnalysis) {
  const canvas = canvasRefs.value[image.id];
  if (!canvas || !image.analysis) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const img = new Image();
  img.onload = () => {
    // Draw image scaled to canvas
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Calculate scale factors
    const scaleX = canvas.width / (image.analysis?.imageWidth || 1);
    const scaleY = canvas.height / (image.analysis?.imageHeight || 1);

    // Draw top 3 detections only to avoid clutter
    const topDetections = [...(image.analysis?.detections || [])]
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);

    topDetections.forEach((detection) => {
      const [x, y, width, height] = detection.bbox;
      const scaledX = x * scaleX;
      const scaledY = y * scaleY;
      const scaledWidth = width * scaleX;
      const scaledHeight = height * scaleY;

      const color = getClassColor(detection.class);

      // Draw bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(scaledX, scaledY, scaledWidth, scaledHeight);

      // Draw label
      const label = `${detection.class}`;
      ctx.font = "12px Arial";
      const labelWidth = ctx.measureText(label).width + 8;

      ctx.fillStyle = color;
      ctx.fillRect(scaledX, scaledY - 16, labelWidth, 16);

      ctx.fillStyle = "white";
      ctx.fillText(label, scaledX + 4, scaledY - 4);
    });
  };
  img.src = image.imageUrl;
}

function getTopDetection(image: ImageAnalysis) {
  if (!image.analysis?.detections.length) return null;
  return [...image.analysis.detections].sort(
    (a, b) => b.confidence - a.confidence
  )[0];
}

function getAverageConfidence(image: ImageAnalysis): number {
  if (!image.analysis?.detections.length) return 0;
  const sum = image.analysis.detections.reduce(
    (acc, det) => acc + det.confidence,
    0
  );
  return Math.round((sum / image.analysis.detections.length) * 100);
}

function truncateFileName(fileName: string, maxLength: number = 15): string {
  if (fileName.length <= maxLength) return fileName;
  const ext = fileName.split(".").pop();
  const name = fileName.substring(0, fileName.lastIndexOf("."));
  const truncatedName =
    name.substring(0, maxLength - (ext?.length || 0) - 4) + "...";
  return `${truncatedName}.${ext}`;
}

function viewDetails(imageId: string) {
  emit("viewDetails", imageId);
}

function removeFromComparison(imageId: string) {
  imageStore.toggleImageSelection(imageId);
}

function exportComparison() {
  const comparisonData = {
    timestamp: new Date().toISOString(),
    selectedImages: selectedImages.value.length,
    totalDetections: totalDetections.value,
    averageProcessingTime: averageProcessingTime.value,
    objectDistribution: combinedObjectDistribution.value,
    uniqueClasses: uniqueClasses.value,
    images: selectedImages.value.map((image) => ({
      fileName: image.file.name,
      dimensions: {
        width: image.analysis?.imageWidth,
        height: image.analysis?.imageHeight,
      },
      detections: image.analysis?.detections.length || 0,
      processingTime: image.analysis?.processingTime || 0,
      averageConfidence: getAverageConfidence(image),
      topDetection: getTopDetection(image),
      allDetections: image.analysis?.detections.map((det) => ({
        class: det.class,
        confidence: Math.round(det.confidence * 100) / 100,
        bbox: det.bbox.map((coord) => Math.round(coord)),
      })),
    })),
  };

  const blob = new Blob([JSON.stringify(comparisonData, null, 2)], {
    type: "application/json",
  });
  saveAs(blob, `image_comparison_${Date.now()}.json`);
}

function exportComparisonReport() {
  const report = generateHTMLReport();
  const blob = new Blob([report], { type: "text/html" });
  saveAs(blob, `image_comparison_report_${Date.now()}.html`);
}

function generateHTMLReport(): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Image Analysis Comparison Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1, h2 { color: #333; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
        .summary-card { background: #f8f9fa; padding: 20px; border-radius: 6px; text-align: center; }
        .summary-value { font-size: 2em; font-weight: bold; color: #007acc; }
        .summary-label { color: #666; margin-top: 5px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f8f9fa; font-weight: 600; }
        .detection-chip { display: inline-block; padding: 4px 8px; margin: 2px; border-radius: 12px; color: white; font-size: 0.85em; }
        .chart { margin: 20px 0; }
        .bar { display: flex; align-items: center; margin: 5px 0; }
        .bar-label { min-width: 100px; }
        .bar-fill { height: 20px; background: #007acc; margin: 0 10px; }
        .bar-count { font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Image Analysis Comparison Report</h1>
        <p>Generated on: ${new Date().toLocaleString()}</p>
        
        <div class="summary">
            <div class="summary-card">
                <div class="summary-value">${selectedImages.value.length}</div>
                <div class="summary-label">Images Compared</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">${totalDetections.value}</div>
                <div class="summary-label">Total Detections</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">${uniqueClasses.value.length}</div>
                <div class="summary-label">Unique Classes</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">${
                  averageProcessingTime.value
                }ms</div>
                <div class="summary-label">Avg Processing Time</div>
            </div>
        </div>
        
        <h2>Object Distribution</h2>
        <div class="chart">
            ${Object.entries(combinedObjectDistribution.value)
              .map(
                ([className, count]) =>
                  `<div class="bar">
                   <div class="bar-label">${className}</div>
                   <div class="bar-fill" style="width: ${
                     (count / maxObjectCount.value) * 200
                   }px; background-color: ${getClassColor(className)};"></div>
                   <div class="bar-count">${count}</div>
                 </div>`
              )
              .join("")}
        </div>
        
        <h2>Detailed Analysis</h2>
        <table>
            <thead>
                <tr>
                    <th>Image</th>
                    <th>Dimensions</th>
                    <th>Objects</th>
                    <th>Top Detection</th>
                    <th>Avg Confidence</th>
                    <th>Processing Time</th>
                </tr>
            </thead>
            <tbody>
                ${selectedImages.value
                  .map(
                    (image) => `
                    <tr>
                        <td>${image.file.name}</td>
                        <td>${image.analysis?.imageWidth} × ${
                      image.analysis?.imageHeight
                    }</td>
                        <td>${image.analysis?.detections.length || 0}</td>
                        <td>${getTopDetection(image)?.class || "None"}</td>
                        <td>${getAverageConfidence(image)}%</td>
                        <td>${Math.round(
                          image.analysis?.processingTime || 0
                        )}ms</td>
                    </tr>
                `
                  )
                  .join("")}
            </tbody>
        </table>
    </div>
</body>
</html>`;
}

// Watch for changes and redraw canvases
watch(
  selectedImages,
  () => {
    nextTick(() => {
      selectedImages.value.forEach((image) => {
        drawImageOnCanvas(image);
      });
    });
  },
  { immediate: true }
);
</script>

<style scoped>
.image-comparison {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
}

.comparison-header {
  padding: 2rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 8px;
  margin-bottom: 2rem;
}

.comparison-header h2 {
  margin: 0 0 1rem 0;
  font-size: 1.8rem;
}

.no-selection,
.single-selection {
  color: rgba(255, 255, 255, 0.9);
  font-size: 1.1rem;
}

.comparison-stats {
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
}

.stats-item {
  font-size: 1.1rem;
  font-weight: 500;
}

.comparison-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.comparison-overview {
  background: white;
  border-radius: 8px;
  padding: 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.overview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.overview-card {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 6px;
}

.overview-card h4 {
  margin: 0 0 1rem 0;
  color: #333;
}

.chart-container {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.chart-bar {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.bar-label {
  min-width: 80px;
  font-size: 0.9rem;
  font-weight: 500;
  text-transform: capitalize;
}

.bar-container {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.bar-fill {
  height: 20px;
  border-radius: 10px;
  min-width: 4px;
  transition: width 0.3s ease;
}

.bar-count {
  font-weight: 600;
  min-width: 30px;
}

.summary-stats {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.side-by-side-comparison,
.detailed-comparison,
.export-section {
  background: white;
  border-radius: 8px;
  padding: 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.side-by-side-comparison h3,
.detailed-comparison h3,
.export-section h3 {
  margin: 0 0 1.5rem 0;
  color: #333;
}

.comparison-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 1.5rem;
}

.comparison-item {
  border: 1px solid #ddd;
  border-radius: 6px;
  overflow: hidden;
  background: #fafafa;
}

.image-header {
  padding: 1rem;
  background: white;
  border-bottom: 1px solid #eee;
}

.image-header h4 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.image-metrics {
  display: flex;
  gap: 1rem;
  font-size: 0.9rem;
  color: #666;
}

.metric {
  padding: 0.25rem 0.5rem;
  background: #e9ecef;
  border-radius: 12px;
}

.image-container {
  padding: 1rem;
  text-align: center;
}

.comparison-canvas {
  border: 1px solid #ddd;
  border-radius: 4px;
  max-width: 100%;
}

.detections-list {
  padding: 1rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detection-chip {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  color: white;
  font-size: 0.85rem;
  font-weight: 500;
}

.more-detections {
  padding: 0.25rem 0.5rem;
  background: #6c757d;
  color: white;
  border-radius: 12px;
  font-size: 0.85rem;
}

.comparison-table-container {
  overflow-x: auto;
}

.comparison-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 700px;
}

.comparison-table th,
.comparison-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #ddd;
  vertical-align: middle;
}

.comparison-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #333;
}

.table-row:hover {
  background: #f8f9fa;
}

.image-cell {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.table-image {
  width: 60px;
  height: 45px;
  overflow: hidden;
  border-radius: 4px;
  flex-shrink: 0;
}

.table-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-name {
  font-weight: 500;
}

.detection-count {
  background: #007acc;
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.9rem;
  font-weight: 500;
}

.top-detection {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.detection-label {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  color: white;
  font-size: 0.85rem;
  font-weight: 500;
  text-transform: capitalize;
}

.confidence {
  font-weight: 600;
  color: #4caf50;
}

.no-detection {
  color: #666;
  font-style: italic;
}

.table-actions {
  display: flex;
  gap: 0.5rem;
}

.action-button {
  padding: 0.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.view-button {
  background: #007acc;
  color: white;
}

.view-button:hover {
  background: #005a9e;
}

.remove-button {
  background: #dc3545;
  color: white;
}

.remove-button:hover {
  background: #c82333;
}

.export-options {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.export-button {
  padding: 0.75rem 1.5rem;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.export-button:hover {
  background: #218838;
}

@media (max-width: 1200px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .comparison-stats {
    flex-direction: column;
    gap: 1rem;
  }

  .export-options {
    flex-direction: column;
  }

  .image-cell {
    flex-direction: column;
    align-items: flex-start;
  }

  .table-actions {
    flex-direction: column;
  }
}
</style>
