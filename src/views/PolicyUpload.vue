
<template>
  <div class="content-container">
    <h1 class="page-title">
      <i class="fas fa-upload"></i> Upload Policy Document
    </h1>

    <div class="upload-container">
      <div class="upload-card" @dragover.prevent @drop.prevent="handleDrop" @click="triggerFileInput">
        <i class="fas fa-cloud-upload-alt upload-icon"></i>
        <p class="upload-text">
          Drag and drop your policy document here or
          <strong>click to browse</strong>
        </p>
        <input
          type="file"
          ref="fileInput"
          accept=".pdf,.docx"
          @change="handleFileSelect"
          style="display: none"
        />
        <button class="upload-btn" @click="triggerFileInput">
          <i class="fas fa-upload"></i> Upload Document
        </button>
      </div>
      <hr />

      <div class="search-container">
        <input
          type="text"
          v-model="searchQuery"
          placeholder="Search documents by name..."
          class="search-input"
          @input="filterDocuments"
        />
        <i class="fas fa-search search-icon"></i>
      </div>

      <div class="file-list" v-if="files.length || filteredFiles.length">
        <h3 class="file-list-title">
          <i class="fas fa-file-alt"></i> Uploaded Documents
        </h3>
        <div class="file-list-container">
          <div v-for="(file, index) in files" :key="'pending-' + index" class="file-item">
            <div class="file-icon">
              <i class="fas fa-file"></i>
            </div>
            <div class="file-info">
              <div class="file-name">{{ file.name }}</div>
              <div class="file-meta">Size: {{ formatSize(file.size) }} | Uploading...</div>
            </div>
            <div class="file-status status-processing">Processing</div>
          </div>
          <div v-for="file in filteredFiles" :key="file.id" class="file-item">
            <div class="file-icon">
              <i :class="getFileIcon(file.fileName)"></i>
            </div>
            <div class="file-info">
              <div class="file-name">{{ file.fileName }}</div>
              <div class="file-meta">
                Uploaded by {{ file.uploadedBy }} on {{ formatDate(file.uploadDateTime) }}
              </div>
            </div>
            <div class="file-actions">
              <button class="action-btn" title="Download" @click="downloadFile(file.id, file.fileName)">
                <i class="fas fa-download"></i>
              </button>
              <button class="action-btn" title="Delete" @click="deleteFile(file.id)">
                <i class="fas fa-trash-alt"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { BASE_URL } from '@/constant'

const fileInput = ref(null)
const files = ref([])
const uploadedFiles = ref([])
const searchQuery = ref('')

const filteredFiles = computed(() => {
  if (searchQuery.value.length < 3) {
    return uploadedFiles.value
  }
  return uploadedFiles.value.filter(file =>
    file.fileName.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const triggerFileInput = () => {
  fileInput.value.click()
}

const handleFileSelect = async (event) => {
  const selectedFiles = Array.from(event.target.files)
  await uploadFiles(selectedFiles)
}

const handleDrop = async (event) => {
  const droppedFiles = Array.from(event.dataTransfer.files)
  await uploadFiles(droppedFiles)
}

const uploadFiles = async (selectedFiles) => {
  const validFiles = selectedFiles.filter(file => 
    file.type === 'application/pdf' || 
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )

  if (validFiles.length === 0) {
    alert('Please select valid PDF or DOCX files')
    return
  }

  files.value = validFiles

  for (const file of validFiles) {
    if (file.size > 20 * 1024 * 1024) {
      alert(`File ${file.name} exceeds 20MB limit`)
      files.value = files.value.filter(f => f !== file)
      continue
    }

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post(`${BASE_URL}/api/documents/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      uploadedFiles.value.push({
        id: response.data.fileName, // Using fileName as ID; consider returning unique docId from backend
        fileName: response.data.fileName,
        uploadedBy: 'Anonymous', // Replace with actual auth context in production
        uploadDateTime: new Date()
      })
      files.value = files.value.filter(f => f !== file)
    } catch (error) {
      console.error('Upload error:', error)
      alert(`Failed to upload ${file.name}: ${error.response?.data?.error || error.message}`)
      files.value = files.value.filter(f => f !== file)
    }
  }
}

const downloadFile = async (docId, fileName) => {
  if (!docId || !fileName) {
    alert('Invalid document ID or file name')
    return
  }
  console.log(`Downloading file: ${fileName} (ID: ${docId})`)
  if (!confirm(`Are you sure you want to download ${fileName}?`)) return  
  try {
    const response = await axios.get(`${BASE_URL}/api/documents/download/${docId}`, {
      responseType: 'blob'
    })
    if (!response.data || !(response.data instanceof Blob)) {
      throw new Error('Invalid file data received from server')
    }
    const url = window.URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Download error:', error)
    alert(`Failed to download ${fileName}: ${error.response?.data?.error || error.message}`)
  }
}

const deleteFile = async (docId) => {
  if (!confirm('Are you sure you want to delete this document?')) return
  try {
    await axios.delete(`${BASE_URL}/api/documents/${docId}`)
    uploadedFiles.value = uploadedFiles.value.filter(f => f.id !== docId)
    alert('Document deleted successfully')
  } catch (error) {
    console.error('Delete error:', error)
    alert(`Failed to delete document: ${error.response?.data?.error || error.message}`)
  }
}

const formatSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const formatDate = (date) => {
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// const getFileIcon = (fileName) => {
//   return fileName.endsWith('.pdf') ? 'fas fa-file-pdf' : 'fas fa-file-word'
// }
// const getFileIcon = (fileName) => {
// if (!fileName || typeof fileName !== 'string') {
//   return 'fas fa-file'; // default icon
//   }
//   return fileName.endsWith('.pdf') ? 'fas fa-file-pdf' : 'fas fa-file-word';
// }

const getFileIcon = (fileName) => {
  if (!fileName || typeof fileName !== 'string') return 'fas fa-file';
  return fileName.endsWith('.pdf') ? 'fas fa-file-pdf' : 'fas fa-file-word';
}
onMounted(async () => {
  try {
    const response = await axios.get(`${BASE_URL}/api/documents/metadata`)
    uploadedFiles.value = response.data.map(doc => ({
      id: doc.id,
      fileName: doc.fileName,
      uploadedBy: doc.uploadedBy,
      uploadDateTime: new Date(doc.uploadDateTime)
    }))
  } catch (error) {
    console.error('Failed to fetch documents:', error)
    alert('Failed to load uploaded documents')
  }
})
</script>

<style scoped>
.content-container {
  max-width: 80%;
  margin: 0 auto;
  padding: 2rem;
}

.page-title {
  font-size: 1.8rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.upload-container {
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  min-width: 100%;
}

.upload-card {
  border: 2px dashed #ccc;
  padding: 2rem;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
}

.upload-card:hover {
  border-color: #666;
}

.upload-icon {
  font-size: 2.5rem;
  color: #666;
  margin-bottom: 1rem;
}

.upload-text {
  margin-bottom: 1rem;
}

.upload-btn {
  background-color: #007bff;
  color: white;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.upload-btn:hover {
  background-color: #0056b3;
}

.search-container {
  position: relative;
  margin-top: 1.5rem;
  margin-bottom: 1.5rem;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 2.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 1rem;
}

.search-input:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 5px rgba(0, 123, 255, 0.3);
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
}

.file-list {
  margin-top: 2rem;
}

.file-list-title {
  margin-bottom: 1rem;
  font-size: 1.4rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.file-list-container {
  max-height: 400px; /* Shows ~10 items before scrolling */
  overflow-y: auto;
  border: 1px solid #eee;
  border-radius: 4px;
  padding: 0.5rem;
}

.file-list-container::-webkit-scrollbar {
  width: 8px;
}

.file-list-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.file-list-container::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}

.file-list-container::-webkit-scrollbar-thumb:hover {
  background: #555;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #eee;
}

.file-icon {
  margin-right: 1rem;
  font-size: 1.5rem;
}

.file-info {
  flex: 1;
}

.file-name {
  font-weight: 500;
}

.file-meta {
  color: #666;
  font-size: 0.9rem;
}

.file-status {
  padding: 0.5rem 1rem;
  border-radius: 4px;
}

.status-processing {
  background-color: #e9ecef;
  color: #495057;
}

.file-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: #666;
}

.action-btn:hover {
  color: #007bff;
}
</style>
