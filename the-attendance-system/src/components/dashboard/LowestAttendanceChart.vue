<template>
  <Bar
    ref="chartRef"
    :data="chartData"
    :options="chartOptions"
    @click="handleChartClick"
  />
</template>

<script setup>
// 1. Import 'ref' from Vue
import { ref } from 'vue';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, getElementAtEvent } from 'vue-chartjs';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const props = defineProps({
  chartData: {
    type: Object,
    required: true
  },
  chartOptions: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(['course-clicked']);

// 2. Create a template ref to hold the chart component instance
const chartRef = ref(null);

// 3. Update the click handler to use the ref
const handleChartClick = (event) => {
  // Ensure the ref is available before proceeding
  if (!chartRef.value) {
    return;
  }

  // The helper function requires the chart instance (from the ref) AND the event
  const clickedElements = getElementAtEvent(chartRef.value.chart, event);

  if (clickedElements.length > 0) {
    const dataIndex = clickedElements[0].index;
    const courseCode = props.chartData.labels[dataIndex];

    emit('course-clicked', courseCode);
  }
};
</script>
