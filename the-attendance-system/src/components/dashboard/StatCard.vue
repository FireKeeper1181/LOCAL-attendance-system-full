<template>
  <div class="stat-card" @click="$emit('card-click')">
    <div class="icon-container" :style="{ backgroundColor: color }">
      <i :class="icon" class="card-icon"></i>
    </div>
    <div class="info-container">
      <p class="title">{{ title }}</p>
      <p class="value">{{ value }}</p>
    </div>
    <div class="footer">
      <span>View Details</span>
      <i class="pi pi-arrow-right"></i>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  value: {
    type: [String, Number],
    required: true,
  },
  icon: {
    type: String,
    required: true,
    default: 'pi pi-chart-bar',
  },
  color: {
    type: String,
    default: '#3B82F6', // A nice default blue
  },
});

defineEmits(['card-click']);
</script>

<style scoped>
.stat-card {
  background-color: #ffffff;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 150px; /* A bit more height for the footer */
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
}

.icon-container {
  width: 3rem; /* 48px */
  height: 3rem; /* 48px */
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
}

.card-icon {
  color: white;
  font-size: 1.5rem; /* 24px */
}

.info-container {
  flex-grow: 1;
}

.title {
  color: #6b7280;
  font-size: 0.875rem; /* 14px */
  font-weight: 500;
  margin: 0 0 0.25rem 0;
}

.value {
  font-size: 2.25rem; /* 36px */
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
  color: #6b7280;
  border-top: 1px solid #e5e7eb;
  padding-top: 0.75rem;
  margin-top: 1rem;
}
</style>
