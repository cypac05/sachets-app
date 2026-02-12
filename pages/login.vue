<template>
  <div class="login-container">
    <div class="background-effect z-0">
      <div class="leaf leaf-1"></div>
      <div class="leaf leaf-2"></div>
      <div class="leaf leaf-3"></div>
      <div class="leaf leaf-4"></div>
    </div>

    <div class="login-card z-50">
      <div class="login-header">
        <h1>Bienvenue</h1>
        <p class="subtitle">Connectez-vous à votre compte</p>
      </div>

      <form class="login-form z-50">
        <div v-if="error" class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          {{ error }}
        </div>

        <div class="form-group">
          <label for="email">Adresse email</label>
          <div class="input-wrapper leaf-input">
            <i class="fas fa-envelope input-icon"></i>
            <input
              id="email"
              v-model="email"
              type="email"
              placeholder="exemple@email.com"
              :disabled="loading"
              required
            />
          </div>
        </div>
        <div class="form-group">
          <label for="password">Mot de passe</label>
          <div class="input-wrapper leaf-input">
            <i class="fas fa-lock input-icon"></i>
            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Votre mot de passe"
              :disabled="loading"
              required
            />
          </div>
        </div>

        <button type="button" :disabled="loading" class="submit-button mt-4" @click.prevent="handleLogin">
          <span v-if="!loading">Se connecter</span>
          <div v-else class="loader"></div>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useDirectusAuth } from '#imports';

const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);
const showPassword = ref(false);

const { login, fetchUser } = useDirectusAuth();

const handleLogin = async () => {
  loading.value = true;
  error.value = '';

  try {
    // Utiliser directement la fonction login du module
    const result = await login({ email: email.value, password: password.value });
    
    // Le token est déjà géré par nuxt-directus, on a juste besoin de le sauver dans localStorage aussi
    const authToken = result?.access_token;
    
    if (authToken) {
      localStorage.setItem('directus_token', authToken);
    }
    
    await fetchUser();
    
    window.location.href = '/sachets';
  } catch (e) {
    error.value = 'Identifiants incorrects. Veuillez réessayer.';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff9f5;
  padding: 1rem;
  position: relative;
  overflow: hidden;
}

.background-effect {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 0;
}

.leaf {
  position: absolute;
  background: linear-gradient(145deg, #8bc34a, #4caf50);
  opacity: 0.1;
  border-radius: 50% 5px;
  transform-origin: center;
  animation: leafFloat 15s ease-in-out infinite;
}

.leaf-1 {
  width: 300px;
  height: 300px;
  top: -50px;
  right: -50px;
  transform: rotate(45deg);
}

.leaf-2 {
  width: 200px;
  height: 200px;
  bottom: 50px;
  left: -50px;
  transform: rotate(-135deg);
  animation-delay: -5s;
}

.leaf-3 {
  width: 150px;
  height: 150px;
  top: 30%;
  right: 20%;
  transform: rotate(90deg);
  animation-delay: -8s;
}

.leaf-4 {
  width: 250px;
  height: 250px;
  bottom: -50px;
  right: 30%;
  transform: rotate(-45deg);
  animation-delay: -12s;
}

.login-card {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
  padding: 2.5rem;
  width: 100%;
  max-width: 420px;
  transition: transform 0.3s ease;
}

.login-header h1 {
  color: #2d3436;
  font-size: 2rem;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.subtitle {
  color: #636e72;
  font-size: 1.1rem;
}

.form-group label {
  color: #2d3436;
  font-weight: 500;
  font-size: 0.95rem;
  margin-bottom: 0.5rem;
}

.input-wrapper.leaf-input {
  position: relative;
  transition: transform 0.3s ease;
  z-index: 1;
}

.input-wrapper.leaf-input::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 12px;
  padding: 2px;
  background: linear-gradient(145deg, #8bc34a, #4caf50);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  z-index: 0;
}

input {
  width: 100%;
  padding: 0.8rem 1rem 0.8rem 2.8rem;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  background: rgba(255, 255, 255, 0.9);
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

input:focus {
  outline: none;
  background: white;
}

.input-wrapper:focus-within {
  transform: translateY(-2px);
}

.input-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #4caf50;
  z-index: 3;
}

.submit-button {
  background: linear-gradient(145deg, #8bc34a, #4caf50);
  color: white;
  border: none;
  border-radius: 12px;
  padding: 0.8rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  height: 48px;
  width: 100%;
  position: relative;
  overflow: hidden;
}

.submit-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    120deg,
    transparent,
    rgba(255, 255, 255, 0.2),
    transparent
  );
  transition: 0.5s;
}

.submit-button:hover::before {
  left: 100%;
}

.submit-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(76, 175, 80, 0.3);
}

.error-message {
  background: #fff5f5;
  color: #c0392b;
  padding: 1rem;
  border-radius: 12px;
  border: 1px solid #fab1a0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
}

@keyframes leafFloat {
  0%,
  100% {
    transform: translate(0, 0) rotate(var(--rotation, 0deg));
  }
  25% {
    transform: translate(10px, -10px) rotate(calc(var(--rotation, 0deg) + 5deg));
  }
  75% {
    transform: translate(-10px, 10px) rotate(calc(var(--rotation, 0deg) - 5deg));
  }
}

/* Animation du loader */
.loader {
  width: 20px;
  height: 20px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  border-top-color: transparent;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Update form z-index */
.login-form {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
</style>
