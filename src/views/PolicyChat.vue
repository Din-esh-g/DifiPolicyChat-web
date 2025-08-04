<template>
  <div class="content-container">
    <h1 class="page-title">
      <i class="fas fa-comments"></i> Policy Assistant Chat
    </h1>

    <div class="chat-container">
      <div class="chat-header">
        <i class="fas fa-robot chat-icon"></i>
        <div class="chat-title">Policy Assistant</div>
        <span class="badge badge-info">AI-Powered</span>
      </div>

      <div class="chat-messages">
        <div class="message bot-message" v-if="welcomeMessage">
          <div class="message-header">
            <i class="fas fa-robot"></i> Policy Assistant
            <span class="message-time">{{ welcomeMessage.time }}</span>
          </div>
          <div class="message-content" v-html="renderMarkdown(welcomeMessage.text)"></div>
          <div class="message-actions">
            <button class="action-btn" title="Copy response" @click="copyText(welcomeMessage.text)">
              <i class="fas fa-copy"></i>
            </button>
          </div>
        </div>

        <div
          v-for="(message, index) in chatMessages"
          :key="index"
          class="message"
          :class="{
            'user-message': message.sender === 'user',
            'bot-message': message.sender === 'bot',
            'generating-message': message.status === 'generating'
          }"
        >
          <div class="message-header">
            <i :class="message.sender === 'user' ? 'fas fa-user' : 'fas fa-robot'"></i>
            {{ message.sender === 'user' ? 'You' : 'Policy Assistant' }}
            <span class="message-time">{{ message.time }}</span>
          </div>
          <div v-if="message.status === 'generating'" class="generating-indicator">
            <i class="fas fa-spinner fa-spin"></i> Generating...
          </div>
          <div v-else class="message-content" v-html="renderMarkdown(message.text)"></div>
          <div class="message-actions" v-if="message.status !== 'generating'">
            <button v-if="message.sender === 'user'" class="action-btn" title="Edit question" @click="editMessage(index)">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn" title="Copy response" @click="copyText(message.text)">
              <i class="fas fa-copy"></i>
            </button>
          </div>
        </div>
      </div>

      <div class="chat-input-container">
        <div class="chat-input-box">
          <textarea
            class="chat-input"
            placeholder="Ask a question about Difi policies..."
            v-model="userInput"
            @keyup.enter.exact="sendMessage"
          ></textarea>
          <button class="send-btn" @click="sendMessage">
            <i class="fas fa-paper-plane"></i>
          </button>
        </div>
        <div class="input-actions">
          <div class="action-hint">
            <i class="fas fa-lightbulb"></i> Press Enter to send
          </div>
          <div class="action-buttons">
            <button class="action-btn" title="Clear chat" @click="clearChat">
              <i class="fas fa-trash-alt"></i>
            </button>
            <button class="action-btn" title="Attach file" disabled>
              <i class="fas fa-paperclip"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { marked } from 'marked'
import axios from 'axios'
import { nextTick } from 'vue'

const userInput = ref('')
const chatMessages = ref([])
const welcomeMessage = ref(null)
const editingIndex = ref(null) // Track which message is being edited

const getCurrentTime = () => {
  const now = new Date()
  return now.getHours().toString().padStart(2, '0') + ':' +
         now.getMinutes().toString().padStart(2, '0')
}

onMounted(() => {
  welcomeMessage.value = {
    sender: 'bot',
    text: "Hello! I'm your Difi Policy Assistant. I can answer questions about any Difi policy, including HR, operational, compliance, safety, R&D, and more, based on uploaded policy documents. Ask me anything to get clear, concise answers!",
    time: getCurrentTime()
  }
})

const sendMessage = async () => {
  if (!userInput.value.trim()) return

  // If we're editing an existing message
  if (editingIndex.value !== null) {
    // Update the existing message
    chatMessages.value[editingIndex.value].text = userInput.value
    chatMessages.value[editingIndex.value].time = getCurrentTime()
    
    // Remove all messages after the edited one
    chatMessages.value = chatMessages.value.slice(0, editingIndex.value + 1)
    
    // Reset editing state
    editingIndex.value = null
  } 
  // Otherwise, create a new user message
  else {
    chatMessages.value.push({
      sender: 'user',
      text: userInput.value,
      time: getCurrentTime()
    })
  }

  // Add generating message
  const generatingMessage = {
    sender: 'bot',
    text: 'Generating...',
    time: getCurrentTime(),
    status: 'generating'
  }
  chatMessages.value.push(generatingMessage)
  
  const question = userInput.value
  userInput.value = ''

  try {
    const response = await axios.post('https://localhost:7270/api/chat/ask', {
      Question: question
    })

    // Replace generating message with bot response
    chatMessages.value[chatMessages.value.length - 1] = {
      sender: 'bot',
      text: response.data.answer,
      time: getCurrentTime(),
      status: 'complete'
    }
  } catch (error) {
    const errorMessage = error.response?.data || 'Failed to get a response from the server'
    
    // Replace generating message with error
    chatMessages.value[chatMessages.value.length - 1] = {
      sender: 'bot',
      text: `Error: ${errorMessage}`,
      time: getCurrentTime(),
      status: 'error'
    }
  }
}

const editMessage = (index) => {
  // Only allow editing user messages
  if (chatMessages.value[index].sender !== 'user') return
  
  // Copy the message text to the input box
  userInput.value = chatMessages.value[index].text
  
  // Remember which message we're editing
  editingIndex.value = index
  
  // Focus the input box
  nextTick(() => {
    const input = document.querySelector('.chat-input')
    if (input) input.focus()
  })
}

const copyText = async (text) => {
  try {
    const plainText = text.replace(/[#*-]|\[.*?\]\(.*?\)/g, '').replace(/\n+/g, ' ').trim()
    await navigator.clipboard.writeText(plainText)
    alert('Text copied to clipboard!')
  } catch (err) {
    alert('Failed to copy text: ' + err.message)
  }
}

const renderMarkdown = (text) => {
  return marked(text, {
    breaks: true,
    gfm: true
  })
}

const clearChat = () => {
  chatMessages.value = []
  editingIndex.value = null
}
</script>

<style scoped>
.edit-input {
  width: 100%;
  padding: 0.8rem;
  border: 1px solid var(--light-gray);
  border-radius: 12px;
  font-size: 1rem;
  resize: none;
  margin-bottom: 0.5rem;
}

.edit-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(76, 154, 255, 0.2);
}

.edit-actions {
  display: flex;
  gap: 0.5rem;
}

.message-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.generating-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--gray);
  font-style: italic;
}

.generating-message {
  background: var(--light);
  border: 1px solid var(--light-gray);
  opacity: 0.8;
}

.message-content {
  line-height: 1.6;
}

.message-content h2 {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--primary);
  margin: 0.5rem 0;
}

.message-content ul {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
}

.message-content li {
  margin-bottom: 0.3rem;
  color: var(--dark);
}

.message-content strong {
  color: var(--primary);
  font-weight: 600;
}

.message-content p {
  margin: 0.5rem 0;
}

.message-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.5rem 0;
}

.message-content th,
.message-content td {
  border: 1px solid var(--light-gray);
  padding: 0.5rem;
  text-align: left;
}

.message-content th {
  background: var(--light);
  font-weight: 600;
  color: var(--primary);
}
</style>