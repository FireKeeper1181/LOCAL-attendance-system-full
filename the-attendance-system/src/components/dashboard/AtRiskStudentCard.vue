<template>
  <div class="at-risk-card" @click="$emit('card-click')">
    <div class="card-content">
      <div class="info">
        <p class="title">At Risk Students</p>
        <p class="count">{{ count }}</p>
        <p class="subtitle">{{ thresholdText }}</p>
      </div>
      <div class="status-icon">
        <i class="pi pi-exclamation-triangle"></i>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  count: {
    type: Number,
    required: true,
  },
  thresholdText: {
    type: String,
    default: 'Below 60% attendance',
  },
});

defineEmits(['card-click']);
</script>

<style scoped>
.at-risk-card {
  background-color: #ffffff;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  border: 1px solid #e5e7eb;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  display: flex;
}

.at-risk-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.card-content {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.info {
  display: flex;
  flex-direction: column;
}

.title {
  font-weight: 600;
  color: #4b5563;
  margin: 0;
}

.count {
  font-size: 2.5rem; /* 40px */
  font-weight: 700;
  color: #111827;
  margin: 0.5rem 0;
}

.subtitle {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0;
}

.status-icon {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fef2f2; /* Light red background */
  color: #ef4444; /* Red icon color */
  font-size: 1.125rem;
}
</style>
