<template>
  <Teleport to="body">
    <div v-if="isOpen" class="modal-backdrop" @click="close">
      <div class="modal-content" @click.stop>
        <header class="modal-header">
          <h2>{{ title }}</h2>
          <button class="btn-close" @click="close">&times;</button>
        </header>
        <div class="modal-body">
          <div v-if="!items || items.length === 0" class="empty-state">
            No items to display.
          </div>
          <div v-else class="item-list">
            <div class="item-list-header">
              <span v-for="header in headers" :key="header.key">{{ header.label }}</span>
            </div>
            <div v-for="item in items" :key="item.id" class="item-row">
              <span v-for="header in headers" :key="header.key">
                {{ item[header.key] }}
                <span v-if="header.key === 'attendance_percentage'">%</span>
              </span>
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
  title: { type: String, default: 'Item List' },
  items: { type: Array, default: () => [] },
  // Headers allow this component to be reusable for different data structures
  headers: { type: Array, required: true },
});

const emit = defineEmits(['close']);

const close = () => {
  emit('close');
};
</script>

<style scoped>
/* NOTE: Using very similar styles to AuditLogModal for consistency */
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
  max-width: 700px;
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
.item-list-header, .item-row {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr; /* Example: 3 columns */
  gap: 1rem;
  padding: 0.75rem;
  border-bottom: 1px solid #e5e7eb;
  text-align: left;
}
.item-list-header {
  font-weight: 600;
  color: #6b7280;
  font-size: 0.8rem;
  text-transform: uppercase;
}
.item-row span:last-child {
  text-align: right;
  font-weight: 500;
}
.empty-state { text-align: center; color: #6b7280; padding: 2rem; }
</style>
