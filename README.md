# 🔍 YOLOv8 Image Analysis App

A powerful Vue 3 application that integrates YOLOv8 AI model for advanced image analysis and comparison. Upload images, detect objects automatically, and compare results across multiple images with detailed visualizations.

![Vue.js](https://img.shields.io/badge/Vue.js-3.4.29-4FC08D?style=flat-square&logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2.2-blue?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.3.1-646CFF?style=flat-square&logo=vite&logoColor=white)

## ✨ Features

### 🖼️ Image Upload & Management

- **Drag & Drop Interface**: Intuitive drag-and-drop for multiple image uploads
- **Image Preview**: Thumbnail previews with file information
- **Batch Operations**: Select, analyze, and manage multiple images at once
- **File Validation**: Automatic filtering of non-image files

### 🤖 AI-Powered Object Detection

- **YOLOv8 Integration**: State-of-the-art object detection model
- **Real-time Analysis**: Process images with visual progress indicators
- **80+ Object Classes**: Detects people, vehicles, animals, and everyday objects
- **Confidence Scoring**: Each detection includes confidence percentage
- **Bounding Box Visualization**: Visual overlays showing detected objects

### 📊 Advanced Analysis Results

- **Interactive Canvas**: Click and hover over detections for details
- **Detection Statistics**: Processing time, confidence averages, object counts
- **Export Capabilities**: Save analysis results as JSON or annotated images

### 🔀 Image Comparison Tools

- **Side-by-Side Comparison**: Compare multiple analyzed images simultaneously
- **Statistical Analysis**: Aggregate statistics across selected images
- **Object Distribution Charts**: Visual representation of detection patterns
- **Export Reports**: Generate HTML reports of comparison results

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+
- **npm** or **yarn** package manager
- Modern web browser with ES2015+ support

### Installation

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start development server**

   ```bash
   npm run dev
   ```

3. **Open your browser**
   Navigate to `http://localhost:5173` to view the application

### Available Scripts

```bash
# Development server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```

## 🏗️ Architecture

### Technology Stack

- **Frontend Framework**: Vue 3 with Composition API
- **Language**: TypeScript for type safety
- **Build Tool**: Vite for fast development and building
- **State Management**: Pinia for reactive state management
- **AI Integration**: ONNX Runtime Web for YOLOv8 model execution

### Project Structure

```
src/
├── components/           # Vue components
│   ├── ImageUpload.vue      # Image upload interface
│   ├── AnalysisResults.vue  # Analysis results display
│   └── ImageComparison.vue  # Image comparison tools
├── services/            # Business logic
│   └── yolov8.ts           # YOLOv8 model integration
├── stores/              # Pinia state stores
│   └── imageStore.ts       # Image and analysis state
├── App.vue              # Main application component
└── main.ts              # Application entry point
```

## 🧪 Demo Mode

The application includes a **demo mode** for testing without a real YOLOv8 model:

1. Click "Load YOLOv8 Model" to simulate model loading
2. Upload sample images (any image format)
3. Click "Analyze" to see mock detection results
4. Explore comparison features with multiple images

## 🔧 Production Deployment

### YOLOv8 Model Integration

For production use, you'll need to:

1. **Obtain YOLOv8 ONNX Model**

   ```bash
   # Using Python and ultralytics
   pip install ultralytics
   yolo export model=yolov8n.pt format=onnx
   ```

2. **Add Model to Public Directory**

   ```
   public/
   └── models/
       └── yolov8n.onnx    # Your ONNX model file
   ```

3. **Update Model Loading**
   ```typescript
   // In your component or service
   await yoloService.loadModel("/models/yolov8n.onnx");
   ```

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **YOLOv8**: Ultralytics for the object detection model
- **Vue.js**: The progressive JavaScript framework
- **ONNX Runtime**: Cross-platform ML model execution
- **Vite**: Next generation frontend tooling

---

**Built with ❤️ using Vue 3, TypeScript, and YOLOv8**
