<script setup>
import { computed } from 'vue';

const props = defineProps({
  title: {
    type: String,
    default: "Today's Attendance",
  },
  percentage: {
    type: Number,
    required: true,
  },
  comparisonText: {
    type: String,
    required: true,
  },
  // 'increase', 'decrease', or 'stable'
  status: {
    type: String,
    default: 'stable',
  },
});

// Computed property for the progress bar's dynamic width
const progressStyle = computed(() => ({
  width: `${props.percentage}%`,
}));

// Computed property to determine the color class based on status
const statusClass = computed(() => {
  switch (props.status) {
    case 'increase':
      return 'status-increase';
    case 'decrease':
      return 'status-decrease';
    default:
      return 'status-stable';
  }
});

// Computed property to determine the icon based on status
const iconClass = computed(() => {
  switch (props.status) {
    case 'increase':
      return 'pi pi-check';
    case 'decrease':
      return 'pi pi-arrow-down';
    default:
      return 'pi pi-exclamation-circle';
  }
});
</script>


<template>
  <div class="attendance-card">
    <div class="card-header">
      <span class="title">{{ title }}</span>
      <div class="status-icon" :class="statusClass">
        <i :class="iconClass"></i>
      </div>
    </div>

    <div class="card-body">
      <p class="percentage">{{ percentage }}%</p>
      <div class="progress-bar-container">
        <div class="progress-bar" :style="progressStyle" :class="statusClass"></div>
      </div>
    </div>

    <div class="card-footer">
      <p>{{ comparisonText }}</p>
    </div>
  </div>
</template>


<style scoped>
/* Main card styling */
.attendance-card {
  background-color: #ffffff;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* Header: Title and Icon */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.title {
  font-weight: 600;
  color: #4b5563;
}

.status-icon {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

/* Body: Percentage and Progress Bar */
.card-body {
  margin: 0.5rem 0;
}

.percentage {
  font-size: 2.5rem; /* 40px */
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.progress-bar-container {
  width: 100%;
  height: 0.75rem; /* 12px */
  background-color: #e5e7eb;
  border-radius: 9999px;
  overflow: hidden;
  margin-top: 0.5rem;
}

.progress-bar {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.5s ease-in-out;
}

/* Footer: Comparison Text */
.card-footer p {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0;
  padding-top: 1rem;
}

/* --- Status Colors --- */

/* Green for increase */
.status-increase {
  background-color: #10B981;
}

/* Yellow for stable/warning */
.status-stable {
  background-color: #F59E0B;
}

/* Red for decrease */
.status-decrease {
  background-color: #EF4444;
}
</style>
