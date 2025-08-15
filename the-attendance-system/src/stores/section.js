import { defineStore } from 'pinia';
import axios from 'axios';

export const useSectionStore = defineStore('section', {
  state: () => ({
    lecturerSections: [],
    isLoading: false,
    error: null,
  }),
  actions: {
    async fetchLecturerSections(lecturerId) {
      this.isLoading = true;
      this.error = null;
      try {
        const response = await axios.get(`/api/lecturers/${lecturerId}/sections`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`, // Assuming token is stored in localStorage
          },
        });
        this.lecturerSections = response.data;
      } catch (err) {
        this.error = err.response?.data?.message || 'Failed to fetch lecturer sections.';
        console.error('Error fetching lecturer sections:', err);
      } finally {
        this.isLoading = false;
      }
    },
    // You might add other actions here if needed, e.g., fetch all sections, fetch a single section
  },
});
