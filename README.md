# Image Processing Service

A scalable Node.js/Express service for image compression and WebP conversion with bulk processing capabilities.

## Features

- 🖼️ **Image Compression**: Compress images to ~80% of original size when > 1MB
- 🔄 **WebP Conversion**: Convert all images to WebP format for better performance
- 📊 **Bulk Processing**: Process multiple images from CSV files
- 🚀 **Background Processing**: Queue-based processing with Redis and Bull
- 💾 **File Storage**: AWS S3 integration for processed image storage
- 📈 **Scalable Architecture**: Horizontal scaling with worker processes
- 🔍 **Job Tracking**: Real-time job status and progress monitoring
- 📊 **Statistics**: Processing statistics and performance metrics

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Server    │    │   Worker        │
│   (Client)      │◄──►│   (Express)     │◄──►│   (Background)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │                       │
                                ▼                       ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   PostgreSQL    │    │   Redis Queue   │
                       │   (Database)    │    │   (Bull)        │
                       └─────────────────┘    └─────────────────┘
                                │                       │
                                ▼                       ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   AWS S3        │    │   Sharp         │
                       │   (Storage)     │    │   (Processing)  │
                       └─────────────────┘    └─────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL
- Redis
- AWS S3 (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd image-processing-service
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start with Docker (Recommended)**
   ```bash
   docker-compose up -d
   ```

5. **Or start manually**
   ```bash
   # Terminal 1: Start the API server
   npm run dev
   
   # Terminal 2: Start the worker
   node src/worker.js
   ```

## API Endpoints

### Single Image Processing

**POST** `/api/v1/images/process`

Process a single image file.

```bash
curl -X POST http://localhost:3000/api/v1/images/process \
  -F "image=@/path/to/image.jpg" \
  -F "description=My image description"
```

**Response:**
```json
{
  "success": true,
  "message": "Image processing started",
  "data": {
    "jobId": "uuid-here",
    "queueId": "queue-id",
    "status": "queued",
    "originalFile": {
      "name": "image.jpg",
      "size": 2048576,
      "format": "jpg",
      "width": 1920,
      "height": 1080
    }
  }
}
```

### Bulk Image Processing

**POST** `/api/v1/images/bulk-process`

Process multiple images from a CSV file.

**CSV Format:**
```csv
image_path,description
/path/to/image1.jpg,First image
/path/to/image2.png,Second image
/path/to/image3.gif,Third image
```

```bash
curl -X POST http://localhost:3000/api/v1/images/bulk-process \
  -F "csv=@/path/to/images.csv"
```

### Job Status

**GET** `/api/v1/images/status/:jobId`

Get processing status for a specific job.

```bash
curl http://localhost:3000/api/v1/images/status/uuid-here
```

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "uuid-here",
    "status": "completed",
    "queueStatus": "completed",
    "original": {
      "filename": "image.jpg",
      "size": 2048576,
      "format": "jpg",
      "width": 1920,
      "height": 1080
    },
    "processed": {
      "filename": "processed-image.webp",
      "size": 512000,
      "format": "webp",
      "width": 1920,
      "height": 1080,
      "s3Url": "https://bucket.s3.amazonaws.com/processed-image.webp"
    },
    "compressionRatio": 4.0,
    "processingTime": 2.5,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:02Z"
  }
}
```

### Job List

**GET** `/api/v1/images/jobs?status=completed&limit=10&offset=0`

Get list of jobs with pagination.

### Statistics

**GET** `/api/v1/images/statistics`

Get processing statistics.

## Configuration

### Environment Variables

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/image_service

# Redis
REDIS_URL=redis://localhost:6379

# AWS S3 (optional)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name

# Image Processing
COMPRESSION_QUALITY=80
WEBP_QUALITY=85
MAX_FILE_SIZE=52428800

# Security
JWT_SECRET=your-secret-key
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Deployment

### Docker Deployment

1. **Build and run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

2. **Scale workers**
   ```bash
   docker-compose up -d --scale worker=3
   ```

### Production Deployment

1. **Set environment variables**
   ```bash
   export NODE_ENV=production
   export DATABASE_URL=your_production_db_url
   export REDIS_URL=your_production_redis_url
   ```

2. **Start services**
   ```bash
   # Start API server
   npm start
   
   # Start workers (in separate processes)
   node src/worker.js
   ```

3. **Use PM2 for process management**
   ```bash
   npm install -g pm2
   pm2 start ecosystem.config.js
   ```

## Frontend Integration

### Direct Frontend Integration

You can call the API directly from your frontend:

```javascript
// Upload single image
const formData = new FormData();
formData.append('image', file);

const response = await fetch('/api/v1/images/process', {
  method: 'POST',
  body: formData
});

const result = await response.json();
const jobId = result.data.jobId;

// Poll for status
const checkStatus = async () => {
  const statusResponse = await fetch(`/api/v1/images/status/${jobId}`);
  const status = await statusResponse.json();
  
  if (status.data.status === 'completed') {
    console.log('Processing complete:', status.data.processed.s3Url);
  } else if (status.data.status === 'failed') {
    console.error('Processing failed:', status.data.errorMessage);
  } else {
    setTimeout(checkStatus, 2000); // Poll every 2 seconds
  }
};

checkStatus();
```

### Backend-to-Backend Integration

For backend-to-backend integration, use HTTP clients:

```javascript
const axios = require('axios');

// Process image
const processImage = async (imageBuffer, filename) => {
  const formData = new FormData();
  formData.append('image', imageBuffer, filename);
  
  const response = await axios.post('http://image-service:3000/api/v1/images/process', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  
  return response.data.data.jobId;
};

// Get processed image URL
const getProcessedImage = async (jobId) => {
  const response = await axios.get(`http://image-service:3000/api/v1/images/status/${jobId}`);
  return response.data.data.processed.s3Url;
};
```

## CSV Format for Bulk Processing

The CSV file should contain image paths that are accessible to the service:

```csv
image_path,description,metadata
/path/to/image1.jpg,Product image 1,{"category": "product"}
/path/to/image2.png,Product image 2,{"category": "product"}
https://example.com/image3.jpg,External image,{"source": "external"}
```

## Monitoring and Logging

### Health Check
```bash
curl http://localhost:3000/health
```

### Queue Monitoring
```bash
# Get queue statistics
curl http://localhost:3000/api/v1/images/statistics
```

### Logs
```bash
# View application logs
docker-compose logs -f app

# View worker logs
docker-compose logs -f worker
```

## Performance Optimization

### Scaling Workers
```bash
# Scale to multiple workers
docker-compose up -d --scale worker=5
```

### Redis Configuration
```bash
# Optimize Redis for high throughput
redis-cli config set maxmemory-policy allkeys-lru
redis-cli config set save ""
```

### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX CONCURRENTLY idx_image_jobs_status_created ON image_jobs(status, created_at);
CREATE INDEX CONCURRENTLY idx_image_jobs_compression ON image_jobs(compression_ratio);
```

## Troubleshooting

### Common Issues

1. **Sharp installation fails**
   ```bash
   # Install system dependencies
   sudo apt-get install libvips-dev
   npm rebuild sharp
   ```

2. **Redis connection issues**
   ```bash
   # Check Redis status
   redis-cli ping
   ```

3. **Database connection issues**
   ```bash
   # Test database connection
   psql $DATABASE_URL -c "SELECT 1;"
   ```

### Debug Mode
```bash
# Enable debug logging
export DEBUG=*
npm run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details. 