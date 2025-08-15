<template>
  <Teleport to="body">
    <div v-if="isOpen" class="modal-backdrop" @click="close">
      <div class="modal-content" @click.stop>
        <header class="modal-header">
          <h2>{{ title }}</h2>
          <button class="btn-close" @click="close">&times;</button>
        </header>
        <div class="modal-body">
          <div v-if="!logs || logs.length === 0" class="empty-state">
            No log entries found.
          </div>
          <div v-else class="log-list">
            <div v-for="log in logs" :key="log.id" class="log-item">
              <div class="log-icon" :class="log.action === 'CREATED' ? 'icon-created' : 'icon-updated'">
                <i :class="log.action === 'CREATED' ? 'pi pi-plus' : 'pi pi-pencil'"></i>
              </div>
              <div class="log-details">
                <p class="log-main"><strong>{{ log.name }}</strong> ({{ log.entity_id }})</p>
                <p class="log-sub">{{ log.email || `Action: ${log.action}` }}</p>
              </div>
              <div class="log-timestamp">
                {{ new Date(log.timestamp).toLocaleString() }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({
  isOpen: { type: Boolean, required: true },
  title: { type: String, default: 'Audit Logs' },
  logs: { type: Array, default: () => [] }
});

const emit = defineEmits(['close']);

const close = () => {
  emit('close');
};
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}
.modal-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.3);
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
}
.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  font-weight: 300;
  line-height: 1;
  cursor: pointer;
  color: #6b7280;
}
.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.log-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem;
  border-radius: 6px;
  background-color: #f9fafb;
}
.log-details {
  flex-grow: 1;
}
.log-main, .log-sub {
  margin: 0;
}
.log-main {
  font-size: 0.9rem;
  color: #111827;
}
.log-sub {
  font-size: 0.8rem;
  color: #6b7280;
}
.log-timestamp {
  font-size: 0.8rem;
  color: #9ca3af;
  white-space: nowrap;
}
.log-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}
.icon-created { background-color: #10b981; }
.icon-updated { background-color: #f97316; }
.empty-state { text-align: center; color: #6b7280; padding: 2rem; }
</style>
