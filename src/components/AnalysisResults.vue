<template>
  <div class="analysis-results">
    <div v-if="!image || !image.analysis" class="no-results">
      <p>No analysis results to display</p>
    </div>

    <div v-else class="results-container">
      <div class="results-header">
        <h3>Analysis Results</h3>
        <div class="image-info">
          <span class="image-name">{{ image.file.name }}</span>
          <span class="processing-time">
            Processed in {{ Math.round(image.analysis.processingTime) }}ms
          </span>
        </div>
      </div>

      <div class="canvas-container">
        <canvas
          ref="canvas"
          :width="canvasWidth"
          :height="canvasHeight"
          class="detection-canvas"
        ></canvas>
      </div>

      <div class="detections-summary">
        <h4>Detected Objects ({{ image.analysis.detections.length }})</h4>

        <div
          v-if="image.analysis.detections.length === 0"
          class="no-detections"
        >
          No objects detected in this image
        </div>

        <div v-else class="detections-list">
          <div
            v-for="(detection, index) in sortedDetections"
            :key="index"
            class="detection-item"
            :class="{ highlighted: highlightedDetection === index }"
            @mouseenter="highlightDetection(index)"
            @mouseleave="highlightDetection(-1)"
          >
            <div class="detection-header">
              <span class="detection-class">{{ detection.class }}</span>
              <span class="detection-confidence">
                {{ Math.round(detection.confidence * 100) }}%
              </span>
            </div>
            <div class="detection-bbox">
              Position: ({{ Math.round(detection.bbox[0]) }},
              {{ Math.round(detection.bbox[1]) }}) Size:
              {{ Math.round(detection.bbox[2]) }} ×
              {{ Math.round(detection.bbox[3]) }}
            </div>
          </div>
        </div>
      </div>

      <div class="analysis-stats">
        <div class="stat-item">
          <span class="stat-label">Image Size:</span>
          <span class="stat-value">
            {{ image.analysis.imageWidth }} × {{ image.analysis.imageHeight }}
          </span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Objects Found:</span>
          <span class="stat-value">{{ image.analysis.detections.length }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Processing Time:</span>
          <span class="stat-value"
            >{{ Math.round(image.analysis.processingTime) }}ms</span
          >
        </div>
        <div class="stat-item">
          <span class="stat-label">Average Confidence:</span>
          <span class="stat-value"> {{ averageConfidence }}% </span>
        </div>
      </div>

      <div class="export-options">
        <button @click="exportResults" class="export-button">
          📊 Export Results
        </button>
        <button @click="downloadAnnotatedImage" class="download-button">
          💾 Download Annotated Image
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from "vue";
import type { ImageAnalysis } from "../stores/imageStore";
import { saveAs } from "file-saver";

interface Props {
  image: ImageAnalysis | null;
}

const props = defineProps<Props>();

const canvas = ref<HTMLCanvasElement>();
const highlightedDetection = ref(-1);
const canvasWidth = ref(800);
const canvasHeight = ref(600);

const sortedDetections = computed(() => {
  if (!props.image?.analysis) return [];
  return [...props.image.analysis.detections].sort(
    (a, b) => b.confidence - a.confidence
  );
});

const averageConfidence = computed(() => {
  if (!props.image?.analysis?.detections.length) return 0;
  const sum = props.image.analysis.detections.reduce(
    (acc, det) => acc + det.confidence,
    0
  );
  return Math.round((sum / props.image.analysis.detections.length) * 100);
});

// Class colors for different object types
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

function getClassColor(className: string): string {
  return (
    classColors[className.toLowerCase()] ?? classColors.default ?? "#FF0000"
  );
}

function drawDetections() {
  if (!canvas.value || !props.image?.analysis) return;

  const ctx = canvas.value.getContext("2d");
  if (!ctx) return;

  // Clear canvas
  ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value);

  // Load and draw the original image
  const img = new Image();
  img.onload = () => {
    // Calculate scaling to fit canvas while maintaining aspect ratio
    const imgAspect = img.width / img.height;
    const canvasAspect = canvasWidth.value / canvasHeight.value;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (imgAspect > canvasAspect) {
      // Image is wider than canvas
      drawWidth = canvasWidth.value;
      drawHeight = canvasWidth.value / imgAspect;
      offsetX = 0;
      offsetY = (canvasHeight.value - drawHeight) / 2;
    } else {
      // Image is taller than canvas
      drawHeight = canvasHeight.value;
      drawWidth = canvasHeight.value * imgAspect;
      offsetX = (canvasWidth.value - drawWidth) / 2;
      offsetY = 0;
    }

    // Draw image
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

    // Calculate scale factors for bounding boxes
    const scaleX = drawWidth / (props.image?.analysis?.imageWidth || 1);
    const scaleY = drawHeight / (props.image?.analysis?.imageHeight || 1);

    // Draw bounding boxes
    if (props.image?.analysis?.detections) {
      props.image.analysis.detections.forEach((detection, index) => {
        const [x, y, width, height] = detection.bbox;
        const scaledX = x * scaleX + offsetX;
        const scaledY = y * scaleY + offsetY;
        const scaledWidth = width * scaleX;
        const scaledHeight = height * scaleY;

        // Highlight if this detection is being hovered
        const isHighlighted = highlightedDetection.value === index;
        const color = getClassColor(detection.class);

        // Draw bounding box
        ctx.strokeStyle = color;
        ctx.lineWidth = isHighlighted ? 3 : 2;
        ctx.setLineDash(isHighlighted ? [5, 5] : []);
        ctx.strokeRect(scaledX, scaledY, scaledWidth, scaledHeight);

        // Draw label background
        const label = `${detection.class} (${Math.round(
          detection.confidence * 100
        )}%)`;
        ctx.font = "14px Arial";
        const labelWidth = ctx.measureText(label).width + 10;
        const labelHeight = 20;

        ctx.fillStyle = color;
        ctx.fillRect(scaledX, scaledY - labelHeight, labelWidth, labelHeight);

        // Draw label text
        ctx.fillStyle = "white";
        ctx.fillText(label, scaledX + 5, scaledY - 6);

        // Reset line dash
        ctx.setLineDash([]);
      });
    }
  };
  img.src = props.image.imageUrl;
}

function highlightDetection(index: number) {
  highlightedDetection.value = index;
  drawDetections();
}

function exportResults() {
  if (!props.image?.analysis) return;

  const results = {
    fileName: props.image.file.name,
    imageSize: {
      width: props.image.analysis.imageWidth,
      height: props.image.analysis.imageHeight,
    },
    processingTime: props.image.analysis.processingTime,
    detections: props.image.analysis.detections.map((detection) => ({
      class: detection.class,
      confidence: Math.round(detection.confidence * 100) / 100,
      boundingBox: {
        x: Math.round(detection.bbox[0]),
        y: Math.round(detection.bbox[1]),
        width: Math.round(detection.bbox[2]),
        height: Math.round(detection.bbox[3]),
      },
    })),
    summary: {
      totalDetections: props.image.analysis.detections.length,
      averageConfidence: averageConfidence.value / 100,
      classDistribution: getClassDistribution(),
    },
  };

  const blob = new Blob([JSON.stringify(results, null, 2)], {
    type: "application/json",
  });
  const fileName = `${props.image.file.name.split(".")[0]}_analysis.json`;
  saveAs(blob, fileName);
}

function downloadAnnotatedImage() {
  if (!canvas.value) return;

  canvas.value.toBlob((blob) => {
    if (blob && props.image) {
      const fileName = `${props.image.file.name.split(".")[0]}_annotated.png`;
      saveAs(blob, fileName);
    }
  });
}

function getClassDistribution() {
  if (!props.image?.analysis?.detections) return {};

  const distribution: Record<string, number> = {};
  props.image.analysis.detections.forEach((detection) => {
    distribution[detection.class] = (distribution[detection.class] || 0) + 1;
  });

  return distribution;
}

// Watch for changes in image analysis
watch(
  () => props.image?.analysis,
  () => {
    nextTick(() => {
      drawDetections();
    });
  },
  { immediate: true }
);

onMounted(() => {
  drawDetections();
});
</script>

<style scoped>
.analysis-results {
  width: 100%;
  max-width: 900px;
}

.no-results {
  text-align: center;
  padding: 2rem;
  color: #666;
}

.results-container {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
}

.results-header {
  padding: 1.5rem;
  background: #f8f9fa;
  border-bottom: 1px solid #ddd;
}

.results-header h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.image-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.9rem;
  color: #666;
}

.image-name {
  font-weight: 500;
}

.processing-time {
  color: #4caf50;
}

.canvas-container {
  padding: 1rem;
  text-align: center;
  background: #f5f5f5;
}

.detection-canvas {
  max-width: 100%;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
}

.detections-summary {
  padding: 1.5rem;
}

.detections-summary h4 {
  margin: 0 0 1rem 0;
  color: #333;
}

.no-detections {
  text-align: center;
  color: #666;
  font-style: italic;
  padding: 1rem;
}

.detections-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.detection-item {
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 6px;
  background: #fafafa;
  cursor: pointer;
  transition: all 0.3s ease;
}

.detection-item:hover,
.detection-item.highlighted {
  background: #f0f8ff;
  border-color: #007acc;
  box-shadow: 0 2px 8px rgba(0, 122, 204, 0.1);
}

.detection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.detection-class {
  font-weight: 600;
  color: #333;
  text-transform: capitalize;
}

.detection-confidence {
  background: #4caf50;
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 500;
}

.detection-bbox {
  font-size: 0.9rem;
  color: #666;
  font-family: monospace;
}

.analysis-stats {
  padding: 1.5rem;
  background: #f8f9fa;
  border-top: 1px solid #eee;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  color: #666;
  font-weight: 500;
}

.stat-value {
  color: #333;
  font-weight: 600;
}

.export-options {
  padding: 1rem 1.5rem;
  background: #f8f9fa;
  border-top: 1px solid #eee;
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.export-button,
.download-button {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.export-button {
  background: #007acc;
  color: white;
}

.export-button:hover {
  background: #005a9e;
}

.download-button {
  background: #4caf50;
  color: white;
}

.download-button:hover {
  background: #45a049;
}

@media (max-width: 768px) {
  .analysis-stats {
    grid-template-columns: 1fr;
  }

  .export-options {
    flex-direction: column;
  }

  .image-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
}
</style>
