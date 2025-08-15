<script setup>
import { ref } from "vue"
import { useRouter } from "vue-router"
import { useAuthStore } from "@/stores/auth"

const authStore = useAuthStore()
const router = useRouter()

//State for form inputs
const email = ref("")
const password = ref("")

//Handle Login submission
const handleLogin = async () => {
  authStore.error = null

  try {
    //Call login action
    await authStore.login({ email: email.value, password: password.value })

    if (authStore.isAuthenticated) {

      router.push("/") //Redirect to the dashboard route
    }

  } catch (error) {
    console.error("Login failed in component:", error)
  }
}
</script>



<template>
  <h1>LOGIN PAGE</h1>

  <div class="login-container">
    <h2>Login</h2>

    <form @submit.prevent="handleLogin">

      <div class="form-group">
        <label for="email">Email: </label>
        <input type="email" id="email" v-model="email" required />
      </div>

      <div class="form-group">
        <label for="password">Password: </label>
        <input type="password" id="password" v-model="password" required />
      </div>

      <button type="submit" :disabled="authStore.isLoading">
        {{ authStore.isLoading ? "Logging in...": "Login" }}
      </button>

      <p v-if="authStore.error" class="error-message">
        {{ authStore.error }}
      </p>

    </form>
  </div>

</template>

<style scoped>
.login-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background-color: #f0f2f5;
  padding: 20px;
}

h2 {
  color: #333;
  margin-bottom: 20px;
}

form {
  background-color: white;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

label {
  margin-bottom: 5px;
  font-weight: bold;
  color: #555;
}

input[type="email"],
input[type="password"] {
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

button {
  padding: 12px 20px;
  background-color: #3730a3; /* Primary color from your sidebar */
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

button:hover:not(:disabled) {
  background-color: #4338ca; /* Lighter shade on hover */
}

button:disabled {
  background-color: #a78bfa; /* Grayed out when disabled */
  cursor: not-allowed;
}

.error-message {
  color: #e53e3e; /* Red for errors */
  margin-top: 10px;
  text-align: center;
}
</style>
